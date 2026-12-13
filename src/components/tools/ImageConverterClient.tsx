"use client";

import JSZip from "jszip";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
  triggerBlobDownload,
} from "@/lib/files/download";
import {
  convertImageFile,
  type TargetImageFormat,
} from "@/lib/images/convertImage";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  DEFAULT_MAX_TOTAL_SIZE_BYTES,
  formatFileSize,
} from "@/lib/validation/fileValidation";
import type {
  GeneratedDownload,
  ProcessingStage,
  SupportedFileKind,
} from "@/types/files";

interface ConvertedCard {
  width: number;
  height: number;
  download: GeneratedDownload;
}

interface ImageConverterClientProps {
  allowedKinds: SupportedFileKind[];
  defaultTargetFormat: TargetImageFormat;
  lockTargetFormat?: boolean;
}

export function ImageConverterClient({
  allowedKinds,
  defaultTargetFormat,
  lockTargetFormat = false,
}: ImageConverterClientProps) {
  const [targetFormat, setTargetFormat] =
    useState<TargetImageFormat>(defaultTargetFormat);
  const [quality, setQuality] = useState<number>(0.9);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<ConvertedCard[]>([]);
  const [zipDownload, setZipDownload] = useState<GeneratedDownload | null>(null);

  const activeOutputsRef = useRef<ConvertedCard[]>([]);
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
    rules: {
      allowedKinds,
      maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
      maxTotalSizeBytes: DEFAULT_MAX_TOTAL_SIZE_BYTES,
      maxFiles: 30,
    },
    onFilesChanged: clearOutputs,
  });

  const isProcessing = stage === "processing";

  const handleConvert = async () => {
    if (fileManager.files.length === 0) return;

    clearOutputs();
    setStage("processing");

    try {
      const convertedCards: ConvertedCard[] = [];
      const zip = fileManager.files.length > 1 ? new JSZip() : null;

      for (const item of fileManager.files) {
        const result = await convertImageFile({
          file: item.file,
          safeName: item.safeName,
          targetFormat,
          quality,
        });

        zip?.file(result.fileName, result.bytes);

        convertedCards.push({
          width: result.width,
          height: result.height,
          download: createGeneratedDownload({
            bytes: result.bytes,
            fileName: result.fileName,
            mimeType: result.mimeType,
            originalSize: result.originalSize,
          }),
        });
      }

      let zipResult: GeneratedDownload | null = null;
      if (zip) {
        const zipBytes = await zip.generateAsync({ type: "uint8array" });
        zipResult = createGeneratedDownload({
          bytes: zipBytes,
          fileName: `converted-${targetFormat}-images.zip`,
          mimeType: "application/zip",
        });
      }

      activeOutputsRef.current = convertedCards;
      activeZipRef.current = zipResult;
      setOutputs(convertedCards);
      setZipDownload(zipResult);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to convert image files."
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
        isValidating={fileManager.isValidating}
        allowedKinds={allowedKinds}
        multiple
        maxFileSizeBytes={DEFAULT_MAX_FILE_SIZE_BYTES}
        maxFiles={30}
        disabled={isProcessing}
        onAddFiles={fileManager.addFiles}
        onRemoveFile={fileManager.removeFile}
        onClearFiles={fileManager.clearFiles}
        onDismissIssues={fileManager.clearIssues}
      />

      {fileManager.files.length > 0 && (
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="target-image-format"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Output Format
              </label>
              <select
                id="target-image-format"
                value={targetFormat}
                disabled={isProcessing || lockTargetFormat}
                onChange={(e) =>
                  setTargetFormat(e.target.value as TargetImageFormat)
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="png">PNG (lossless)</option>
                <option value="jpg">JPG (compact)</option>
                <option value="webp">WebP (modern web)</option>
              </select>
            </div>

            {targetFormat !== "png" && (
              <div>
                <label
                  htmlFor="target-image-quality"
                  className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                >
                  Quality ({Math.round(quality * 100)}%)
                </label>
                <input
                  id="target-image-quality"
                  type="range"
                  min={0.5}
                  max={0.95}
                  step={0.05}
                  value={quality}
                  disabled={isProcessing}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="mt-3 w-full accent-blue-600"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleConvert}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Converting...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Convert to {targetFormat.toUpperCase()}
              </>
            )}
          </button>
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
                Converted {outputs.length} {outputs.length === 1 ? "image" : "images"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {zipDownload && (
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(zipDownload)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <Archive className="h-4 w-4" />
                  Download All (.zip)
                </button>
              )}
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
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
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.download.fileName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.width}×{item.height} &bull; New size:{" "}
                    {formatFileSize(item.download.size)} (Original:{" "}
                    {formatFileSize(item.download.originalSize ?? 0)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(item.download)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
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
