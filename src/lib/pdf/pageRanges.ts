import { PdfProcessingError } from "./pdfLoad.ts";

export interface PageRangeGroup {
  label: string;
  pages: number[];
}

const SINGLE_PAGE_REGEX = /^\d+$/;
const RANGE_REGEX = /^(\d+)\s*-\s*(\d+)$/;

export function parsePageRanges(
  expression: string,
  totalPages: number
): PageRangeGroup[] {
  if (totalPages < 1) {
    throw new PdfProcessingError("The PDF does not contain any pages.");
  }

  const trimmed = expression.trim();
  if (!trimmed) {
    throw new PdfProcessingError(
      `Please enter page numbers or ranges (for example: 1-3, 5). This PDF has ${totalPages} ${totalPages === 1 ? "page" : "pages"}.`
    );
  }

  const rawTokens = trimmed.split(",");
  const groups: PageRangeGroup[] = [];

  for (const rawToken of rawTokens) {
    const token = rawToken.trim();
    if (!token) {
      throw new PdfProcessingError(
        "Found an empty comma-separated range. Example format: 1-3, 5, 7-9."
      );
    }

    if (SINGLE_PAGE_REGEX.test(token)) {
      const pageNum = Number.parseInt(token, 10);
      if (pageNum < 1 || pageNum > totalPages) {
        throw new PdfProcessingError(
          `Page ${pageNum} is out of range. Enter numbers between 1 and ${totalPages}.`
        );
      }
      groups.push({ label: `page-${pageNum}`, pages: [pageNum] });
      continue;
    }

    const match = RANGE_REGEX.exec(token);
    if (!match) {
      throw new PdfProcessingError(
        `Invalid range "${token}". Use single pages or ranges like 1-3, 5.`
      );
    }

    const start = Number.parseInt(match[1], 10);
    const end = Number.parseInt(match[2], 10);

    if (start < 1 || end > totalPages) {
      throw new PdfProcessingError(
        `Range "${token}" is out of bounds. Pages must be between 1 and ${totalPages}.`
      );
    }
    if (start > end) {
      throw new PdfProcessingError(
        `Invalid range "${token}": start page (${start}) cannot be greater than end page (${end}).`
      );
    }

    const pages: number[] = [];
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    groups.push({
      label: start === end ? `page-${start}` : `pages-${start}-${end}`,
      pages,
    });
  }

  return groups;
}

export function flattenUniquePages(groups: PageRangeGroup[]): number[] {
  const seen = new Set<number>();
  const ordered: number[] = [];
  for (const group of groups) {
    for (const page of group.pages) {
      if (!seen.has(page)) {
        seen.add(page);
        ordered.push(page);
      }
    }
  }
  return ordered;
}
