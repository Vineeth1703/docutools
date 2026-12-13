import { Document, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } from "docx";
import JSZip from "jszip";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { toWinAnsiSafeText } from "../pdf/editPdf.ts";
import { extractPdfTextPages } from "../pdf/extractAndCompare.ts";
import { PdfProcessingError } from "../pdf/pdfLoad.ts";

export interface DocumentBlock {
  text: string;
  isHeading?: boolean;
  isPageBreak?: boolean;
}

export async function renderBlocksToPdf(options: {
  title?: string;
  blocks: DocumentBlock[];
  pageSize?: "a4" | "letter";
  landscape?: boolean;
}): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { title, blocks, pageSize = "a4", landscape = false } = options;

  if (blocks.length === 0) {
    throw new PdfProcessingError("No readable content was found to convert to PDF.");
  }

  const pdfDoc = await PDFDocument.create();
  if (title) pdfDoc.setTitle(toWinAnsiSafeText(title));

  const bodyFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const [baseW, baseH] = pageSize === "letter" ? [612, 792] : [595.28, 841.89];
  const pageWidth = landscape ? baseH : baseW;
  const pageHeight = landscape ? baseW : baseH;
  const margin = 48;
  const maxLineWidth = pageWidth - margin * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - margin;

  const ensureRoom = (neededHeight: number) => {
    if (cursorY - neededHeight < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - margin;
    }
  };

  for (const block of blocks) {
    if (block.isPageBreak) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - margin;
      continue;
    }

    const clean = toWinAnsiSafeText(block.text).trim();
    if (!clean) {
      cursorY -= 8;
      continue;
    }

    const font = block.isHeading ? boldFont : bodyFont;
    const fontSize = block.isHeading ? 14 : 10.5;
    const lineHeight = block.isHeading ? 20 : 15;

    if (block.isHeading) {
      cursorY -= 6;
    }

    const words = clean.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxLineWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          ensureRoom(lineHeight);
          page.drawText(currentLine, {
            x: margin,
            y: cursorY,
            size: fontSize,
            font,
            color: rgb(0.12, 0.16, 0.24),
          });
          cursorY -= lineHeight;
        }
        currentLine = word;
      }
    }

    if (currentLine) {
      ensureRoom(lineHeight);
      page.drawText(currentLine, {
        x: margin,
        y: cursorY,
        size: fontSize,
        font,
        color: rgb(0.12, 0.16, 0.24),
      });
      cursorY -= lineHeight;
    }

    cursorY -= block.isHeading ? 6 : 4;
  }

  return {
    bytes: await pdfDoc.save(),
    pageCount: pdfDoc.getPageCount(),
  };
}

export async function convertPdfToDocx(options: {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  onProgress?: (percent: number) => void;
}): Promise<{ bytes: Uint8Array; pageCount: number; characterCount: number }> {
  const pages = await extractPdfTextPages({
    fileName: options.fileName,
    bytes: options.bytes,
    onProgress: (p) => options.onProgress?.(Math.round(p * 0.8)),
  });

  const children: Paragraph[] = [];
  let characterCount = 0;

  pages.forEach((page, pageIndex) => {
    const trimmed = page.text.trim();
    characterCount += trimmed.length;

    if (pageIndex > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        children: [new TextRun({ text: `Page ${page.pageNumber}`, bold: true })],
      })
    );

    const lines = trimmed ? trimmed.split("\n") : ["[No selectable text detected on this page]"];
    for (const line of lines) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: line })],
        })
      );
    }
  });

  const doc = new Document({
    sections: [{ children }],
  });

  const docxBuffer = await Packer.toArrayBuffer(doc);
  const docxBytes = new Uint8Array(docxBuffer);
  options.onProgress?.(100);

  return {
    bytes: docxBytes,
    pageCount: pages.length,
    characterCount,
  };
}

export async function convertDocxToPdf(options: {
  fileName: string;
  bytes: ArrayBuffer;
}): Promise<{ bytes: Uint8Array; pageCount: number }> {
  if (options.fileName.toLowerCase().endsWith(".doc")) {
    throw new PdfProcessingError(
      "Legacy binary .doc files require desktop/server Word conversion. Please save as .docx and try again."
    );
  }

  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ arrayBuffer: options.bytes });
  const lines = result.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new PdfProcessingError(
      `"${options.fileName}" did not contain readable text content.`
    );
  }

  const blocks: DocumentBlock[] = lines.map((line, index) => ({
    text: line,
    isHeading: index === 0 && line.length < 80,
  }));

  return renderBlocksToPdf({
    title: options.fileName.replace(/\.docx$/i, ""),
    blocks,
  });
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export async function convertSpreadsheetToPdf(options: {
  fileName: string;
  bytes: ArrayBuffer;
}): Promise<{ bytes: Uint8Array; pageCount: number; sheetCount: number }> {
  const lower = options.fileName.toLowerCase();
  if (lower.endsWith(".xls")) {
    throw new PdfProcessingError(
      "Legacy binary .xls spreadsheets are not supported in browser mode. Please save as .xlsx or .csv."
    );
  }

  const blocks: DocumentBlock[] = [];
  let sheetCount = 1;

  if (lower.endsWith(".csv")) {
    const text = new TextDecoder().decode(options.bytes);
    const rows = parseCsvRows(text);
    if (rows.length === 0) {
      throw new PdfProcessingError("The CSV file is empty.");
    }
    blocks.push({ text: options.fileName, isHeading: true });
    rows.forEach((r, idx) => {
      blocks.push({ text: r.join("  |  "), isHeading: idx === 0 });
    });
  } else {
    const zip = await JSZip.loadAsync(options.bytes);
    const sharedStringsXml = await zip.file("xl/sharedStrings.xml")?.async("string");
    const sharedStrings: string[] = [];

    if (sharedStringsXml && typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(sharedStringsXml, "application/xml");
      const siNodes = Array.from(doc.getElementsByTagName("si"));
      for (const si of siNodes) {
        sharedStrings.push(si.textContent ?? "");
      }
    }

    const sheetPaths = Object.keys(zip.files)
      .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (sheetPaths.length === 0 || typeof DOMParser === "undefined") {
      throw new PdfProcessingError(
        `"${options.fileName}" does not appear to be a valid .xlsx workbook.`
      );
    }

    sheetCount = sheetPaths.length;

    for (let sIdx = 0; sIdx < sheetPaths.length; sIdx++) {
      const xmlText = await zip.file(sheetPaths[sIdx])?.async("string");
      if (!xmlText) continue;

      if (sIdx > 0) blocks.push({ text: "", isPageBreak: true });
      blocks.push({ text: `Sheet ${sIdx + 1}`, isHeading: true });

      const xmlDoc = new DOMParser().parseFromString(xmlText, "application/xml");
      const rowNodes = Array.from(xmlDoc.getElementsByTagName("row"));

      for (let rIdx = 0; rIdx < rowNodes.length; rIdx++) {
        const cellNodes = Array.from(rowNodes[rIdx].getElementsByTagName("c"));
        const values = cellNodes.map((cell) => {
          const type = cell.getAttribute("t");
          const vNode = cell.getElementsByTagName("v")[0];
          const isNode = cell.getElementsByTagName("is")[0];
          if (type === "s" && vNode?.textContent) {
            const idx = Number.parseInt(vNode.textContent, 10);
            return sharedStrings[idx] ?? "";
          }
          if (isNode) {
            return isNode.textContent ?? "";
          }
          return vNode?.textContent ?? "";
        });

        const joined = values.filter(Boolean).join("  |  ");
        if (joined) {
          blocks.push({ text: joined, isHeading: rIdx === 0 });
        }
      }
    }
  }

  const rendered = await renderBlocksToPdf({
    title: options.fileName,
    blocks,
    landscape: true,
  });

  return {
    ...rendered,
    sheetCount,
  };
}

export async function convertPptxToPdf(options: {
  fileName: string;
  bytes: ArrayBuffer;
}): Promise<{ bytes: Uint8Array; pageCount: number; slideCount: number }> {
  if (options.fileName.toLowerCase().endsWith(".ppt")) {
    throw new PdfProcessingError(
      "Legacy binary .ppt files are not supported in browser mode. Please save as .pptx."
    );
  }

  if (typeof DOMParser === "undefined") {
    throw new PdfProcessingError("PPTX parsing requires a browser DOMParser.");
  }

  const zip = await JSZip.loadAsync(options.bytes);
  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (slidePaths.length === 0) {
    throw new PdfProcessingError(
      `"${options.fileName}" does not contain readable .pptx slides.`
    );
  }

  const blocks: DocumentBlock[] = [];
  for (let i = 0; i < slidePaths.length; i++) {
    const xmlStr = await zip.file(slidePaths[i])?.async("string");
    if (!xmlStr) continue;

    if (i > 0) blocks.push({ text: "", isPageBreak: true });
    blocks.push({ text: `Slide ${i + 1}`, isHeading: true });

    const doc = new DOMParser().parseFromString(xmlStr, "application/xml");
    const paragraphs = Array.from(doc.getElementsByTagName("a:p"));
    let hasText = false;
    for (const p of paragraphs) {
      const textRuns = Array.from(p.getElementsByTagName("a:t"))
        .map((n) => n.textContent ?? "")
        .join("");
      if (textRuns.trim()) {
        blocks.push({ text: textRuns.trim(), isHeading: !hasText });
        hasText = true;
      }
    }
    if (!hasText) {
      blocks.push({ text: "[Slide contains only shapes or images]" });
    }
  }

  const rendered = await renderBlocksToPdf({
    title: options.fileName,
    blocks,
    landscape: true,
  });

  return {
    ...rendered,
    slideCount: slidePaths.length,
  };
}

export async function convertHtmlToPdf(options: {
  html: string;
  title?: string;
}): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const rawHtml = options.html.trim();
  if (!rawHtml) {
    throw new PdfProcessingError("Please enter or upload HTML content first.");
  }

  if (typeof DOMParser === "undefined") {
    throw new PdfProcessingError("HTML conversion requires a browser DOMParser.");
  }

  const doc = new DOMParser().parseFromString(rawHtml, "text/html");
  doc.querySelectorAll("script, style, noscript").forEach((el) => el.remove());

  const blocks: DocumentBlock[] = [];
  const docTitle = doc.title?.trim() || options.title?.trim();
  if (docTitle) {
    blocks.push({ text: docTitle, isHeading: true });
  }

  const elements = doc.body.querySelectorAll("h1, h2, h3, h4, p, li, pre, blockquote");
  if (elements.length > 0) {
    elements.forEach((el) => {
      const text = el.textContent?.trim();
      if (!text) return;
      const isHeading = /^H[1-4]$/.test(el.tagName);
      const prefix = el.tagName === "LI" ? "• " : "";
      blocks.push({ text: `${prefix}${text}`, isHeading });
    });
  } else {
    const fallbackLines = (doc.body.textContent ?? "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of fallbackLines) {
      blocks.push({ text: line });
    }
  }

  return renderBlocksToPdf({
    title: docTitle || "html-document",
    blocks,
  });
}
