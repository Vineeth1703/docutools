import type { PdfImageInput } from "@/lib/images/imageToPdf";
import type { ManagedFile } from "@/types/files";

async function decodeImageToPngBytes(file: File): Promise<Uint8Array> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error(`Could not decode "${file.name}" in this browser.`));
      element.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable in this browser.");
    }
    ctx.drawImage(img, 0, 0);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    canvas.width = 0;
    canvas.height = 0;

    if (!pngBlob) {
      throw new Error(`Failed to convert "${file.name}" for PDF embedding.`);
    }
    return new Uint8Array(await pngBlob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareManagedImagesForPdf(
  files: ManagedFile[]
): Promise<PdfImageInput[]> {
  const prepared: PdfImageInput[] = [];

  for (const item of files) {
    if (item.kind === "jpg" || item.kind === "png") {
      const buffer = await item.file.arrayBuffer();
      prepared.push({
        name: item.safeName,
        format: item.kind,
        bytes: new Uint8Array(buffer),
      });
      continue;
    }

    if (item.kind === "webp") {
      const pngBytes = await decodeImageToPngBytes(item.file);
      prepared.push({
        name: item.safeName,
        format: "png",
        bytes: pngBytes,
      });
    }
  }

  return prepared;
}
