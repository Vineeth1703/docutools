import { loadReadablePdf, PdfProcessingError } from "@/lib/pdf/pdfLoad";

export type ExportImageFormat = "jpg" | "png";

export interface ExportedPdfImage {
  pageNumber: number;
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  width: number;
  height: number;
}

export async function renderPdfToImages(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  format: ExportImageFormat;
  scale: number;
  jpgQuality?: number;
  onProgress?: (percent: number, completedPages: number, totalPages: number) => void;
}): Promise<ExportedPdfImage[]> {
  const {
    fileName,
    bytes,
    format,
    scale,
    jpgQuality = 0.88,
    onProgress,
  } = options;

  if (typeof window === "undefined") {
    throw new PdfProcessingError("PDF to image rendering requires a browser.");
  }

  const rawBytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  // Check encryption & corruption cleanly first
  await loadReadablePdf(fileName, rawBytes, "convert");

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const copy = new Uint8Array(rawBytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdfDoc = await loadingTask.promise;

  const baseName = fileName.replace(/\.pdf$/i, "") || "document";
  const mimeType = format === "jpg" ? "image/jpeg" : "image/png";
  const ext = format === "jpg" ? "jpg" : "png";
  const results: ExportedPdfImage[] = [];

  try {
    const totalPages = pdfDoc.numPages;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        page.cleanup();
        throw new PdfProcessingError("Canvas 2D context is unavailable.");
      }

      // White canvas backdrop ensures PDFs without opaque backgrounds render cleanly
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvas,
        canvasContext: ctx,
        viewport,
      }).promise;

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mimeType, format === "jpg" ? jpgQuality : undefined)
      );

      page.cleanup();
      const outWidth = canvas.width;
      const outHeight = canvas.height;
      canvas.width = 0;
      canvas.height = 0;

      if (!blob) {
        throw new PdfProcessingError(`Failed to render page ${pageNum} as ${ext.toUpperCase()}.`);
      }

      const imageBytes = new Uint8Array(await blob.arrayBuffer());
      results.push({
        pageNumber: pageNum,
        fileName: `${baseName}-page-${pageNum}.${ext}`,
        mimeType,
        bytes: imageBytes,
        width: outWidth,
        height: outHeight,
      });

      onProgress?.(Math.round((pageNum / totalPages) * 100), pageNum, totalPages);
    }
  } finally {
    await pdfDoc.cleanup();
    await loadingTask.destroy();
  }

  return results;
}
