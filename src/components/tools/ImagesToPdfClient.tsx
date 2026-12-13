"use client";

import { AlertCircle, Images, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import {
  buildPdfFromImages,
  type ImageFitMode,
  type PdfOrientationPreset,
  type PdfPageSizePreset,
} from "@/lib/images/imageToPdf";
import { prepareManagedImagesForPdf } from "@/lib/images/preparePdfImages";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  DEFAULT_MAX_TOTAL_SIZE_BYTES,
  sanitizeFilename,
} from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
  SupportedFileKind,
} from "@/types/files";

const IMAGE_TO_PDF_RULES: FileValidationRules = {
  allowedKinds: ["jpg", "png", "webp"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxTotalSizeBytes: DEFAULT_MAX_TOTAL_SIZE_BYTES,
  maxFiles: 50,
};

interface ImagesToPdfClientProps {
  defaultOutputName?: string;
  allowedKinds?: SupportedFileKind[];
}

export function ImagesToPdfClient({
  defaultOutputName = "images-to-pdf.pdf",
  allowedKinds = ["jpg", "png", "webp"],
}: ImagesToPdfClientProps) {
  const [pageSize, setPageSize] = useState<PdfPageSizePreset>("a4");
  const [orientation, setOrientation] = useState<PdfOrientationPreset>("auto");
  const [fitMode, setFitMode] = useState<ImageFitMode>("margin");
  const [outputName, setOutputName] = useState(defaultOutputName);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setPageCount(0);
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
    rules: { ...IMAGE_TO_PDF_RULES, allowedKinds },
    onFilesChanged: clearOutput,
  });

  const isProcessing = stage === "processing";

  const handleConvert = async () => {
    if (fileManager.files.length === 0) return;

    clearOutput();
    setStage("processing");
    setProgressPercent(5);

    try {
      const prepared = await prepareManagedImagesForPdf(fileManager.files);
      setProgressPercent(25);

      const result = await buildPdfFromImages({
        images: prepared,
        pageSize,
        orientation,
        fitMode,
        onProgress: (p) => setProgressPercent(25 + Math.round(p * 0.75)),
      });

      const cleanName = sanitizeFilename(outputName, defaultOutputName);
      const finalName = cleanName.toLowerCase().endsWith(".pdf")
        ? cleanName
        : `${cleanName}.pdf`;

      const generated = createGeneratedDownload({
        bytes: result.bytes,
        fileName: finalName,
        mimeType: "application/pdf",
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setPageCount(result.pageCount);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to create PDF from images."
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
        allowedKinds={allowedKinds}
        multiple
        allowReorder
        maxFileSizeBytes={DEFAULT_MAX_FILE_SIZE_BYTES}
        maxFiles={50}
        disabled={isProcessing}
        onAddFiles={fileManager.addFiles}
        onRemoveFile={fileManager.removeFile}
        onReorderFiles={fileManager.reorderFiles}
        onMoveFile={fileManager.moveFile}
        onClearFiles={fileManager.clearFiles}
        onDismissIssues={fileManager.clearIssues}
      />

      {fileManager.files.length > 0 && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="pdf-page-size"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Page Size
              </label>
              <select
                id="pdf-page-size"
                value={pageSize}
                disabled={isProcessing}
                onChange={(e) => setPageSize(e.target.value as PdfPageSizePreset)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="fit">Fit to Image Size</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pdf-orientation"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Orientation
              </label>
              <select
                id="pdf-orientation"
                value={orientation}
                disabled={isProcessing || pageSize === "fit"}
                onChange={(e) =>
                  setOrientation(e.target.value as PdfOrientationPreset)
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="auto">Auto (match each image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="image-fit-mode"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Image Fit
              </label>
              <select
                id="image-fit-mode"
                value={fitMode}
                disabled={isProcessing || pageSize === "fit"}
                onChange={(e) => setFitMode(e.target.value as ImageFitMode)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="margin">Standard Margin</option>
                <option value="full">Edge-to-Edge (No Margin)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="images-pdf-name"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Output Filename
              </label>
              <input
                id="images-pdf-name"
                type="text"
                value={outputName}
                disabled={isProcessing}
                onChange={(e) => setOutputName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleConvert}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating PDF...
                </>
              ) : (
                <>
                  <Images className="h-4 w-4" />
                  Convert {fileManager.files.length}{" "}
                  {fileManager.files.length === 1 ? "Image" : "Images"} to PDF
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
            <span>Building PDF document...</span>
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
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            Generated a {pageCount}-page PDF locally from your images.
          </p>
          <DownloadButton
            download={download}
            primaryLabel="Download PDF"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
