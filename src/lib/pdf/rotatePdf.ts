import { degrees } from "pdf-lib";
import { loadReadablePdf, PdfProcessingError } from "./pdfLoad.ts";

export type RotationDelta = 0 | 90 | 180 | 270;
export type PageRotationMap = Record<number, RotationDelta>;

export interface RotatePdfOptions {
  fileName: string;
  bytes: ArrayBuffer | Uint8Array;
  pageRotations: PageRotationMap;
  onProgress?: (percent: number) => void;
}

export interface RotatePdfResult {
  bytes: Uint8Array;
  totalPages: number;
  rotatedCount: number;
}

export function normalizeRotation(angle: number): RotationDelta {
  const mod = ((angle % 360) + 360) % 360;
  if (mod === 90 || mod === 180 || mod === 270) return mod;
  return 0;
}

export async function rotatePdfDocument(
  options: RotatePdfOptions
): Promise<RotatePdfResult> {
  const { fileName, bytes, pageRotations, onProgress } = options;
  onProgress?.(15);

  const pdfDoc = await loadReadablePdf(fileName, bytes, "rotate");
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;

  let rotatedCount = 0;
  for (let index = 0; index < totalPages; index++) {
    const pageNumber = index + 1;
    const delta = normalizeRotation(pageRotations[pageNumber] ?? 0);
    if (delta !== 0) {
      const page = pages[index];
      const currentAngle = page.getRotation().angle;
      const nextAngle = normalizeRotation(currentAngle + delta);
      page.setRotation(degrees(nextAngle));
      rotatedCount += 1;
    }
  }

  if (rotatedCount === 0) {
    throw new PdfProcessingError(
      "No pages have a rotation applied yet. Rotate at least one page before saving."
    );
  }

  onProgress?.(80);
  const savedBytes = await pdfDoc.save();
  onProgress?.(100);

  return {
    bytes: savedBytes,
    totalPages,
    rotatedCount,
  };
}
