import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PDFDocument } from "pdf-lib";
import { buildPdfFromImages, ImageToPdfError } from "./imageToPdf.ts";

// Valid 1x1 transparent PNG
const SAMPLE_PNG_1X1 = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  )
);

describe("buildPdfFromImages", () => {
  it("builds a multi-page A4 PDF from PNG images", async () => {
    const result = await buildPdfFromImages({
      images: [
        { name: "photo1.png", format: "png", bytes: SAMPLE_PNG_1X1 },
        { name: "photo2.png", format: "png", bytes: SAMPLE_PNG_1X1 },
      ],
      pageSize: "a4",
      orientation: "portrait",
      fitMode: "margin",
    });

    assert.equal(result.pageCount, 2);
    const loaded = await PDFDocument.load(result.bytes);
    assert.equal(loaded.getPageCount(), 2);
    assert.ok(Math.abs(loaded.getPage(0).getWidth() - 595.28) < 0.5);
    assert.ok(Math.abs(loaded.getPage(0).getHeight() - 841.89) < 0.5);
  });

  it("supports landscape Letter and fit-to-image sizing", async () => {
    const letterRes = await buildPdfFromImages({
      images: [{ name: "slide.png", format: "png", bytes: SAMPLE_PNG_1X1 }],
      pageSize: "letter",
      orientation: "landscape",
      fitMode: "full",
    });
    const letterPdf = await PDFDocument.load(letterRes.bytes);
    assert.equal(letterPdf.getPage(0).getWidth(), 792);
    assert.equal(letterPdf.getPage(0).getHeight(), 612);

    const fitRes = await buildPdfFromImages({
      images: [{ name: "dot.png", format: "png", bytes: SAMPLE_PNG_1X1 }],
      pageSize: "fit",
      orientation: "auto",
      fitMode: "full",
    });
    const fitPdf = await PDFDocument.load(fitRes.bytes);
    assert.equal(fitPdf.getPage(0).getWidth(), 1);
    assert.equal(fitPdf.getPage(0).getHeight(), 1);
  });

  it("rejects empty image list and corrupted image bytes", async () => {
    await assert.rejects(
      () =>
        buildPdfFromImages({
          images: [],
          pageSize: "a4",
          orientation: "auto",
          fitMode: "margin",
        }),
      ImageToPdfError
    );

    await assert.rejects(
      () =>
        buildPdfFromImages({
          images: [
            { name: "bad.png", format: "png", bytes: new Uint8Array([1, 2, 3]) },
          ],
          pageSize: "a4",
          orientation: "auto",
          fitMode: "margin",
        }),
      (err: unknown) =>
        err instanceof ImageToPdfError && err.message.includes("bad.png")
    );
  });
});
