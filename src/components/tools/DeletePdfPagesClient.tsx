"use client";

import { AlertCircle, CheckSquare, Loader2, Square, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import { usePdfThumbnails } from "@/hooks/usePdfThumbnails";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import { deletePdfPages } from "@/lib/pdf/pageManagement";
import type { RenderedPageThumbnail } from "@/lib/pdf/pdfThumbnails";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const DELETE_VALIDATION_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

export function DeletePdfPagesClient() {
  const [pagesToDelete, setPagesToDelete] = useState<Set<number>>(new Set());
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);
  const [summaryText, setSummaryText] = useState<string | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);
  const resetPreviewsRef = useRef<() => void>(() => {});

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setSummaryText(null);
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
    rules: DELETE_VALIDATION_RULES,
    onFilesChanged: () => {
      clearOutput();
      resetPreviewsRef.current();
      setPagesToDelete(new Set());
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

  const allPageNumbers = useMemo(() => {
    if (!pageCount) return [];
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }, [pageCount]);

  const thumbByPage = useMemo(() => {
    const map = new Map<number, RenderedPageThumbnail>();
    for (const thumb of thumbnails) {
      map.set(thumb.pageNumber, thumb);
    }
    return map;
  }, [thumbnails]);

  const toggleDeletePage = (pageNum: number) => {
    clearOutput();
    setPagesToDelete((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) {
        next.delete(pageNum);
      } else {
        next.add(pageNum);
      }
      return next;
    });
  };

  const isProcessing = stage === "processing";
  const remainingCount = pageCount !== null ? pageCount - pagesToDelete.size : 0;
  const canDelete =
    pageCount !== null &&
    pagesToDelete.size > 0 &&
    remainingCount >= 1 &&
    !isProcessing;

  const handleDeletePages = async () => {
    if (!activeFile || pageCount === null) return;
    clearOutput();
    setStage("processing");
    setProgressPercent(10);

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const result = await deletePdfPages({
        fileName: activeFile.safeName,
        bytes: buffer,
        pagesToDelete: Array.from(pagesToDelete),
        onProgress: setProgressPercent,
      });

      const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
      const generated = createGeneratedDownload({
        bytes: result.bytes,
        fileName: `${baseName}-cleaned.pdf`,
        mimeType: "application/pdf",
        originalSize: activeFile.size,
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setSummaryText(
        `Removed ${pagesToDelete.size} ${
          pagesToDelete.size === 1 ? "page" : "pages"
        }. Remaining: ${result.resultingPageCount} ${
          result.resultingPageCount === 1 ? "page" : "pages"
        }.`
      );
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete selected pages."
      );
      setStage("error");
    }
  };

  const handleResetAll = () => {
    clearOutput();
    resetPreviewState();
    setPagesToDelete(new Set());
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
                Click pages to mark them for removal
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {pagesToDelete.size} marked for deletion &bull; {remainingCount} will remain
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={pagesToDelete.size === 0 || isProcessing}
                onClick={() => {
                  setPagesToDelete(new Set());
                  clearOutput();
                }}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Clear selection
              </button>

              <button
                type="button"
                disabled={!canDelete}
                onClick={handleDeletePages}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Removing pages...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Remove {pagesToDelete.size || ""} Selected
                  </>
                )}
              </button>
            </div>
          </div>

          {remainingCount === 0 && pageCount > 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              You must keep at least 1 page in the document. Uncheck at least one page before saving.
            </p>
          )}

          {isRenderingPreviews && thumbnails.length === 0 && (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              Rendering page thumbnails...
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {allPageNumbers.map((pageNum) => {
              const thumb = thumbByPage.get(pageNum);
              const isMarked = pagesToDelete.has(pageNum);

              return (
                <button
                  key={pageNum}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => toggleDeletePage(pageNum)}
                  className={`flex flex-col rounded-2xl border p-3 text-left transition ${
                    isMarked
                      ? "border-rose-500 bg-rose-50/70 ring-1 ring-rose-500 dark:border-rose-500 dark:bg-rose-950/30"
                      : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <div className="mb-2 flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {isMarked ? (
                        <CheckSquare className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                      Page {pageNum}
                    </span>

                    {isMarked && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        Delete
                      </span>
                    )}
                  </div>

                  <div className="flex h-44 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-100 p-2 dark:bg-slate-950">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb.objectUrl}
                        alt={`Page ${pageNum} thumbnail`}
                        className={`max-h-full max-w-full rounded object-contain shadow-xs transition ${
                          isMarked ? "opacity-40 grayscale" : ""
                        }`}
                      />
                    ) : (
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Page {pageNum}
                      </span>
                    )}
                  </div>
                </button>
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
            <span>Removing selected pages...</span>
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
          {summaryText && (
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              {summaryText}
            </p>
          )}
          <DownloadButton
            download={download}
            primaryLabel="Download Cleaned PDF"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
