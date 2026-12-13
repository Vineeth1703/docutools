"use client";

import JSZip from "jszip";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Scissors,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
  triggerBlobDownload,
} from "@/lib/files/download";
import { inspectPdfPageCount } from "@/lib/pdf/pdfLoad";
import { splitPdfDocument, type SplitMode } from "@/lib/pdf/splitPdf";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  formatFileSize,
} from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const SPLIT_VALIDATION_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

interface SplitResultItem {
  pageLabel: string;
  pageCount: number;
  download: GeneratedDownload;
}

export function SplitPdfClient() {
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);

  const [mode, setMode] = useState<SplitMode>("extract-combined");
  const [rangeExpression, setRangeExpression] = useState("1");
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<SplitResultItem[]>([]);
  const [zipDownload, setZipDownload] = useState<GeneratedDownload | null>(null);

  const activeOutputsRef = useRef<SplitResultItem[]>([]);
  const activeZipRef = useRef<GeneratedDownload | null>(null);

  const clearOutputs = useCallback(() => {
    for (const item of activeOutputsRef.current) {
      revokeGeneratedDownload(item.download);
    }
    activeOutputsRef.current = [];
    if (activeZipRef.current) {
      revokeGeneratedDownload(activeZipRef.current);
      activeZipRef.current = null;
    }
    setOutputs([]);
    setZipDownload(null);
    setErrorMessage(null);
    setProgressPercent(0);
    setStage("idle");
  }, []);

  useEffect(() => {
    return () => {
      for (const item of activeOutputsRef.current) {
        revokeGeneratedDownload(item.download);
      }
      revokeGeneratedDownload(activeZipRef.current);
    };
  }, []);

  const fileManager = useFileManager({
    rules: SPLIT_VALIDATION_RULES,
    onFilesChanged: () => {
      clearOutputs();
      setPageCount(null);
      setInspectError(null);
      setIsInspecting(false);
    },
  });

  const activeFile = fileManager.files[0] ?? null;

  useEffect(() => {
    if (!activeFile) return;
    let cancelled = false;

    Promise.resolve()
      .then(() => {
        if (cancelled) return null;
        setIsInspecting(true);
        setInspectError(null);
        return activeFile.file.arrayBuffer();
      })
      .then((buffer) => {
        if (!buffer || cancelled) return null;
        return inspectPdfPageCount(activeFile.safeName, buffer);
      })
      .then((count) => {
        if (count === null || cancelled) return;
        setPageCount(count);
        setRangeExpression(count > 1 ? `1-${count}` : "1");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setPageCount(null);
        setInspectError(
          error instanceof Error ? error.message : "Could not read PDF page count."
        );
      })
      .finally(() => {
        if (!cancelled) setIsInspecting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeFile]);

  const isProcessing = stage === "processing";

  const handleSplit = async () => {
    if (!activeFile || pageCount === null) return;

    clearOutputs();
    setStage("processing");
    setProgressPercent(5);

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const splitDocs = await splitPdfDocument({
        fileName: activeFile.safeName,
        bytes: buffer,
        mode,
        rangeExpression,
        onProgress: (percent) => setProgressPercent(percent),
      });

      const createdItems: SplitResultItem[] = splitDocs.map((doc) => ({
        pageLabel: doc.pageLabel,
        pageCount: doc.pageCount,
        download: createGeneratedDownload({
          bytes: doc.bytes,
          fileName: doc.fileName,
          mimeType: "application/pdf",
        }),
      }));

      let createdZip: GeneratedDownload | null = null;
      if (splitDocs.length > 1) {
        const zip = new JSZip();
        for (const doc of splitDocs) {
          zip.file(doc.fileName, doc.bytes);
        }
        const zipBytes = await zip.generateAsync({ type: "uint8array" });
        const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
        createdZip = createGeneratedDownload({
          bytes: zipBytes,
          fileName: `${baseName}-split-files.zip`,
          mimeType: "application/zip",
        });
      }

      activeOutputsRef.current = createdItems;
      activeZipRef.current = createdZip;
      setOutputs(createdItems);
      setZipDownload(createdZip);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to split this PDF file."
      );
      setStage("error");
    }
  };

  const handleResetAll = () => {
    clearOutputs();
    fileManager.clearFiles();
  };

  return (
    <div className="space-y-6">
      <FileUploader
        files={fileManager.files}
        issues={fileManager.issues}
        isValidating={fileManager.isValidating || isInspecting}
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

      {activeFile && pageCount !== null && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Document loaded: {pageCount} {pageCount === 1 ? "page" : "pages"}
            </p>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Choose how you want to split or extract pages
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setMode("extract-combined")}
              className={`rounded-xl border p-3.5 text-left transition ${
                mode === "extract-combined"
                  ? "border-blue-500 bg-blue-50/80 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/40"
                  : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Extract to 1 PDF
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Keep selected pages together in a single new PDF.
              </p>
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setMode("split-ranges")}
              className={`rounded-xl border p-3.5 text-left transition ${
                mode === "split-ranges"
                  ? "border-blue-500 bg-blue-50/80 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/40"
                  : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Split by Ranges
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Create a separate PDF for each comma-separated range.
              </p>
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setMode("every-page")}
              className={`rounded-xl border p-3.5 text-left transition ${
                mode === "every-page"
                  ? "border-blue-500 bg-blue-50/80 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/40"
                  : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Split Every Page
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Export all {pageCount} pages as individual PDF files.
              </p>
            </button>
          </div>

          {mode !== "every-page" && (
            <div>
              <label
                htmlFor="split-page-ranges"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Page Ranges (1 to {pageCount})
              </label>
              <input
                id="split-page-ranges"
                type="text"
                value={rangeExpression}
                disabled={isProcessing}
                onChange={(event) => setRangeExpression(event.target.value)}
                placeholder="e.g. 1-3, 5, 7-9"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {mode === "split-ranges"
                  ? 'Each comma-separated item (like "1-2, 3-4") becomes its own PDF file.'
                  : 'Enter individual pages or ranges (like "1-3, 5") to extract into one PDF.'}
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleSplit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Splitting PDF...
                </>
              ) : (
                <>
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                  Split PDF
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {isProcessing && (
        <div
          aria-live="polite"
          className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-blue-800 sm:text-sm dark:text-blue-200">
            <span>Splitting pages locally...</span>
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

      {stage === "success" && outputs.length > 0 && (
        <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
                Created {outputs.length} {outputs.length === 1 ? "PDF file" : "PDF files"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {zipDownload && (
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(zipDownload)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <Archive className="h-4 w-4" aria-hidden="true" />
                  Download All (.zip)
                </button>
              )}
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Process another
              </button>
            </div>
          </div>

          <ul className="divide-y divide-emerald-200/70 rounded-xl border border-emerald-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {outputs.map((item) => (
              <li
                key={item.download.fileName}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.download.fileName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.pageLabel} &bull; {item.pageCount}{" "}
                      {item.pageCount === 1 ? "page" : "pages"} &bull;{" "}
                      {formatFileSize(item.download.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(item.download)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/70"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
