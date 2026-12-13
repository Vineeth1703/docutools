"use client";

import { AlertCircle, Info, Loader2, Minimize2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import {
  compressPdfBrowser,
  type CompressionPreset,
} from "@/lib/pdf/compressPdf";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  formatFileSize,
} from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const COMPRESS_VALIDATION_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

const PRESET_OPTIONS: Array<{
  id: CompressionPreset;
  title: string;
  badge: string;
  description: string;
}> = [
  {
    id: "lossless",
    title: "Lossless Optimization",
    badge: "Keeps text selectable",
    description:
      "Cleans unused PDF objects and enables compressed object streams without degrading text or vector graphics.",
  },
  {
    id: "balanced",
    title: "Balanced Image Compression",
    badge: "Best for scans",
    description:
      "Re-encodes pages at medium JPEG quality (78%). Shrinks image-heavy scans well; text becomes rasterized.",
  },
  {
    id: "strong",
    title: "Strong Compression",
    badge: "Smallest scan size",
    description:
      "Lower resolution and stronger JPEG compression (58%). Best when file size matters more than sharp zoom.",
  },
];

export function CompressPdfClient() {
  const [preset, setPreset] = useState<CompressionPreset>("lossless");
  const [stripMetadata, setStripMetadata] = useState(true);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultNote, setResultNote] = useState<string | null>(null);
  const [wasReduced, setWasReduced] = useState<boolean>(true);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setResultNote(null);
    setWasReduced(true);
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
    rules: COMPRESS_VALIDATION_RULES,
    onFilesChanged: clearOutput,
  });

  const activeFile = fileManager.files[0] ?? null;
  const isProcessing = stage === "processing";

  const handleCompress = async () => {
    if (!activeFile) return;

    clearOutput();
    setStage("processing");
    setProgressPercent(5);

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const result = await compressPdfBrowser({
        fileName: activeFile.safeName,
        bytes: buffer,
        preset,
        stripMetadata,
        onProgress: setProgressPercent,
      });

      const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
      const generated = createGeneratedDownload({
        bytes: result.bytes,
        fileName: `${baseName}-compressed.pdf`,
        mimeType: "application/pdf",
        originalSize: result.originalSize,
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setResultNote(result.note);
      setWasReduced(result.wasReduced);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to compress this PDF."
      );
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
        multiple={false}
        maxFileSizeBytes={DEFAULT_MAX_FILE_SIZE_BYTES}
        maxFiles={1}
        disabled={isProcessing}
        onAddFiles={fileManager.addFiles}
        onRemoveFile={fileManager.removeFile}
        onClearFiles={fileManager.clearFiles}
        onDismissIssues={fileManager.clearIssues}
      />

      {activeFile && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Original size: {formatFileSize(activeFile.size)}
            </p>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Choose compression level
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {PRESET_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                disabled={isProcessing}
                onClick={() => setPreset(option.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                  preset === option.id
                    ? "border-blue-500 bg-blue-50/80 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/40"
                    : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
                }`}
              >
                <div>
                  <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {option.badge}
                  </span>
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {option.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {option.description}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={stripMetadata}
                disabled={isProcessing}
                onChange={(event) => setStripMetadata(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Remove optional document metadata (title/author tags)
            </label>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleCompress}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Optimizing PDF...
                </>
              ) : (
                <>
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  Compress PDF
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
            <span>Optimizing PDF locally...</span>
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
          {resultNote && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                wasReduced
                  ? "border-emerald-200 bg-emerald-50/60 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
                  : "border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
              }`}
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{resultNote}</span>
            </div>
          )}
          <DownloadButton
            download={download}
            primaryLabel="Download Output PDF"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
