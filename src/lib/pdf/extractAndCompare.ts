import { loadReadablePdf, PdfProcessingError } from "./pdfLoad.ts";

export interface ExtractedPageText {
  pageNumber: number;
  text: string;
}

export interface ExtractedPdfImage {
  pageNumber: number;
  fileName: string;
  bytes: Uint8Array;
  width: number;
  height: number;
}

export interface OcrPageResult {
  pageNumber: number;
  text: string;
  confidence: number;
}

export interface PdfDiffPageSummary {
  pageNumber: number;
  status: "unchanged" | "modified" | "added-in-b" | "removed-in-b";
  onlyInA: string[];
  onlyInB: string[];
}

export async function extractPdfTextPages(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  onProgress?: (percent: number) => void;
}): Promise<ExtractedPageText[]> {
  if (typeof window === "undefined") {
    throw new PdfProcessingError("PDF text extraction requires a browser.");
  }

  const rawBytes =
    options.bytes instanceof Uint8Array
      ? options.bytes
      : new Uint8Array(options.bytes);

  await loadReadablePdf(options.fileName, rawBytes, "extract text from");

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(rawBytes) });
  const pdfDoc = await loadingTask.promise;
  const pages: ExtractedPageText[] = [];

  try {
    const total = pdfDoc.numPages;
    for (let pageNum = 1; pageNum <= total; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const content = await page.getTextContent();

      const lines: string[] = [];
      let currentLine = "";
      let lastY: number | null = null;

      for (const item of content.items) {
        if (!("str" in item)) continue;
        const transform = "transform" in item ? item.transform : null;
        const y = Array.isArray(transform) ? transform[5] : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trimEnd());
          currentLine = item.str;
        } else {
          currentLine += currentLine && item.str && !currentLine.endsWith(" ") && !item.str.startsWith(" ")
            ? ` ${item.str}`
            : item.str;
        }
        if (y !== null) lastY = y;
      }

      if (currentLine.trim()) {
        lines.push(currentLine.trimEnd());
      }

      pages.push({
        pageNumber: pageNum,
        text: lines.join("\n"),
      });

      page.cleanup();
      options.onProgress?.(Math.round((pageNum / total) * 100));
    }
  } finally {
    await pdfDoc.cleanup();
    await loadingTask.destroy();
  }

  return pages;
}

interface RawImageLike {
  width: number;
  height: number;
  data?: Uint8ClampedArray | Uint8Array;
  kind?: number;
  bitmap?: ImageBitmap;
}

async function rawImageToPngBytes(imgObj: RawImageLike): Promise<Uint8Array | null> {
  const canvas = document.createElement("canvas");
  canvas.width = imgObj.width;
  canvas.height = imgObj.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  try {
    if (imgObj.bitmap) {
      ctx.drawImage(imgObj.bitmap, 0, 0);
    } else if (imgObj.data && imgObj.width > 0 && imgObj.height > 0) {
      const pixelCount = imgObj.width * imgObj.height;
      const rgba = new Uint8ClampedArray(pixelCount * 4);
      const src = imgObj.data;

      if (src.length === pixelCount * 4) {
        rgba.set(src);
      } else if (src.length === pixelCount * 3) {
        for (let i = 0, j = 0; i < src.length; i += 3, j += 4) {
          rgba[j] = src[i];
          rgba[j + 1] = src[i + 1];
          rgba[j + 2] = src[i + 2];
          rgba[j + 3] = 255;
        }
      } else if (src.length === pixelCount) {
        for (let i = 0, j = 0; i < src.length; i++, j += 4) {
          const v = src[i];
          rgba[j] = v;
          rgba[j + 1] = v;
          rgba[j + 2] = v;
          rgba[j + 3] = 255;
        }
      } else {
        return null;
      }

      ctx.putImageData(new ImageData(rgba, imgObj.width, imgObj.height), 0, 0);
    } else {
      return null;
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!blob) return null;
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function extractEmbeddedImagesFromPdf(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  onProgress?: (percent: number) => void;
}): Promise<ExtractedPdfImage[]> {
  if (typeof window === "undefined") {
    throw new PdfProcessingError("Image extraction requires a browser.");
  }

  const rawBytes =
    options.bytes instanceof Uint8Array
      ? options.bytes
      : new Uint8Array(options.bytes);

  await loadReadablePdf(options.fileName, rawBytes, "extract images from");

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(rawBytes) });
  const pdfDoc = await loadingTask.promise;
  const baseName = options.fileName.replace(/\.pdf$/i, "") || "document";
  const extracted: ExtractedPdfImage[] = [];

  try {
    const total = pdfDoc.numPages;
    let imageCounter = 0;

    for (let pageNum = 1; pageNum <= total; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const opList = await page.getOperatorList();
      const seenKeysOnPage = new Set<string>();

      for (let i = 0; i < opList.fnArray.length; i++) {
        const fn = opList.fnArray[i];
        if (
          fn !== pdfjsLib.OPS.paintImageXObject &&
          fn !== pdfjsLib.OPS.paintImageXObjectRepeat
        ) {
          continue;
        }

        const objName = String(opList.argsArray[i]?.[0] ?? "");
        if (!objName || seenKeysOnPage.has(objName)) continue;
        seenKeysOnPage.add(objName);

        const imgObj = await new Promise<RawImageLike | null>((resolve) => {
          try {
            if (page.objs.has(objName)) {
              resolve(page.objs.get(objName) as RawImageLike);
              return;
            }
            if (page.commonObjs.has(objName)) {
              resolve(page.commonObjs.get(objName) as RawImageLike);
              return;
            }
            page.objs.get(objName, (loaded: unknown) => {
              resolve((loaded as RawImageLike) ?? null);
            });
          } catch {
            resolve(null);
          }
        });

        if (!imgObj || !imgObj.width || !imgObj.height) continue;
        const pngBytes = await rawImageToPngBytes(imgObj);
        if (!pngBytes) continue;

        imageCounter += 1;
        extracted.push({
          pageNumber: pageNum,
          fileName: `${baseName}-p${pageNum}-img${imageCounter}.png`,
          bytes: pngBytes,
          width: imgObj.width,
          height: imgObj.height,
        });
      }

      page.cleanup();
      options.onProgress?.(Math.round((pageNum / total) * 100));
    }
  } finally {
    await pdfDoc.cleanup();
    await loadingTask.destroy();
  }

  return extracted;
}

export function comparePdfPagesText(
  pagesA: ExtractedPageText[],
  pagesB: ExtractedPageText[]
): PdfDiffPageSummary[] {
  const maxPages = Math.max(pagesA.length, pagesB.length);
  const summaries: PdfDiffPageSummary[] = [];

  for (let i = 0; i < maxPages; i++) {
    const pageA = pagesA[i];
    const pageB = pagesB[i];

    if (!pageA && pageB) {
      summaries.push({
        pageNumber: pageB.pageNumber,
        status: "added-in-b",
        onlyInA: [],
        onlyInB: pageB.text.split("\n").filter((l) => l.trim()),
      });
      continue;
    }

    if (pageA && !pageB) {
      summaries.push({
        pageNumber: pageA.pageNumber,
        status: "removed-in-b",
        onlyInA: pageA.text.split("\n").filter((l) => l.trim()),
        onlyInB: [],
      });
      continue;
    }

    const linesA = (pageA?.text ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const linesB = (pageB?.text ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const setA = new Set(linesA);
    const setB = new Set(linesB);

    const onlyInA = linesA.filter((line) => !setB.has(line));
    const onlyInB = linesB.filter((line) => !setA.has(line));

    summaries.push({
      pageNumber: i + 1,
      status: onlyInA.length === 0 && onlyInB.length === 0 ? "unchanged" : "modified",
      onlyInA,
      onlyInB,
    });
  }

  return summaries;
}

export async function runOcrOnPdf(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  language: string;
  onProgress?: (percent: number, statusText: string) => void;
}): Promise<OcrPageResult[]> {
  if (typeof window === "undefined") {
    throw new PdfProcessingError("Browser OCR requires a browser environment.");
  }

  const rawBytes =
    options.bytes instanceof Uint8Array
      ? options.bytes
      : new Uint8Array(options.bytes);

  await loadReadablePdf(options.fileName, rawBytes, "OCR");

  options.onProgress?.(5, "Initializing Tesseract OCR engine...");

  const [{ createWorker }, pdfjsLib] = await Promise.all([
    import("tesseract.js"),
    import("pdfjs-dist"),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(rawBytes) });
  const pdfDoc = await loadingTask.promise;
  const worker = await createWorker(options.language);

  const results: OcrPageResult[] = [];

  try {
    const total = pdfDoc.numPages;

    for (let pageNum = 1; pageNum <= total; pageNum++) {
      options.onProgress?.(
        10 + Math.round(((pageNum - 1) / total) * 85),
        `Recognizing text on page ${pageNum} of ${total}...`
      );

      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2 });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        page.cleanup();
        throw new PdfProcessingError("Canvas 2D context is unavailable.");
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      page.cleanup();

      const recognized = await worker.recognize(canvas);
      canvas.width = 0;
      canvas.height = 0;

      results.push({
        pageNumber: pageNum,
        text: recognized.data.text.trim(),
        confidence: Math.round(recognized.data.confidence ?? 0),
      });
    }

    options.onProgress?.(100, "OCR complete");
  } finally {
    await worker.terminate();
    await pdfDoc.cleanup();
    await loadingTask.destroy();
  }

  return results;
}
