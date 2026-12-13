import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PDFDocument } from "pdf-lib";
import { compressPdfLossless } from "./compressPdf.ts";
import { deletePdfPages, reorderPdfPages } from "./pageManagement.ts";
import { PdfProcessingError } from "./pdfLoad.ts";

async function createSamplePdf(pageSizes: Array<[number, number]>): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  pageSizes.forEach(([w, h], index) => {
    const page = doc.addPage([w, h]);
    page.drawText(`Page ${index + 1}`, { x: 20, y: h - 30, size: 12 });
  });
  return doc.save();
}

describe("compressPdfLossless", () => {
  it("rebuilds valid PDF and reports exact byte comparison honestly", async () => {
    const doc = await PDFDocument.create();
    doc.setTitle("Very Long Sample Title Metadata For Testing");
    doc.setAuthor("DocuTools Author");
    doc.setSubject("Sample Subject");
    const page = doc.addPage([400, 600]);
    page.drawText("Hello compression", { x: 40, y: 500, size: 16 });
    const inputBytes = await doc.save({ useObjectStreams: false });

    const result = await compressPdfLossless({
      fileName: "sample.pdf",
      bytes: inputBytes,
      stripMetadata: true,
    });

    assert.equal(result.originalSize, inputBytes.byteLength);
    assert.equal(result.compressedSize, result.bytes.byteLength);
    assert.equal(result.wasReduced, result.compressedSize < result.originalSize);
    assert.equal(result.pageCount, 1);

    const reloaded = await PDFDocument.load(result.bytes);
    assert.equal(reloaded.getPageCount(), 1);
  });
});

describe("deletePdfPages", () => {
  it("removes selected pages and preserves remaining page sizes", async () => {
    const bytes = await createSamplePdf([
      [200, 300],
      [250, 350],
      [300, 400],
      [350, 450],
    ]);

    const result = await deletePdfPages({
      fileName: "four.pdf",
      bytes,
      pagesToDelete: [2, 4],
    });

    assert.equal(result.originalPageCount, 4);
    assert.equal(result.resultingPageCount, 2);

    const reloaded = await PDFDocument.load(result.bytes);
    assert.equal(reloaded.getPageCount(), 2);
    assert.equal(reloaded.getPage(0).getWidth(), 200);
    assert.equal(reloaded.getPage(1).getWidth(), 300);
  });

  it("rejects deleting all pages or zero pages", async () => {
    const bytes = await createSamplePdf([
      [200, 300],
      [250, 350],
    ]);

    await assert.rejects(
      () => deletePdfPages({ fileName: "two.pdf", bytes, pagesToDelete: [] }),
      PdfProcessingError
    );

    await assert.rejects(
      () => deletePdfPages({ fileName: "two.pdf", bytes, pagesToDelete: [1, 2] }),
      PdfProcessingError
    );
  });
});

describe("reorderPdfPages", () => {
  it("reorders pages in the exact new sequence", async () => {
    const bytes = await createSamplePdf([
      [100, 200],
      [200, 200],
      [300, 200],
    ]);

    const result = await reorderPdfPages({
      fileName: "ordered.pdf",
      bytes,
      newOrder: [3, 1, 2],
    });

    assert.equal(result.resultingPageCount, 3);
    const reloaded = await PDFDocument.load(result.bytes);
    assert.equal(reloaded.getPage(0).getWidth(), 300);
    assert.equal(reloaded.getPage(1).getWidth(), 100);
    assert.equal(reloaded.getPage(2).getWidth(), 200);
  });

  it("rejects duplicate or missing page indices", async () => {
    const bytes = await createSamplePdf([
      [100, 200],
      [200, 200],
      [300, 200],
    ]);

    await assert.rejects(
      () => reorderPdfPages({ fileName: "ordered.pdf", bytes, newOrder: [1, 1, 2] }),
      PdfProcessingError
    );

    await assert.rejects(
      () => reorderPdfPages({ fileName: "ordered.pdf", bytes, newOrder: [1, 2] }),
      PdfProcessingError
    );
  });
});
