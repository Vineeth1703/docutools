import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectKindFromBytes,
  formatFileSize,
  sanitizeFilename,
  validateDocumentUploadSignature,
  validateFileBatch,
  validateSingleFile,
} from "./fileValidation.ts";

function makeFile(bytes: number[], name: string, type: string): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

describe("detectKindFromBytes", () => {
  it("identifies PDF, JPG, PNG, and WebP signatures", () => {
    assert.equal(detectKindFromBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])), "pdf");
    assert.equal(detectKindFromBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "jpg");
    assert.equal(
      detectKindFromBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
      "png"
    );
    assert.equal(
      detectKindFromBytes(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])
      ),
      "webp"
    );
  });

  it("returns null for unknown or too-short byte arrays", () => {
    assert.equal(detectKindFromBytes(new Uint8Array([0x25, 0x50, 0x44])), null);
    assert.equal(detectKindFromBytes(new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03])), null);
  });
});

describe("sanitizeFilename", () => {
  it("strips path segments and unsafe characters", () => {
    assert.equal(sanitizeFilename("..\\..\\evil<name>:file?.pdf"), "evil_name__file_.pdf");
    assert.equal(sanitizeFilename("   "), "document");
  });
});

describe("formatFileSize", () => {
  it("formats bytes into human-readable units", () => {
    assert.equal(formatFileSize(0), "0 B");
    assert.equal(formatFileSize(512), "512 B");
    assert.equal(formatFileSize(1536), "1.5 KB");
    assert.equal(formatFileSize(10 * 1024 * 1024), "10 MB");
  });
});

describe("validateSingleFile", () => {
  it("accepts a valid PDF file", async () => {
    const file = makeFile([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37], "sample.pdf", "application/pdf");
    const result = await validateSingleFile(file, { allowedKinds: ["pdf"] });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.kind, "pdf");
      assert.equal(result.value.safeName, "sample.pdf");
    }
  });

  it("rejects empty files and spoofed extensions", async () => {
    const empty = makeFile([], "empty.pdf", "application/pdf");
    const emptyRes = await validateSingleFile(empty, { allowedKinds: ["pdf"] });
    assert.equal(emptyRes.ok, false);

    const spoofed = makeFile([0x4d, 0x5a, 0x90, 0x00, 0x03], "fake.pdf", "application/pdf");
    const spoofedRes = await validateSingleFile(spoofed, { allowedKinds: ["pdf"] });
    assert.equal(spoofedRes.ok, false);

    const wrongExt = makeFile([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "image.pdf", "application/pdf");
    const wrongExtRes = await validateSingleFile(wrongExt, { allowedKinds: ["pdf", "png"] });
    assert.equal(wrongExtRes.ok, false);
  });

  it("enforces maxFileSizeBytes and maxFiles batch limits", async () => {
    const validPdf = makeFile([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31], "a.pdf", "application/pdf");
    const tooLargeRes = await validateSingleFile(validPdf, {
      allowedKinds: ["pdf"],
      maxFileSizeBytes: 3,
    });
    assert.equal(tooLargeRes.ok, false);

    const batch = await validateFileBatch([validPdf, validPdf], [], {
      allowedKinds: ["pdf"],
      maxFiles: 1,
    });
    assert.equal(batch.accepted.length, 1);
    assert.equal(batch.rejected.length, 1);
  });
});

describe("validateDocumentUploadSignature", () => {
  it("accepts PKZIP OOXML signatures and rejects spoofed executables", async () => {
    const validDocx = makeFile(
      [0x50, 0x4b, 0x03, 0x04, 0x14, 0x00],
      "report.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    const okRes = await validateDocumentUploadSignature(validDocx, "docx");
    assert.equal(okRes.ok, true);

    const fakeDocx = makeFile([0x4d, 0x5a, 0x90, 0x00], "evil.docx", "application/octet-stream");
    const badRes = await validateDocumentUploadSignature(fakeDocx, "docx");
    assert.equal(badRes.ok, false);
  });

  it("accepts plain CSV/HTML text and rejects binary NUL payloads", async () => {
    const validCsv = makeFile(
      Array.from(Buffer.from("name,score\nAlice,10")),
      "data.csv",
      "text/csv"
    );
    assert.equal((await validateDocumentUploadSignature(validCsv, "csv")).ok, true);

    const binaryCsv = makeFile([0x4d, 0x5a, 0x00, 0x01], "bad.csv", "text/csv");
    assert.equal((await validateDocumentUploadSignature(binaryCsv, "csv")).ok, false);
  });
});
