import {
  buildPdfFromPages,
  loadReadablePdf,
  PdfProcessingError,
} from "./pdfLoad.ts";

export interface PageEditResult {
  bytes: Uint8Array;
  originalPageCount: number;
  resultingPageCount: number;
}

export async function deletePdfPages(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  pagesToDelete: number[];
  onProgress?: (percent: number) => void;
}): Promise<PageEditResult> {
  const { fileName, bytes, pagesToDelete, onProgress } = options;

  if (pagesToDelete.length === 0) {
    throw new PdfProcessingError("Select at least 1 page to delete.");
  }

  onProgress?.(15);
  const sourcePdf = await loadReadablePdf(fileName, bytes, "edit");
  const totalPages = sourcePdf.getPageCount();

  const deleteSet = new Set<number>();
  for (const pageNum of pagesToDelete) {
    if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range (1 to ${totalPages}).`
      );
    }
    deleteSet.add(pageNum);
  }

  const remainingPages: number[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (!deleteSet.has(p)) {
      remainingPages.push(p);
    }
  }

  if (remainingPages.length === 0) {
    throw new PdfProcessingError(
      "You cannot delete every page. Keep at least 1 page in the document."
    );
  }

  onProgress?.(60);
  const resultBytes = await buildPdfFromPages(sourcePdf, remainingPages);
  onProgress?.(100);

  return {
    bytes: resultBytes,
    originalPageCount: totalPages,
    resultingPageCount: remainingPages.length,
  };
}

export async function reorderPdfPages(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  newOrder: number[];
  onProgress?: (percent: number) => void;
}): Promise<PageEditResult> {
  const { fileName, bytes, newOrder, onProgress } = options;

  onProgress?.(15);
  const sourcePdf = await loadReadablePdf(fileName, bytes, "reorder");
  const totalPages = sourcePdf.getPageCount();

  if (newOrder.length !== totalPages) {
    throw new PdfProcessingError(
      `Expected ${totalPages} pages in the new sequence, but received ${newOrder.length}.`
    );
  }

  const seen = new Set<number>();
  for (const pageNum of newOrder) {
    if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
      throw new PdfProcessingError(
        `Page ${pageNum} is out of range (1 to ${totalPages}).`
      );
    }
    if (seen.has(pageNum)) {
      throw new PdfProcessingError(
        `Duplicate page ${pageNum} found in the new page order.`
      );
    }
    seen.add(pageNum);
  }

  onProgress?.(65);
  const resultBytes = await buildPdfFromPages(sourcePdf, newOrder);
  onProgress?.(100);

  return {
    bytes: resultBytes,
    originalPageCount: totalPages,
    resultingPageCount: totalPages,
  };
}
