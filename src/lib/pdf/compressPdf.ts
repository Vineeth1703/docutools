import { PDFDocument } from "pdf-lib";
import { loadReadablePdf, PdfProcessingError } from "./pdfLoad.ts";

export type CompressionPreset = "lossless" | "balanced" | "strong";

export interface CompressPdfResult {
  bytes: Uint8Array;
  originalSize: number;
  compressedSize: number;
  wasReduced: boolean;
  pageCount: number;
  note: string;
}

function asUint8Array(bytes: ArrayBuffer | Uint8Array): Uint8Array {
  return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
}

/**
 * Lossless structural optimization via pdf-lib:
 * Copies pages into a clean PDFDocument (dropping unreferenced/incremental history),
 * optionally clears non-essential metadata, and saves with object streams enabled.
 */
export async function compressPdfLossless(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  stripMetadata?: boolean;
  onProgress?: (percent: number) => void;
}): Promise<CompressPdfResult> {
  const { fileName, bytes, stripMetadata = true, onProgress } = options;
  const rawBytes = asUint8Array(bytes);
  const originalSize = rawBytes.byteLength;

  onProgress?.(20);
  const sourcePdf = await loadReadablePdf(fileName, rawBytes, "compress");
  const pageCount = sourcePdf.getPageCount();

  const cleanPdf = await PDFDocument.create();
  const copied = await cleanPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
  for (const page of copied) {
    cleanPdf.addPage(page);
  }

  if (!stripMetadata) {
    const title = sourcePdf.getTitle();
    const author = sourcePdf.getAuthor();
    if (title) cleanPdf.setTitle(title);
    if (author) cleanPdf.setAuthor(author);
  }

  onProgress?.(75);
  const rebuiltBytes = await cleanPdf.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });
  onProgress?.(100);

  const wasReduced = rebuiltBytes.byteLength < originalSize;
  return {
    bytes: rebuiltBytes,
    originalSize,
    compressedSize: rebuiltBytes.byteLength,
    wasReduced,
    pageCount,
    note: wasReduced
      ? "Removed unused PDF objects and enabled compressed object streams while keeping text crisp and selectable."
      : "This PDF is already compact—lossless optimization could not reduce it further. Try Balanced or Strong mode if it contains scanned images.",
  };
}

/**
 * Browser-only rasterized compression for image-heavy or scanned PDFs.
 * Re-renders pages at a target scale and JPEG quality, then embeds them into a fresh PDF.
 */
export async function compressPdfBrowser(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  preset: CompressionPreset;
  stripMetadata?: boolean;
  onProgress?: (percent: number) => void;
}): Promise<CompressPdfResult> {
  const {
    fileName,
    bytes,
    preset,
    stripMetadata = true,
    onProgress,
  } = options;

  if (preset === "lossless") {
    return compressPdfLossless({ fileName, bytes, stripMetadata, onProgress });
  }

  if (typeof window === "undefined") {
    throw new PdfProcessingError(
      "Image-based PDF compression requires a browser environment."
    );
  }

  const rawBytes = asUint8Array(bytes);
  const originalSize = rawBytes.byteLength;
  onProgress?.(10);

  // Verify readability/encryption consistently with pdf-lib first
  const sourceCheck = await loadReadablePdf(fileName, rawBytes, "compress");
  const expectedPages = sourceCheck.getPageCount();

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const copy = new Uint8Array(rawBytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdfProxy = await loadingTask.promise;

  const scale = preset === "strong" ? 1.15 : 1.5;
  const jpegQuality = preset === "strong" ? 0.58 : 0.78;
  const outPdf = await PDFDocument.create();

  try {
    const total = pdfProxy.numPages || expectedPages;

    for (let pageNum = 1; pageNum <= total; pageNum++) {
      const page = await pdfProxy.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(renderViewport.width);
      canvas.height = Math.ceil(renderViewport.height);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        page.cleanup();
        throw new PdfProcessingError("Canvas 2D context is unavailable in this browser.");
      }

      // Fill white background before drawing transparent PDF regions for JPEG output
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvas,
        canvasContext: ctx,
        viewport: renderViewport,
      }).promise;

      const jpegBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", jpegQuality)
      );

      page.cleanup();
      canvas.width = 0;
      canvas.height = 0;

      if (!jpegBlob) {
        throw new PdfProcessingError(`Failed to encode page ${pageNum} as JPEG.`);
      }

      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const embeddedImage = await outPdf.embedJpg(jpegBytes);
      const pdfPage = outPdf.addPage([baseViewport.width, baseViewport.height]);
      pdfPage.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      onProgress?.(15 + Math.round((pageNum / total) * 75));
    }
  } finally {
    await pdfProxy.cleanup();
    await loadingTask.destroy();
  }

  const savedBytes = await outPdf.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });
  onProgress?.(100);

  const wasReduced = savedBytes.byteLength < originalSize;
  return {
    bytes: savedBytes,
    originalSize,
    compressedSize: savedBytes.byteLength,
    wasReduced,
    pageCount: expectedPages,
    note: wasReduced
      ? `Re-encoded ${expectedPages} ${expectedPages === 1 ? "page" : "pages"} using ${preset} JPEG optimization.`
      : "Re-encoding did not shrink this file below its original size because the source PDF is already smaller.",
  };
}
