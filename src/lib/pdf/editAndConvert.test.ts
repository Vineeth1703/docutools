import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PDFDocument } from "pdf-lib";
import { parseCsvRows, renderBlocksToPdf } from "../documents/documentConversions.ts";
import {
  addHeadersFootersToPdf,
  addPageNumbersToPdf,
  addSignatureToPdf,
  addWatermarkToPdf,
  readPdfMetadata,
  toWinAnsiSafeText,
  updatePdfMetadata,
} from "./editPdf.ts";
import { comparePdfPagesText } from "./extractAndCompare.ts";
import { PdfProcessingError } from "./pdfLoad.ts";

const SAMPLE_PNG_1X1 = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  )
);

async function makePdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    doc.addPage([400, 600]);
  }
  return doc.save();
}

describe("editPdf helpers", () => {
  it("normalizes non-WinAnsi characters safely", () => {
    assert.equal(toWinAnsiSafeText("“Hello”—World…"), '"Hello"-World...');
  });

  it("applies watermark, page numbers, headers/footers, and signature cleanly", async () => {
    const base = await makePdf(2);

    const wm = await addWatermarkToPdf({
      fileName: "doc.pdf",
      bytes: base,
      text: "DRAFT",
    });
    assert.equal(wm.pageCount, 2);

    const numbered = await addPageNumbersToPdf({
      fileName: "doc.pdf",
      bytes: wm.bytes,
      position: "bottom-center",
      format: "n-of-total",
      skipFirstPage: true,
    });
    assert.equal(numbered.pageCount, 2);

    const hf = await addHeadersFootersToPdf({
      fileName: "doc.pdf",
      bytes: numbered.bytes,
      headerCenter: "DocuTools Report",
      footerRight: "Internal",
    });
    assert.equal(hf.pageCount, 2);

    const signed = await addSignatureToPdf({
      fileName: "doc.pdf",
      bytes: hf.bytes,
      signatureBytes: SAMPLE_PNG_1X1,
      signatureFormat: "png",
      pageNumber: 2,
      xPercent: 0.6,
      yPercent: 0.8,
      widthPercent: 0.25,
    });
    const loaded = await PDFDocument.load(signed.bytes);
    assert.equal(loaded.getPageCount(), 2);
  });

  it("rejects empty watermark or empty headers/footers", async () => {
    const base = await makePdf(1);
    await assert.rejects(
      () => addWatermarkToPdf({ fileName: "a.pdf", bytes: base, text: "   " }),
      PdfProcessingError
    );
    await assert.rejects(
      () => addHeadersFootersToPdf({ fileName: "a.pdf", bytes: base }),
      PdfProcessingError
    );
  });

  it("reads and updates PDF metadata", async () => {
    const base = await makePdf(1);
    const updated = await updatePdfMetadata({
      fileName: "meta.pdf",
      bytes: base,
      metadata: {
        title: "Annual Summary",
        author: "DocuTools",
        subject: "Finance",
        keywords: "pdf, summary",
        creator: "DocuTools Web",
        producer: "pdf-lib",
      },
    });

    const readBack = await readPdfMetadata("meta.pdf", updated.bytes);
    assert.equal(readBack.metadata.title, "Annual Summary");
    assert.equal(readBack.metadata.author, "DocuTools");
    assert.equal(readBack.metadata.subject, "Finance");
  });
});

describe("documentConversions & compare", () => {
  it("parses quoted CSV rows and renders multi-page PDF blocks", async () => {
    const rows = parseCsvRows('Name,Role\n"Doe, Jane","Lead Architect"\nBob,Engineer');
    assert.equal(rows.length, 3);
    assert.deepEqual(rows[1], ["Doe, Jane", "Lead Architect"]);

    const manyBlocks = Array.from({ length: 80 }, (_, idx) => ({
      text: `Line ${idx + 1}: Sample structured content converted to PDF.`,
      isHeading: idx === 0,
    }));
    const pdfRes = await renderBlocksToPdf({ title: "Test", blocks: manyBlocks });
    assert.ok(pdfRes.pageCount >= 2);
  });

  it("detects identical, modified, and added pages when comparing PDFs", () => {
    const diff = comparePdfPagesText(
      [
        { pageNumber: 1, text: "Hello\nWorld" },
        { pageNumber: 2, text: "Old line" },
      ],
      [
        { pageNumber: 1, text: "Hello\nWorld" },
        { pageNumber: 2, text: "New line" },
        { pageNumber: 3, text: "Extra page" },
      ]
    );

    assert.equal(diff.length, 3);
    assert.equal(diff[0].status, "unchanged");
    assert.equal(diff[1].status, "modified");
    assert.deepEqual(diff[1].onlyInA, ["Old line"]);
    assert.deepEqual(diff[1].onlyInB, ["New line"]);
    assert.equal(diff[2].status, "added-in-b");
  });
});
