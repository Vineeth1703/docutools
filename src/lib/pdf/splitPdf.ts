import { flattenUniquePages, parsePageRanges } from "./pageRanges.ts";
import { buildPdfFromPages, loadReadablePdf, PdfProcessingError } from "./pdfLoad.ts";

export type SplitMode = "extract-combined" | "split-ranges" | "every-page";

export interface SplitOutputDocument {
  fileName: string;
  bytes: Uint8Array;
  pageCount: number;
  pageLabel: string;
}

export interface SplitPdfOptions {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  mode: SplitMode;
  rangeExpression?: string;
  onProgress?: (percent: number) => void;
}

function stripPdfExtension(fileName: string): string {
  return fileName.replace(/\.pdf$/i, "") || "document";
}

export async function splitPdfDocument(
  options: SplitPdfOptions
): Promise<SplitOutputDocument[]> {
  const { fileName, bytes, mode, rangeExpression = "", onProgress } = options;
  onProgress?.(10);

  const sourcePdf = await loadReadablePdf(fileName, bytes, "split");
  const totalPages = sourcePdf.getPageCount();
  const baseName = stripPdfExtension(fileName);

  if (mode === "every-page") {
    const outputs: SplitOutputDocument[] = [];
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const pageBytes = await buildPdfFromPages(sourcePdf, [pageNum]);
      outputs.push({
        fileName: `${baseName}-page-${pageNum}.pdf`,
        bytes: pageBytes,
        pageCount: 1,
        pageLabel: `Page ${pageNum}`,
      });
      onProgress?.(15 + Math.round((pageNum / totalPages) * 85));
    }
    return outputs;
  }

  const groups = parsePageRanges(rangeExpression, totalPages);

  if (mode === "extract-combined") {
    const selectedPages = flattenUniquePages(groups);
    if (selectedPages.length === 0) {
      throw new PdfProcessingError("Select at least one page to extract.");
    }
    onProgress?.(55);
    const outBytes = await buildPdfFromPages(sourcePdf, selectedPages);
    onProgress?.(100);
    return [
      {
        fileName: `${baseName}-extracted.pdf`,
        bytes: outBytes,
        pageCount: selectedPages.length,
        pageLabel: `${selectedPages.length} extracted ${selectedPages.length === 1 ? "page" : "pages"}`,
      },
    ];
  }

  // mode === "split-ranges": one separate PDF per comma-separated range group
  const outputs: SplitOutputDocument[] = [];
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const groupBytes = await buildPdfFromPages(sourcePdf, group.pages);
    outputs.push({
      fileName: `${baseName}-${group.label}.pdf`,
      bytes: groupBytes,
      pageCount: group.pages.length,
      pageLabel: group.label.replaceAll("-", " "),
    });
    onProgress?.(15 + Math.round(((i + 1) / groups.length) * 85));
  }

  return outputs;
}
