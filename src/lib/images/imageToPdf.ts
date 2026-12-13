import { PDFDocument } from "pdf-lib";

export type PdfPageSizePreset = "a4" | "letter" | "fit";
export type PdfOrientationPreset = "auto" | "portrait" | "landscape";
export type ImageFitMode = "margin" | "full";

export interface PdfImageInput {
  name: string;
  format: "jpg" | "png";
  bytes: Uint8Array;
}

export interface ImagesToPdfOptions {
  images: PdfImageInput[];
  pageSize: PdfPageSizePreset;
  orientation: PdfOrientationPreset;
  fitMode: ImageFitMode;
  onProgress?: (percent: number) => void;
}

export interface ImagesToPdfResult {
  bytes: Uint8Array;
  pageCount: number;
}

export class ImageToPdfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageToPdfError";
  }
}

const PAGE_DIMENSIONS: Record<Exclude<PdfPageSizePreset, "fit">, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

function resolvePageDimensions(
  pageSize: PdfPageSizePreset,
  orientation: PdfOrientationPreset,
  imgWidth: number,
  imgHeight: number
): [number, number] {
  if (pageSize === "fit") {
    return [Math.max(1, imgWidth), Math.max(1, imgHeight)];
  }

  const [shortSide, longSide] = PAGE_DIMENSIONS[pageSize];
  const isImageLandscape = imgWidth > imgHeight;

  const useLandscape =
    orientation === "landscape" ||
    (orientation === "auto" && isImageLandscape);

  return useLandscape ? [longSide, shortSide] : [shortSide, longSide];
}

export async function buildPdfFromImages(
  options: ImagesToPdfOptions
): Promise<ImagesToPdfResult> {
  const { images, pageSize, orientation, fitMode, onProgress } = options;

  if (images.length === 0) {
    throw new ImageToPdfError("Please add at least 1 image to create a PDF.");
  }

  const pdfDoc = await PDFDocument.create();

  for (let index = 0; index < images.length; index++) {
    const item = images[index];
    let embedded;
    try {
      embedded =
        item.format === "jpg"
          ? await pdfDoc.embedJpg(item.bytes)
          : await pdfDoc.embedPng(item.bytes);
    } catch {
      throw new ImageToPdfError(
        `"${item.name}" could not be embedded. It may be corrupted or not a valid ${item.format.toUpperCase()} image.`
      );
    }

    const [pageWidth, pageHeight] = resolvePageDimensions(
      pageSize,
      orientation,
      embedded.width,
      embedded.height
    );

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const margin = pageSize === "fit" || fitMode === "full" ? 0 : 28;
    const availWidth = Math.max(1, pageWidth - margin * 2);
    const availHeight = Math.max(1, pageHeight - margin * 2);

    const scale = Math.min(
      availWidth / embedded.width,
      availHeight / embedded.height
    );
    const drawWidth = embedded.width * scale;
    const drawHeight = embedded.height * scale;

    page.drawImage(embedded, {
      x: (pageWidth - drawWidth) / 2,
      y: (pageHeight - drawHeight) / 2,
      width: drawWidth,
      height: drawHeight,
    });

    onProgress?.(Math.round(((index + 1) / images.length) * 90));
  }

  const bytes = await pdfDoc.save();
  onProgress?.(100);

  return {
    bytes,
    pageCount: images.length,
  };
}
