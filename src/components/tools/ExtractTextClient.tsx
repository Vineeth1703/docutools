"use client";

import { AlertCircle, Check, Copy, FileText, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import { extractPdfTextPages } from "@/lib/pdf/extractAndCompare";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const EXTRACT_TEXT_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

export function ExtractTextClient() {
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progressPercent, setProgressPercent] = useState(0);
  const [extractedText, setExtractedText] = useState("");
  const [pageCount, setPageCount] = useState(0);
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
    setExtractedText("");
    setPageCount(0);
    setCopied(false);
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
    rules: EXTRACT_TEXT_RULES,
    onFilesChanged: clearOutput,
  });

  const activeFile = fileManager.files[0] ?? null;
  const isProcessing = stage === "processing";

  const handleExtract = async () => {
    if (!activeFile) return;

    clearOutput();
    setStage("processing");

    try {
      const buffer = await activeFile.file.arrayBuffer();
      const pages = await extractPdfTextPages({
        fileName: activeFile.safeName,
        bytes: buffer,
        onProgress: setProgressPercent,
      });

      const combined = pages
        .map((p) => `--- Page ${p.pageNumber} ---\n${p.text || "[No selectable text on this page]"}`)
        .join("\n\n");

      const bytes = new TextEncoder().encode(combined);
      const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
      const generated = createGeneratedDownload({
        bytes,
        fileName: `${baseName}.txt`,
        mimeType: "text/plain;charset=utf-8",
        originalSize: activeFile.size,
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setExtractedText(combined);
      setPageCount(pages.length);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to extract text from PDF."
      );
      setStage("error");
    }
  };

  const handleCopy = async () => {
    if (!extractedText) return;
    await navigator.clipboard.writeText(extractedText);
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
        <div className="flex justify-end">
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleExtract}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting Text ({progressPercent}%)...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" />
                Extract Text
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

      {stage === "success" && download && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Extracted Preview ({pageCount} {pageCount === 1 ? "page" : "pages"})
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
              value={extractedText}
              rows={10}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />
          </div>

          <DownloadButton
            download={download}
            primaryLabel="Download .txt"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
