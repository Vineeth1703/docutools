"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  GripVertical,
  Loader2,
  RotateCcw,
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
import { reorderPdfPages } from "@/lib/pdf/pageManagement";
import type { RenderedPageThumbnail } from "@/lib/pdf/pdfThumbnails";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const REORDER_VALIDATION_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

export function ReorderPdfPagesClient() {
  const [customOrder, setCustomOrder] = useState<number[] | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);
  const resetPreviewsRef = useRef<() => void>(() => {});

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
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
    rules: REORDER_VALIDATION_RULES,
    onFilesChanged: () => {
      clearOutput();
      resetPreviewsRef.current();
      setCustomOrder(null);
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

  const defaultOrder = useMemo(() => {
    if (!pageCount) return [];
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }, [pageCount]);

  const pageOrder = customOrder ?? defaultOrder;

  const hasChanges = useMemo(() => {
    if (!customOrder) return false;
    return customOrder.some((pageNum, index) => pageNum !== index + 1);
  }, [customOrder]);

  const thumbByPage = useMemo(() => {
    const map = new Map<number, RenderedPageThumbnail>();
    for (const thumb of thumbnails) {
      map.set(thumb.pageNumber, thumb);
    }
    return map;
  }, [thumbnails]);

  const movePage = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= pageOrder.length ||
      toIndex >= pageOrder.length
    ) {
      return;
    }
    clearOutput();
    const next = [...pageOrder];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setCustomOrder(next);
  };

  const reverseOrder = () => {
    clearOutput();
    setCustomOrder([...pageOrder].reverse());
  };

  const resetOrder = () => {
    clearOutput();
    setCustomOrder(null);
  };

  const isProcessing = stage === "processing";

  const handleSaveOrder = async () => {
    if (!activeFile || pageOrder.length === 0) return;

    clearOutput();
    setStage("processing");
    setProgressPercent(10);

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const result = await reorderPdfPages({
        fileName: activeFile.safeName,
        bytes: buffer,
        newOrder: pageOrder,
        onProgress: setProgressPercent,
      });

      const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
      const generated = createGeneratedDownload({
        bytes: result.bytes,
        fileName: `${baseName}-reordered.pdf`,
        mimeType: "application/pdf",
        originalSize: activeFile.size,
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to reorder PDF pages."
      );
      setStage("error");
    }
  };

  const handleResetAll = () => {
    clearOutput();
    resetPreviewState();
    setCustomOrder(null);
    fileManager.clearFiles();
  };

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
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Drag page cards or use arrow buttons ({pageCount}{" "}
                {pageCount === 1 ? "page" : "pages"})
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {hasChanges
                  ? "Page order modified — ready to save"
                  : "Move pages into a new sequence before saving"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pageCount < 2 || isProcessing}
                onClick={reverseOrder}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                Reverse order
              </button>

              <button
                type="button"
                disabled={!hasChanges || isProcessing}
                onClick={resetOrder}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>

              <button
                type="button"
                disabled={pageCount < 2 || !hasChanges || isProcessing}
                onClick={handleSaveOrder}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving PDF...
                  </>
                ) : (
                  "Save New Order"
                )}
              </button>
            </div>
          </div>

          {pageCount === 1 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              This PDF only has 1 page. Upload a multi-page PDF to reorder its pages.
            </p>
          )}

          {isRenderingPreviews && thumbnails.length === 0 && (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              Rendering page thumbnails...
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {pageOrder.map((originalPageNum, index) => {
              const thumb = thumbByPage.get(originalPageNum);

              return (
                <div
                  key={originalPageNum}
                  draggable={!isProcessing && pageCount > 1}
                  onDragStart={() => setDraggedIndex(index)}
                  onDragOver={(event) => {
                    if (draggedIndex !== null && draggedIndex !== index) {
                      event.preventDefault();
                    }
                  }}
                  onDrop={() => {
                    if (draggedIndex !== null && draggedIndex !== index) {
                      movePage(draggedIndex, index);
                    }
                    setDraggedIndex(null);
                  }}
                  onDragEnd={() => setDraggedIndex(null)}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-3 transition dark:bg-slate-900 ${
                    draggedIndex === index
                      ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/30"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <GripVertical
                        className="hidden h-4 w-4 cursor-grab text-slate-400 sm:block"
                        aria-hidden="true"
                      />
                      Position {index + 1}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Orig. p.{originalPageNum}
                    </span>
                  </div>

                  <div className="flex h-44 items-center justify-center overflow-hidden rounded-xl bg-slate-100 p-2 dark:bg-slate-950">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb.objectUrl}
                        alt={`Original page ${originalPageNum} thumbnail`}
                        className="max-h-full max-w-full rounded object-contain shadow-xs"
                      />
                    ) : (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Page {originalPageNum}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={isProcessing || index === 0}
                      onClick={() => movePage(index, index - 1)}
                      aria-label={`Move original page ${originalPageNum} earlier`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Earlier
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing || index === pageOrder.length - 1}
                      onClick={() => movePage(index, index + 1)}
                      aria-label={`Move original page ${originalPageNum} later`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Later
                      <ArrowRight className="h-3.5 w-3.5" />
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
            <span>Saving reordered PDF...</span>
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
        <DownloadButton
          download={download}
          primaryLabel="Download Reordered PDF"
          onReset={handleResetAll}
        />
      )}
    </div>
  );
}
