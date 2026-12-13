import { PDFDocument } from "pdf-lib";
import { PdfProcessingError } from "@/lib/pdf/pdfLoad";

export async function unlockAuthorizedPdf(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  password: string;
  onProgress?: (percent: number) => void;
}): Promise<{ bytes: Uint8Array; pageCount: number }> {
  if (typeof window === "undefined") {
    throw new PdfProcessingError("Unlock PDF requires a browser.");
  }

  const rawBytes =
    options.bytes instanceof Uint8Array
      ? options.bytes
      : new Uint8Array(options.bytes);

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(rawBytes),
    password: options.password,
  });

  let pdfProxy;
  try {
    pdfProxy = await loadingTask.promise;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : "";
    if (msg.includes("password")) {
      throw new PdfProcessingError(
        "Incorrect password for this PDF. Please check the password and try again."
      );
    }
    throw new PdfProcessingError(
      `"${options.fileName}" could not be unlocked. It may be corrupted.`
    );
  }

  const outPdf = await PDFDocument.create();

  try {
    const total = pdfProxy.numPages;
    for (let pageNum = 1; pageNum <= total; pageNum++) {
      const page = await pdfProxy.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: 2 });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(renderViewport.width);
      canvas.height = Math.ceil(renderViewport.height);

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        page.cleanup();
        throw new PdfProcessingError("Canvas 2D context is unavailable.");
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvas, canvasContext: ctx, viewport: renderViewport }).promise;

      const jpegBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92)
      );

      page.cleanup();
      canvas.width = 0;
      canvas.height = 0;

      if (!jpegBlob) {
        throw new PdfProcessingError(`Failed to rebuild page ${pageNum}.`);
      }

      const jpgBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const embedded = await outPdf.embedJpg(jpgBytes);
      const outPage = outPdf.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      options.onProgress?.(Math.round((pageNum / total) * 95));
    }
  } finally {
    await pdfProxy.cleanup();
    await loadingTask.destroy();
  }

  const unlockedBytes = await outPdf.save();
  options.onProgress?.(100);

  return {
    bytes: unlockedBytes,
    pageCount: outPdf.getPageCount(),
  };
}
