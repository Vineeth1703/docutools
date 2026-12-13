"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { inspectPdfPageCount } from "@/lib/pdf/pdfLoad";
import {
  renderPdfThumbnails,
  revokeThumbnails,
  type RenderedPageThumbnail,
} from "@/lib/pdf/pdfThumbnails";
import type { ManagedFile } from "@/types/files";

export function usePdfThumbnails(activeFile: ManagedFile | null, targetWidth = 200) {
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [thumbnails, setThumbnails] = useState<RenderedPageThumbnail[]>([]);
  const [isRenderingPreviews, setIsRenderingPreviews] = useState(false);
  const [previewWarning, setPreviewWarning] = useState<string | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);

  const activeThumbnailsRef = useRef<RenderedPageThumbnail[]>([]);

  const resetPreviewState = useCallback(() => {
    if (activeThumbnailsRef.current.length > 0) {
      revokeThumbnails(activeThumbnailsRef.current);
      activeThumbnailsRef.current = [];
    }
    setThumbnails([]);
    setPageCount(null);
    setPreviewWarning(null);
    setInspectError(null);
    setIsRenderingPreviews(false);
  }, []);

  useEffect(() => {
    return () => {
      revokeThumbnails(activeThumbnailsRef.current);
      activeThumbnailsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!activeFile) return;

    const controller = new AbortController();
    let cancelled = false;

    Promise.resolve()
      .then(async () => {
        if (cancelled) return;
        setIsRenderingPreviews(true);
        setPreviewWarning(null);
        setInspectError(null);

        const buffer = await activeFile.file.arrayBuffer();
        const count = await inspectPdfPageCount(activeFile.safeName, buffer);
        if (cancelled) return;
        setPageCount(count);

        try {
          const rendered = await renderPdfThumbnails(buffer, {
            targetWidth,
            signal: controller.signal,
            onPageRendered: (thumb) => {
              if (cancelled) {
                URL.revokeObjectURL(thumb.objectUrl);
                return;
              }
              activeThumbnailsRef.current = [...activeThumbnailsRef.current, thumb];
              setThumbnails((prev) => [...prev, thumb]);
            },
          });
          if (cancelled) {
            revokeThumbnails(rendered);
          }
        } catch {
          if (!cancelled) {
            setPreviewWarning(
              "Page thumbnails could not be rendered in this browser, but page actions still work by page number."
            );
          }
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setPageCount(null);
        setInspectError(
          error instanceof Error ? error.message : "Could not inspect this PDF."
        );
      })
      .finally(() => {
        if (!cancelled) setIsRenderingPreviews(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
      revokeThumbnails(activeThumbnailsRef.current);
      activeThumbnailsRef.current = [];
    };
  }, [activeFile, targetWidth]);

  return {
    pageCount,
    thumbnails,
    isRenderingPreviews,
    previewWarning,
    inspectError,
    resetPreviewState,
  };
}
