"use client";

import { AlertCircle, Check, Copy, Loader2, ScanText } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import { runOcrOnPdf } from "@/lib/pdf/extractAndCompare";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const OCR_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

export function OcrPdfClient() {
  const [language, setLanguage] = useState("eng");
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressStatus, setProgressStatus] = useState("");
  const [ocrText, setOcrText] = useState("");
  const [avgConfidence, setAvgConfidence] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setOcrText("");
    setAvgConfidence(null);
    setCopied(false);
    setErrorMessage(null);
    setProgressPercent(0);
    setProgressStatus("");
    setStage("idle");
  }, []);

  useEffect(() => {
    return () => {
      revokeGeneratedDownload(activeDownloadRef.current);
    };
  }, []);

  const fileManager = useFileManager({
    rules: OCR_RULES,
    onFilesChanged: clearOutput,
  });

  const activeFile = fileManager.files[0] ?? null;
  const isProcessing = stage === "processing";

  const handleRunOcr = async () => {
    if (!activeFile) return;

    clearOutput();
    setStage("processing");

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const pages = await runOcrOnPdf({
        fileName: activeFile.safeName,
        bytes: buffer,
        language,
        onProgress: (percent, statusText) => {
          setProgressPercent(percent);
          setProgressStatus(statusText);
        },
      });

      const combined = pages
        .map(
          (p) =>
            `--- Page ${p.pageNumber} (Confidence: ${p.confidence}%) ---\n${
              p.text || "[No text recognized]"
            }`
        )
        .join("\n\n");

      const avg =
        pages.length > 0
          ? Math.round(
              pages.reduce((sum, p) => sum + p.confidence, 0) / pages.length
            )
          : 0;

      const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
      const generated = createGeneratedDownload({
        bytes: new TextEncoder().encode(combined),
        fileName: `${baseName}-ocr.txt`,
        mimeType: "text/plain;charset=utf-8",
        originalSize: activeFile.size,
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setOcrText(combined);
      setAvgConfidence(avg);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to run OCR on this PDF."
      );
      setStage("error");
    }
  };

  const handleCopy = async () => {
    if (!ocrText) return;
    await navigator.clipboard.writeText(ocrText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex-1">
            <label
              htmlFor="ocr-lang"
              className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
            >
              Document Language (Tesseract.js)
            </label>
            <select
              id="ocr-lang"
              value={language}
              disabled={isProcessing}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="eng">English (eng)</option>
              <option value="spa">Spanish (spa)</option>
              <option value="fra">French (fra)</option>
              <option value="deu">German (deu)</option>
              <option value="hin">Hindi (hin)</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              First run downloads the selected Tesseract language traineddata model into browser cache.
            </p>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleRunOcr}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running OCR...
              </>
            ) : (
              <>
                <ScanText className="h-4 w-4" />
                Run Browser OCR
              </>
            )}
          </button>
        </div>
      )}

      {isProcessing && (
        <div
          aria-live="polite"
          className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-blue-800 sm:text-sm dark:text-blue-200">
            <span>{progressStatus || "Processing OCR..."}</span>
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
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Recognized Text (Avg. confidence: {avgConfidence ?? 0}%)
              </p>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy text"}
              </button>
            </div>
            <textarea
              readOnly
              value={ocrText}
              rows={10}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />
          </div>

          <DownloadButton
            download={download}
            primaryLabel="Download OCR Text (.txt)"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
