"use client";

import { AlertCircle, Combine, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import {
  type MergePdfProgress,
} from "@/lib/pdf/mergePdf";
import { mergePdfWithWorker } from "@/lib/pdf/runMergeWorker";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  DEFAULT_MAX_TOTAL_SIZE_BYTES,
  sanitizeFilename,
} from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const MERGE_VALIDATION_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxTotalSizeBytes: DEFAULT_MAX_TOTAL_SIZE_BYTES,
  maxFiles: 30,
};

function ensurePdfFilename(rawName: string): string {
  const sanitized = sanitizeFilename(rawName, "merged-document.pdf");
  return sanitized.toLowerCase().endsWith(".pdf")
    ? sanitized
    : `${sanitized}.pdf`;
}

export function MergePdfClient() {
  const [outputName, setOutputName] = useState("merged-document.pdf");
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progress, setProgress] = useState<MergePdfProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);
  const [mergeSummary, setMergeSummary] = useState<{
    totalPages: number;
    fileCount: number;
  } | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setMergeSummary(null);
    setProgress(null);
    setErrorMessage(null);
    setStage("idle");
  }, []);

  useEffect(() => {
    return () => {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    };
  }, []);

  const fileManager = useFileManager({
    rules: MERGE_VALIDATION_RULES,
    onFilesChanged: clearOutput,
  });

  const isProcessing = stage === "processing";
  const canMerge = useMemo(
    () => fileManager.files.length >= 2 && !fileManager.isValidating && !isProcessing,
    [fileManager.files.length, fileManager.isValidating, isProcessing]
  );

  const handleMerge = async () => {
    if (fileManager.files.length < 2) {
      setErrorMessage("Please upload at least 2 PDF files before merging.");
      setStage("error");
      return;
    }

    clearOutput();
    setStage("processing");

    try {
      const inputs = await Promise.all(
        fileManager.files.map(async (item) => ({
          name: item.safeName,
          bytes: await item.file.arrayBuffer(),
        }))
      );

      const result = await mergePdfWithWorker(inputs, (nextProgress) => {
        setProgress(nextProgress);
      });

      const generated = createGeneratedDownload({
        bytes: result.bytes,
        fileName: ensurePdfFilename(outputName),
        mimeType: "application/pdf",
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setMergeSummary({
        totalPages: result.totalPages,
        fileCount: result.fileCount,
      });
      setStage("success");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while merging your PDF files.";
      setErrorMessage(message);
      setStage("error");
    }
  };

  const handleResetAll = () => {
    clearOutput();
    fileManager.clearFiles();
  };

  return (
    <div className="space-y-6">
      <FileUploader
        files={fileManager.files}
        issues={fileManager.issues}
        isValidating={fileManager.isValidating}
        allowedKinds={["pdf"]}
        multiple
        allowReorder
        maxFileSizeBytes={DEFAULT_MAX_FILE_SIZE_BYTES}
        maxFiles={30}
        disabled={isProcessing}
        onAddFiles={fileManager.addFiles}
        onRemoveFile={fileManager.removeFile}
        onReorderFiles={fileManager.reorderFiles}
        onMoveFile={fileManager.moveFile}
        onClearFiles={fileManager.clearFiles}
        onDismissIssues={fileManager.clearIssues}
      />

      {fileManager.files.length === 1 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Add at least one more PDF file so you have 2 or more documents to merge.
        </p>
      )}

      {fileManager.files.length >= 2 && (
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex-1">
            <label
              htmlFor="merge-output-filename"
              className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
            >
              Output Filename
            </label>
            <input
              id="merge-output-filename"
              type="text"
              value={outputName}
              disabled={isProcessing}
              onChange={(event) => setOutputName(event.target.value)}
              placeholder="merged-document.pdf"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            disabled={!canMerge}
            onClick={handleMerge}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Merging PDFs...
              </>
            ) : (
              <>
                <Combine className="h-4 w-4" aria-hidden="true" />
                Merge {fileManager.files.length} PDFs
              </>
            )}
          </button>
        </div>
      )}

      {isProcessing && progress && (
        <div
          aria-live="polite"
          className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-blue-800 sm:text-sm dark:text-blue-200">
            <span className="truncate">
              Processing file {progress.currentFileIndex} of {progress.totalFiles}:{" "}
              {progress.currentFileName}
            </span>
            <span>{progress.percent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200/80 dark:bg-blue-900/60">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-200"
              style={{ width: `${progress.percent}%` }}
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
          {mergeSummary && (
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              Combined {mergeSummary.fileCount} PDFs ({mergeSummary.totalPages} total{" "}
              {mergeSummary.totalPages === 1 ? "page" : "pages"}) locally in your browser.
            </p>
          )}
          <DownloadButton
            download={download}
            primaryLabel="Download Merged PDF"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
