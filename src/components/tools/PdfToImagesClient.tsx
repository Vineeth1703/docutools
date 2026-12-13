"use client";

import JSZip from "jszip";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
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
  renderPdfToImages,
  type ExportImageFormat,
} from "@/lib/pdf/pdfToImages";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  formatFileSize,
} from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const PDF_TO_IMAGES_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

interface ExportedImageCard {
  pageNumber: number;
  width: number;
  height: number;
  download: GeneratedDownload;
}

interface PdfToImagesClientProps {
  defaultFormat?: ExportImageFormat;
  lockFormat?: boolean;
}

export function PdfToImagesClient({
  defaultFormat = "jpg",
  lockFormat = false,
}: PdfToImagesClientProps) {
  const [format, setFormat] = useState<ExportImageFormat>(defaultFormat);
  const [scale, setScale] = useState<number>(2);
  const [jpgQuality, setJpgQuality] = useState<number>(0.88);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressText, setProgressText] = useState<string>("");
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<ExportedImageCard[]>([]);
  const [zipDownload, setZipDownload] = useState<GeneratedDownload | null>(null);

  const activeOutputsRef = useRef<ExportedImageCard[]>([]);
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
    setProgressText("");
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
    rules: PDF_TO_IMAGES_RULES,
    onFilesChanged: clearOutputs,
  });

  const activeFile = fileManager.files[0] ?? null;
  const isProcessing = stage === "processing";

  const handleExport = async () => {
    if (!activeFile) return;

    clearOutputs();
    setStage("processing");
    setProgressPercent(5);
    setProgressText("Loading PDF document...");

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const images = await renderPdfToImages({
        fileName: activeFile.safeName,
        bytes: buffer,
        format,
        scale,
        jpgQuality,
        onProgress: (percent, done, total) => {
          setProgressPercent(percent);
          setProgressText(`Rendering page ${done} of ${total}...`);
        },
      });

      const cards: ExportedImageCard[] = images.map((img) => ({
        pageNumber: img.pageNumber,
        width: img.width,
        height: img.height,
        download: createGeneratedDownload({
          bytes: img.bytes,
          fileName: img.fileName,
          mimeType: img.mimeType,
        }),
      }));

      let zipResult: GeneratedDownload | null = null;
      if (images.length > 1) {
        const zip = new JSZip();
        for (const img of images) {
          zip.file(img.fileName, img.bytes);
        }
        const zipBytes = await zip.generateAsync({ type: "uint8array" });
        const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
        zipResult = createGeneratedDownload({
          bytes: zipBytes,
          fileName: `${baseName}-${format}-images.zip`,
          mimeType: "application/zip",
        });
      }

      activeOutputsRef.current = cards;
      activeZipRef.current = zipResult;
      setOutputs(cards);
      setZipDownload(zipResult);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to render PDF pages."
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
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="export-img-format"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Image Format
              </label>
              <select
                id="export-img-format"
                value={format}
                disabled={isProcessing || lockFormat}
                onChange={(e) => setFormat(e.target.value as ExportImageFormat)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="jpg">JPG (compact photos)</option>
                <option value="png">PNG (lossless crisp text)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="export-img-scale"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Resolution Scale
              </label>
              <select
                id="export-img-scale"
                value={scale}
                disabled={isProcessing}
                onChange={(e) => setScale(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value={1}>1x (Fast / Standard)</option>
                <option value={2}>2x (High Quality — Recommended)</option>
                <option value={3}>3x (Extra Sharp)</option>
              </select>
            </div>

            {format === "jpg" && (
              <div>
                <label
                  htmlFor="export-jpg-quality"
                  className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                >
                  JPG Quality ({Math.round(jpgQuality * 100)}%)
                </label>
                <input
                  id="export-jpg-quality"
                  type="range"
                  min={0.6}
                  max={0.95}
                  step={0.05}
                  value={jpgQuality}
                  disabled={isProcessing}
                  onChange={(e) => setJpgQuality(Number(e.target.value))}
                  className="mt-3 w-full accent-blue-600"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Rendering Pages...
                </>
              ) : (
                <>
                  <ImageIcon className="h-4 w-4" />
                  Convert PDF to {format.toUpperCase()}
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
            <span>{progressText}</span>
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
                Rendered {outputs.length} {outputs.length === 1 ? "image" : "images"}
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

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {outputs.map((item) => (
              <div
                key={item.pageNumber}
                className="flex flex-col justify-between rounded-xl border border-emerald-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex h-44 items-center justify-center overflow-hidden rounded-lg bg-slate-100 p-2 dark:bg-slate-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.download.objectUrl}
                    alt={`Page ${item.pageNumber} rendered output`}
                    className="max-h-full max-w-full rounded object-contain"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      Page {item.pageNumber}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.width}×{item.height} &bull; {formatFileSize(item.download.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(item.download)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
