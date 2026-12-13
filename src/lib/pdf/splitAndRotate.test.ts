import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PDFDocument, degrees } from "pdf-lib";
import { flattenUniquePages, parsePageRanges } from "./pageRanges.ts";
import { PdfProcessingError } from "./pdfLoad.ts";
import { rotatePdfDocument } from "./rotatePdf.ts";
import { splitPdfDocument } from "./splitPdf.ts";

async function createSamplePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([300, 400]);
    page.drawText(`Page ${i + 1}`, { x: 24, y: 350, size: 14 });
  }
  return doc.save();
}

describe("parsePageRanges", () => {
  it("parses single pages and ranges into normalized groups and unique pages", () => {
    const groups = parsePageRanges("1-3, 5, 2-4", 6);
    assert.deepEqual(groups, [
      { label: "pages-1-3", pages: [1, 2, 3] },
      { label: "page-5", pages: [5] },
      { label: "pages-2-4", pages: [2, 3, 4] },
    ]);
    assert.deepEqual(flattenUniquePages(groups), [1, 2, 3, 5, 4]);
  });

  it("rejects empty, out-of-bounds, reversed, and malformed ranges", () => {
    assert.throws(() => parsePageRanges("", 4), PdfProcessingError);
    assert.throws(() => parsePageRanges("0-2", 4), PdfProcessingError);
    assert.throws(() => parsePageRanges("1-5", 4), PdfProcessingError);
    assert.throws(() => parsePageRanges("4-2", 4), PdfProcessingError);
    assert.throws(() => parsePageRanges("1, abc", 4), PdfProcessingError);
  });
});

describe("splitPdfDocument", () => {
  it("extracts selected ranges into one combined PDF", async () => {
    const bytes = await createSamplePdf(5);
    const outputs = await splitPdfDocument({
      fileName: "report.pdf",
      bytes,
      mode: "extract-combined",
      rangeExpression: "1-2, 5",
    });

    assert.equal(outputs.length, 1);
    assert.equal(outputs[0].fileName, "report-extracted.pdf");
    assert.equal(outputs[0].pageCount, 3);

    const loaded = await PDFDocument.load(outputs[0].bytes);
    assert.equal(loaded.getPageCount(), 3);
  });

  it("splits by comma-separated ranges into separate PDFs", async () => {
    const bytes = await createSamplePdf(5);
    const outputs = await splitPdfDocument({
      fileName: "book.pdf",
      bytes,
      mode: "split-ranges",
      rangeExpression: "1-2, 3-5",
    });

    assert.equal(outputs.length, 2);
    assert.equal(outputs[0].fileName, "book-pages-1-2.pdf");
    assert.equal(outputs[0].pageCount, 2);
    assert.equal(outputs[1].fileName, "book-pages-3-5.pdf");
    assert.equal(outputs[1].pageCount, 3);
  });

  it("splits every page into individual PDFs", async () => {
    const bytes = await createSamplePdf(3);
    const outputs = await splitPdfDocument({
      fileName: "slides.pdf",
      bytes,
      mode: "every-page",
    });

    assert.equal(outputs.length, 3);
    assert.deepEqual(
      outputs.map((o) => o.fileName),
      ["slides-page-1.pdf", "slides-page-2.pdf", "slides-page-3.pdf"]
    );
  });
});

describe("rotatePdfDocument", () => {
  it("rotates selected pages while preserving unrotated pages and stacking existing rotation", async () => {
    const doc = await PDFDocument.create();
    const p1 = doc.addPage([300, 400]);
    p1.setRotation(degrees(90));
    doc.addPage([300, 400]);
    const inputBytes = await doc.save();

    const result = await rotatePdfDocument({
      fileName: "scan.pdf",
      bytes: inputBytes,
      pageRotations: { 1: 90, 2: 270 },
    });

    assert.equal(result.totalPages, 2);
    assert.equal(result.rotatedCount, 2);

    const reloaded = await PDFDocument.load(result.bytes);
    assert.equal(reloaded.getPage(0).getRotation().angle, 180);
    assert.equal(reloaded.getPage(1).getRotation().angle, 270);
  });

  it("rejects saving when no page rotations are applied", async () => {
    const bytes = await createSamplePdf(2);
    await assert.rejects(
      () =>
        rotatePdfDocument({
          fileName: "scan.pdf",
          bytes,
          pageRotations: {},
        }),
      PdfProcessingError
    );
  });
});
