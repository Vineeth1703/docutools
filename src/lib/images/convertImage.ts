export type TargetImageFormat = "jpg" | "png" | "webp";

export interface ConvertedImageResult {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  width: number;
  height: number;
  originalSize: number;
}

const TARGET_MIME: Record<TargetImageFormat, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function replaceImageExtension(name: string, target: TargetImageFormat): string {
  const stripped = name.replace(/\.(jpe?g|png|webp)$/i, "") || "image";
  return `${stripped}.${target}`;
}

export async function convertImageFile(options: {
  file: File;
  safeName: string;
  targetFormat: TargetImageFormat;
  quality?: number;
  backgroundFill?: string;
}): Promise<ConvertedImageResult> {
  const {
    file,
    safeName,
    targetFormat,
    quality = 0.9,
    backgroundFill = "#ffffff",
  } = options;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error(`Could not decode "${safeName}" in this browser.`));
      el.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable in this browser.");
    }

    if (targetFormat === "jpg") {
      ctx.fillStyle = backgroundFill;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);

    const mimeType = TARGET_MIME[targetFormat];
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(
        resolve,
        mimeType,
        targetFormat === "png" ? undefined : quality
      )
    );

    const width = canvas.width;
    const height = canvas.height;
    canvas.width = 0;
    canvas.height = 0;

    if (!blob) {
      throw new Error(
        `Your browser could not encode "${safeName}" to ${targetFormat.toUpperCase()}.`
      );
    }

    return {
      fileName: replaceImageExtension(safeName, targetFormat),
      mimeType,
      bytes: new Uint8Array(await blob.arrayBuffer()),
      width,
      height,
      originalSize: file.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
