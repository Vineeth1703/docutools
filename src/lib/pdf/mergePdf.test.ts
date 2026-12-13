import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PDFDocument } from "pdf-lib";
import { mergePdfDocuments, PdfMergeError } from "./mergePdf.ts";

async function createSamplePdf(pageCount: number, label: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([300, 400]);
    page.drawText(`${label} - Page ${i + 1}`, { x: 24, y: 350, size: 14 });
  }
  return doc.save();
}

describe("mergePdfDocuments", () => {
  it("merges multiple PDFs in the provided order and preserves total page count", async () => {
    const pdfA = await createSamplePdf(2, "First");
    const pdfB = await createSamplePdf(3, "Second");

    const progressEvents: number[] = [];
    const result = await mergePdfDocuments(
      [
        { name: "first.pdf", bytes: pdfA },
        { name: "second.pdf", bytes: pdfB },
      ],
      (p) => progressEvents.push(p.percent)
    );

    assert.equal(result.fileCount, 2);
    assert.equal(result.totalPages, 5);
    assert.deepEqual(result.pageCounts, [2, 3]);
    assert.ok(result.bytes.byteLength > 0);
    assert.equal(progressEvents[progressEvents.length - 1], 100);

    const loadedMerged = await PDFDocument.load(result.bytes);
    assert.equal(loadedMerged.getPageCount(), 5);
  });

  it("rejects fewer than 2 PDF files", async () => {
    const pdfA = await createSamplePdf(1, "Single");
    await assert.rejects(
      () => mergePdfDocuments([{ name: "only.pdf", bytes: pdfA }]),
      (err: unknown) => err instanceof PdfMergeError
    );
  });

  it("throws a clear PdfMergeError for corrupted PDFs", async () => {
    const pdfA = await createSamplePdf(1, "Valid");
    const corrupted = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x00, 0xff]);

    await assert.rejects(
      () =>
        mergePdfDocuments([
          { name: "valid.pdf", bytes: pdfA },
          { name: "broken.pdf", bytes: corrupted },
        ]),
      (err: unknown) =>
        err instanceof PdfMergeError && err.message.includes("broken.pdf")
    );
  });
});
