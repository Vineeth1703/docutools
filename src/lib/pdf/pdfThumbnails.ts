export interface RenderedPageThumbnail {
  pageNumber: number;
  objectUrl: string;
  width: number;
  height: number;
  initialRotation: number;
}

export interface ThumbnailRenderOptions {
  targetWidth?: number;
  onPageRendered?: (thumb: RenderedPageThumbnail, totalPages: number) => void;
  signal?: AbortSignal;
}

/**
 * Dynamically loads pdfjs-dist in the browser only (preventing SSR DOMMatrix errors)
 * and renders lightweight JPEG object URLs for each page.
 */
export async function renderPdfThumbnails(
  bytes: ArrayBuffer | Uint8Array,
  options: ThumbnailRenderOptions = {}
): Promise<RenderedPageThumbnail[]> {
  if (typeof window === "undefined") {
    return [];
  }

  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const copy = new Uint8Array(bytes instanceof ArrayBuffer ? bytes : bytes.slice());
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdfDoc = await loadingTask.promise;

  const targetWidth = options.targetWidth ?? 220;
  const results: RenderedPageThumbnail[] = [];

  try {
    const totalPages = pdfDoc.numPages;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (options.signal?.aborted) {
        break;
      }

      const page = await pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.max(0.2, targetWidth / baseViewport.width);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      const context = canvas.getContext("2d");
      if (!context) {
        page.cleanup();
        continue;
      }

      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.82)
      );

      page.cleanup();
      canvas.width = 0;
      canvas.height = 0;

      if (!blob) continue;

      const thumb: RenderedPageThumbnail = {
        pageNumber: pageNum,
        objectUrl: URL.createObjectURL(blob),
        width: Math.ceil(viewport.width),
        height: Math.ceil(viewport.height),
        initialRotation: page.rotate ?? 0,
      };
      results.push(thumb);
      options.onPageRendered?.(thumb, totalPages);
    }
  } finally {
    await pdfDoc.cleanup();
    await loadingTask.destroy();
  }

  return results;
}

export function revokeThumbnails(thumbnails: RenderedPageThumbnail[]): void {
  for (const thumb of thumbnails) {
    if (thumb.objectUrl) {
      URL.revokeObjectURL(thumb.objectUrl);
    }
  }
}
