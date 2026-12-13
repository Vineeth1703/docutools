import { PDFDocument } from "pdf-lib";

export class PdfProcessingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfProcessingError";
  }
}

export async function loadReadablePdf(
  fileName: string,
  bytes: ArrayBuffer | Uint8Array,
  actionDescription = "process"
): Promise<PDFDocument> {
  let pdfDoc: PDFDocument;
  try {
    pdfDoc = await PDFDocument.load(bytes);
  } catch (error) {
    const rawMessage = error instanceof Error ? error.message.toLowerCase() : "";
    if (rawMessage.includes("encrypted") || rawMessage.includes("password")) {
      throw new PdfProcessingError(
        `"${fileName}" is password-protected. Please unlock it before attempting to ${actionDescription} it.`
      );
    }
    throw new PdfProcessingError(
      `"${fileName}" could not be read. It may be corrupted or not a valid PDF.`
    );
  }

  if (pdfDoc.isEncrypted) {
    throw new PdfProcessingError(
      `"${fileName}" is password-protected. Please unlock it before attempting to ${actionDescription} it.`
    );
  }

  if (pdfDoc.getPageCount() === 0) {
    throw new PdfProcessingError(`"${fileName}" has 0 pages.`);
  }

  return pdfDoc;
}

export async function inspectPdfPageCount(
  fileName: string,
  bytes: ArrayBuffer | Uint8Array
): Promise<number> {
  const doc = await loadReadablePdf(fileName, bytes, "inspect");
  return doc.getPageCount();
}

export async function buildPdfFromPages(
  sourcePdf: PDFDocument,
  oneBasedPages: number[]
): Promise<Uint8Array> {
  const targetPdf = await PDFDocument.create();
  const zeroBasedIndices = oneBasedPages.map((p) => p - 1);
  const copied = await targetPdf.copyPages(sourcePdf, zeroBasedIndices);
  for (const page of copied) {
    targetPdf.addPage(page);
  }
  return targetPdf.save();
}
