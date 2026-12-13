"use client";

import {
  AlertCircle,
  CheckSquare,
  Loader2,
  RotateCcw,
  RotateCw,
  Square,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import { usePdfThumbnails } from "@/hooks/usePdfThumbnails";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import type { RenderedPageThumbnail } from "@/lib/pdf/pdfThumbnails";
import {
  normalizeRotation,
  rotatePdfDocument,
  type PageRotationMap,
  type RotationDelta,
} from "@/lib/pdf/rotatePdf";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const ROTATE_VALIDATION_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

export function RotatePdfClient() {
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [pageRotations, setPageRotations] = useState<PageRotationMap>({});
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);
  const [rotatedSummary, setRotatedSummary] = useState<string | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);
  const resetPreviewsRef = useRef<() => void>(() => {});

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setRotatedSummary(null);
    setErrorMessage(null);
    setProgressPercent(0);
    setStage("idle");
  }, []);

  useEffect(() => {
    return () => {
      revokeGeneratedDownload(activeDownloadRef.current);
    };
  }, []);

  const fileManager = useFileManager({
    rules: ROTATE_VALIDATION_RULES,
    onFilesChanged: () => {
      clearOutput();
      resetPreviewsRef.current();
      setPageRotations({});
      setSelectedPages(new Set());
    },
  });

  const activeFile = fileManager.files[0] ?? null;
  const {
    pageCount,
    thumbnails,
    isRenderingPreviews,
    previewWarning,
    inspectError,
    resetPreviewState,
  } = usePdfThumbnails(activeFile, 200);

  useEffect(() => {
    resetPreviewsRef.current = resetPreviewState;
  }, [resetPreviewState]);

  const applyDeltaToPages = (targetPageNumbers: number[], delta: RotationDelta) => {
    if (targetPageNumbers.length === 0) return;
    clearOutput();
    setPageRotations((prev) => {
      const next = { ...prev };
      for (const pageNum of targetPageNumbers) {
        const updated = normalizeRotation((next[pageNum] ?? 0) + delta);
        if (updated === 0) {
          delete next[pageNum];
        } else {
          next[pageNum] = updated;
        }
      }
      return next;
    });
  };

  const allPageNumbers = useMemo(() => {
    if (!pageCount) return [];
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }, [pageCount]);

  const selectedArray = useMemo(
    () => Array.from(selectedPages).sort((a, b) => a - b),
    [selectedPages]
  );

  const rotatedPageCount = Object.keys(pageRotations).length;
  const isProcessing = stage === "processing";

  const togglePageSelection = (pageNumber: number) => {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNumber)) {
        next.delete(pageNumber);
      } else {
        next.add(pageNumber);
      }
      return next;
    });
  };

  const handleSaveRotated = async () => {
    if (!activeFile || pageCount === null) return;
    clearOutput();
    setStage("processing");
    setProgressPercent(10);

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const result = await rotatePdfDocument({
        fileName: activeFile.safeName,
        bytes: buffer,
        pageRotations,
        onProgress: setProgressPercent,
      });

      const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
      const generated = createGeneratedDownload({
        bytes: result.bytes,
        fileName: `${baseName}-rotated.pdf`,
        mimeType: "application/pdf",
        originalSize: activeFile.size,
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setRotatedSummary(
        `Rotated ${result.rotatedCount} of ${result.totalPages} ${
          result.totalPages === 1 ? "page" : "pages"
        }.`
      );
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to rotate PDF pages."
      );
      setStage("error");
    }
  };

  const handleResetAll = () => {
    clearOutput();
    resetPreviewState();
    setPageRotations({});
    setSelectedPages(new Set());
    fileManager.clearFiles();
  };

  const thumbByPage = useMemo(() => {
    const map = new Map<number, RenderedPageThumbnail>();
    for (const thumb of thumbnails) {
      map.set(thumb.pageNumber, thumb);
    }
    return map;
  }, [thumbnails]);

  return (
    <div className="space-y-6">
      <FileUploader
        files={fileManager.files}
        issues={fileManager.issues}
        isValidating={fileManager.isValidating}
        allowedKinds={["pdf"]}
        multiple={false}
        maxFileSizeBytes={DEFAULT_MAX_FILE_SIZE_BYTES}
        maxFiles={1}
        disabled={isProcessing}
        onAddFiles={fileManager.addFiles}
        onRemoveFile={fileManager.removeFile}
        onClearFiles={fileManager.clearFiles}
        onDismissIssues={fileManager.clearIssues}
      />

      {inspectError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{inspectError}</span>
        </div>
      )}

      {previewWarning && (
        <p className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-800 sm:text-sm dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          {previewWarning}
        </p>
      )}

      {activeFile && pageCount !== null && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {pageCount} {pageCount === 1 ? "page" : "pages"} &bull;{" "}
                {selectedArray.length > 0
                  ? `${selectedArray.length} selected`
                  : "All pages ready"}
                {rotatedPageCount > 0 && ` • ${rotatedPageCount} modified`}
              </p>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedPages(new Set(allPageNumbers))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPages(new Set())}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Clear selection
                </button>
                <button
                  type="button"
                  disabled={rotatedPageCount === 0 || isProcessing}
                  onClick={() => {
                    setPageRotations({});
                    clearOutput();
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Reset rotations
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    applyDeltaToPages(
                      selectedArray.length > 0 ? selectedArray : allPageNumbers,
                      270
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4" />
                  {selectedArray.length > 0 ? "Selected Left 90°" : "All Left 90°"}
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    applyDeltaToPages(
                      selectedArray.length > 0 ? selectedArray : allPageNumbers,
                      90
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCw className="h-4 w-4" />
                  {selectedArray.length > 0 ? "Selected Right 90°" : "All Right 90°"}
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() =>
                    applyDeltaToPages(
                      selectedArray.length > 0 ? selectedArray : allPageNumbers,
                      180
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {selectedArray.length > 0 ? "Selected 180°" : "All 180°"}
                </button>
              </div>

              <button
                type="button"
                disabled={rotatedPageCount === 0 || isProcessing}
                onClick={handleSaveRotated}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving PDF...
                  </>
                ) : (
                  <>
                    <RotateCw className="h-4 w-4" />
                    Apply &amp; Save PDF
                  </>
                )}
              </button>
            </div>
          </div>

          {isRenderingPreviews && thumbnails.length === 0 && (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              Rendering page previews...
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {allPageNumbers.map((pageNum) => {
              const thumb = thumbByPage.get(pageNum);
              const delta = pageRotations[pageNum] ?? 0;
              const isSelected = selectedPages.has(pageNum);

              return (
                <div
                  key={pageNum}
                  className={`flex flex-col justify-between rounded-2xl border p-3 transition ${
                    isSelected
                      ? "border-blue-500 bg-blue-50/40 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/30"
                      : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => togglePageSelection(pageNum)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                      Page {pageNum}
                    </button>

                    {delta !== 0 && (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        +{delta}°
                      </span>
                    )}
                  </div>

                  <div className="flex h-44 items-center justify-center overflow-hidden rounded-xl bg-slate-100 p-2 dark:bg-slate-950">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb.objectUrl}
                        alt={`Page ${pageNum} preview`}
                        style={{ transform: `rotate(${delta}deg)` }}
                        className="max-h-full max-w-full rounded object-contain shadow-xs transition-transform duration-200"
                      />
                    ) : (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Page {pageNum}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => applyDeltaToPages([pageNum], 270)}
                      aria-label={`Rotate page ${pageNum} left 90 degrees`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      -90°
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => applyDeltaToPages([pageNum], 90)}
                      aria-label={`Rotate page ${pageNum} right 90 degrees`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      +90°
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isProcessing && (
        <div
          aria-live="polite"
          className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-blue-800 sm:text-sm dark:text-blue-200">
            <span>Applying rotations...</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200/80 dark:bg-blue-900/60">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {stage === "error" && errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {stage === "success" && download && (
        <div className="space-y-3">
          {rotatedSummary && (
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              {rotatedSummary}
            </p>
          )}
          <DownloadButton
            download={download}
            primaryLabel="Download Rotated PDF"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
