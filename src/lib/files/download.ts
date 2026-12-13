import { sanitizeFilename } from "@/lib/validation/fileValidation";
import type { GeneratedDownload } from "@/types/files";

export function createGeneratedDownload(options: {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
  originalSize?: number;
}): GeneratedDownload {
  const safeName = sanitizeFilename(options.fileName, "output.pdf");
  const copy = new Uint8Array(options.bytes.byteLength);
  copy.set(options.bytes);

  const blob = new Blob([copy.buffer], { type: options.mimeType });
  const objectUrl = URL.createObjectURL(blob);

  return {
    fileName: safeName,
    blob,
    size: blob.size,
    objectUrl,
    originalSize: options.originalSize,
  };
}

export function triggerBlobDownload(download: GeneratedDownload): void {
  const anchor = document.createElement("a");
  anchor.href = download.objectUrl;
  anchor.download = download.fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function revokeGeneratedDownload(download: GeneratedDownload | null): void {
  if (download?.objectUrl) {
    URL.revokeObjectURL(download.objectUrl);
  }
}
