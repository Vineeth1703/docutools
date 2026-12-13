import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";
import { loadReadablePdf, PdfProcessingError } from "./pdfLoad.ts";

export type WatermarkPosition = "center" | "top" | "bottom";
export type WatermarkColor = "slate" | "blue" | "red";

export interface WatermarkOptions {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  text: string;
  opacity?: number;
  fontSize?: number;
  angleDegrees?: number;
  position?: WatermarkPosition;
  color?: WatermarkColor;
}

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-center";

export type PageNumberFormat = "number-only" | "page-n" | "n-of-total";

export interface PageNumbersOptions {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  position: PageNumberPosition;
  format: PageNumberFormat;
  startNumber?: number;
  skipFirstPage?: boolean;
  fontSize?: number;
}

export interface HeadersFootersOptions {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  headerLeft?: string;
  headerCenter?: string;
  headerRight?: string;
  footerLeft?: string;
  footerCenter?: string;
  footerRight?: string;
  skipFirstPage?: boolean;
  fontSize?: number;
}

export interface SignPdfOptions {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  signatureBytes: Uint8Array;
  signatureFormat: "png" | "jpg";
  pageNumber: number;
  xPercent: number; // 0..1 from left
  yPercent: number; // 0..1 from top
  widthPercent: number; // 0.08..0.6 of page width
}

export interface PdfMetadataFields {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}

/**
 * Standard PDF Type1 fonts use WinAnsi encoding; normalize common punctuation
 * and replace unsupported glyphs instead of throwing encoding errors.
 */
export function toWinAnsiSafeText(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function getWatermarkRgb(color: WatermarkColor) {
  switch (color) {
    case "blue":
      return rgb(0.15, 0.39, 0.92);
    case "red":
      return rgb(0.86, 0.15, 0.15);
    default:
      return rgb(0.28, 0.33, 0.41);
  }
}

export async function addWatermarkToPdf(
  options: WatermarkOptions
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const safeText = toWinAnsiSafeText(options.text).trim();
  if (!safeText) {
    throw new PdfProcessingError("Please enter watermark text.");
  }

  const pdfDoc = await loadReadablePdf(options.fileName, options.bytes, "watermark");
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  const fontSize = Math.min(120, Math.max(12, options.fontSize ?? 42));
  const opacity = Math.min(1, Math.max(0.05, options.opacity ?? 0.25));
  const angle = options.angleDegrees ?? 45;
  const color = getWatermarkRgb(options.color ?? "slate");
  const position = options.position ?? "center";

  for (const page of pages) {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(safeText, fontSize);
    const x = Math.max(24, (width - textWidth) / 2);
    const y =
      position === "top"
        ? height - Math.max(60, fontSize * 1.5)
        : position === "bottom"
          ? Math.max(40, fontSize)
          : height / 2 - fontSize / 3;

    page.drawText(safeText, {
      x,
      y,
      size: fontSize,
      font,
      color,
      opacity,
      rotate: degrees(angle),
    });
  }

  return { bytes: await pdfDoc.save(), pageCount: pages.length };
}

function formatNumberLabel(
  pageIndex: number,
  totalPages: number,
  startNumber: number,
  format: PageNumberFormat
): string {
  const displayNum = startNumber + pageIndex;
  switch (format) {
    case "page-n":
      return `Page ${displayNum}`;
    case "n-of-total":
      return `${displayNum} / ${startNumber + totalPages - 1}`;
    default:
      return `${displayNum}`;
  }
}

export async function addPageNumbersToPdf(
  options: PageNumbersOptions
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await loadReadablePdf(options.fileName, options.bytes, "number");
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const fontSize = Math.min(24, Math.max(8, options.fontSize ?? 11));
  const startNumber = options.startNumber ?? 1;
  const margin = 28;

  pages.forEach((page, index) => {
    if (options.skipFirstPage && index === 0) return;

    const label = formatNumberLabel(index, pages.length, startNumber, options.format);
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, fontSize);

    let x = (width - textWidth) / 2;
    if (options.position === "bottom-left") x = margin;
    if (options.position === "bottom-right") x = Math.max(margin, width - textWidth - margin);

    const y =
      options.position === "top-center"
        ? Math.max(margin, height - margin)
        : margin;

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.2, 0.25, 0.33),
    });
  });

  return { bytes: await pdfDoc.save(), pageCount: pages.length };
}

function drawAlignedRowText(
  page: ReturnType<PDFDocument["getPages"]>[number],
  font: PDFFont,
  fontSize: number,
  y: number,
  left?: string,
  center?: string,
  right?: string
) {
  const { width } = page.getSize();
  const margin = 32;
  const color = rgb(0.25, 0.3, 0.38);

  if (left?.trim()) {
    page.drawText(toWinAnsiSafeText(left.trim()), { x: margin, y, size: fontSize, font, color });
  }
  if (center?.trim()) {
    const safe = toWinAnsiSafeText(center.trim());
    const textWidth = font.widthOfTextAtSize(safe, fontSize);
    page.drawText(safe, {
      x: Math.max(margin, (width - textWidth) / 2),
      y,
      size: fontSize,
      font,
      color,
    });
  }
  if (right?.trim()) {
    const safe = toWinAnsiSafeText(right.trim());
    const textWidth = font.widthOfTextAtSize(safe, fontSize);
    page.drawText(safe, {
      x: Math.max(margin, width - textWidth - margin),
      y,
      size: fontSize,
      font,
      color,
    });
  }
}

export async function addHeadersFootersToPdf(
  options: HeadersFootersOptions
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const hasAnyText = [
    options.headerLeft,
    options.headerCenter,
    options.headerRight,
    options.footerLeft,
    options.footerCenter,
    options.footerRight,
  ].some((val) => Boolean(val?.trim()));

  if (!hasAnyText) {
    throw new PdfProcessingError("Enter at least one header or footer field.");
  }

  const pdfDoc = await loadReadablePdf(options.fileName, options.bytes, "edit");
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const fontSize = Math.min(20, Math.max(8, options.fontSize ?? 10));

  pages.forEach((page, index) => {
    if (options.skipFirstPage && index === 0) return;
    const { height } = page.getSize();

    drawAlignedRowText(
      page,
      font,
      fontSize,
      Math.max(24, height - 28),
      options.headerLeft,
      options.headerCenter,
      options.headerRight
    );

    drawAlignedRowText(
      page,
      font,
      fontSize,
      24,
      options.footerLeft,
      options.footerCenter,
      options.footerRight
    );
  });

  return { bytes: await pdfDoc.save(), pageCount: pages.length };
}

export async function addSignatureToPdf(
  options: SignPdfOptions
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await loadReadablePdf(options.fileName, options.bytes, "sign");
  const pages = pdfDoc.getPages();

  if (options.pageNumber < 1 || options.pageNumber > pages.length) {
    throw new PdfProcessingError(
      `Selected page ${options.pageNumber} is out of range (1 to ${pages.length}).`
    );
  }

  let embedded;
  try {
    embedded =
      options.signatureFormat === "jpg"
        ? await pdfDoc.embedJpg(options.signatureBytes)
        : await pdfDoc.embedPng(options.signatureBytes);
  } catch {
    throw new PdfProcessingError("Signature image could not be embedded.");
  }

  const page = pages[options.pageNumber - 1];
  const { width: pageW, height: pageH } = page.getSize();
  const drawWidth = Math.max(40, Math.min(pageW * 0.7, pageW * options.widthPercent));
  const aspect = embedded.height / Math.max(1, embedded.width);
  const drawHeight = drawWidth * aspect;

  const clampedX = Math.max(0, Math.min(pageW - drawWidth, options.xPercent * pageW));
  const pdfYFromBottom = pageH - options.yPercent * pageH - drawHeight;
  const clampedY = Math.max(0, Math.min(pageH - drawHeight, pdfYFromBottom));

  page.drawImage(embedded, {
    x: clampedX,
    y: clampedY,
    width: drawWidth,
    height: drawHeight,
  });

  return { bytes: await pdfDoc.save(), pageCount: pages.length };
}

export async function readPdfMetadata(
  fileName: string,
  bytes: ArrayBuffer | Uint8Array
): Promise<{ metadata: PdfMetadataFields; pageCount: number }> {
  const pdfDoc = await loadReadablePdf(fileName, bytes, "inspect metadata for");
  return {
    pageCount: pdfDoc.getPageCount(),
    metadata: {
      title: pdfDoc.getTitle() ?? "",
      author: pdfDoc.getAuthor() ?? "",
      subject: pdfDoc.getSubject() ?? "",
      keywords: pdfDoc.getKeywords() ?? "",
      creator: pdfDoc.getCreator() ?? "",
      producer: pdfDoc.getProducer() ?? "",
    },
  };
}

export async function updatePdfMetadata(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  metadata: PdfMetadataFields;
}): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await loadReadablePdf(
    options.fileName,
    options.bytes,
    "update metadata for"
  );
  const m = options.metadata;

  pdfDoc.setTitle(toWinAnsiSafeText(m.title.trim()));
  pdfDoc.setAuthor(toWinAnsiSafeText(m.author.trim()));
  pdfDoc.setSubject(toWinAnsiSafeText(m.subject.trim()));
  const keywordList = m.keywords
    .split(",")
    .map((k) => toWinAnsiSafeText(k.trim()))
    .filter(Boolean);
  pdfDoc.setKeywords(keywordList);
  pdfDoc.setCreator(toWinAnsiSafeText(m.creator.trim()));
  pdfDoc.setProducer(toWinAnsiSafeText(m.producer.trim()));

  return {
    bytes: await pdfDoc.save(),
    pageCount: pdfDoc.getPageCount(),
  };
}
