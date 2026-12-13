import { PDFDocument } from "pdf-lib";
import { loadReadablePdf, PdfProcessingError } from "./pdfLoad.ts";

export interface MergePdfInput {
  name: string;
  bytes: ArrayBuffer | Uint8Array;
}

export interface MergePdfProgress {
  currentFileIndex: number;
  totalFiles: number;
  currentFileName: string;
  percent: number;
}

export interface MergePdfResult {
  bytes: Uint8Array;
  totalPages: number;
  fileCount: number;
  pageCounts: number[];
}

export class PdfMergeError extends PdfProcessingError {
  constructor(message: string) {
    super(message);
    this.name = "PdfMergeError";
  }
}

export async function mergePdfDocuments(
  inputs: MergePdfInput[],
  onProgress?: (progress: MergePdfProgress) => void
): Promise<MergePdfResult> {
  if (inputs.length < 2) {
    throw new PdfMergeError("Please select at least 2 PDF files to merge.");
  }

  const mergedPdf = await PDFDocument.create();
  const pageCounts: number[] = [];
  let totalPages = 0;

  for (let index = 0; index < inputs.length; index++) {
    const input = inputs[index];
    onProgress?.({
      currentFileIndex: index + 1,
      totalFiles: inputs.length,
      currentFileName: input.name,
      percent: Math.round((index / inputs.length) * 85),
    });

    let sourcePdf;
    try {
      sourcePdf = await loadReadablePdf(input.name, input.bytes, "merge");
    } catch (error) {
      if (error instanceof PdfProcessingError) {
        throw new PdfMergeError(error.message);
      }
      throw error;
    }
    const pageCount = sourcePdf.getPageCount();
    const copiedPages = await mergedPdf.copyPages(
      sourcePdf,
      sourcePdf.getPageIndices()
    );
    for (const page of copiedPages) {
      mergedPdf.addPage(page);
    }

    pageCounts.push(pageCount);
    totalPages += pageCount;
  }

  onProgress?.({
    currentFileIndex: inputs.length,
    totalFiles: inputs.length,
    currentFileName: "Finalizing merged PDF",
    percent: 95,
  });

  const bytes = await mergedPdf.save();

  onProgress?.({
    currentFileIndex: inputs.length,
    totalFiles: inputs.length,
    currentFileName: "Complete",
    percent: 100,
  });

  return {
    bytes,
    totalPages,
    fileCount: inputs.length,
    pageCounts,
  };
}
