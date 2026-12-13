"use client";

import {
  AlertCircle,
  FileText,
  FolderOpen,
  Info,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import {
  convertDocxToPdf,
  convertPptxToPdf,
  convertSpreadsheetToPdf,
} from "@/lib/documents/documentConversions";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  formatFileSize,
  sanitizeFilename,
  validateDocumentUploadSignature,
} from "@/lib/validation/fileValidation";
import type { GeneratedDownload, ProcessingStage } from "@/types/files";

type OfficeKind = "word" | "excel" | "powerpoint";

interface OfficeToPdfClientProps {
  kind: OfficeKind;
  accept: string;
  formatsLabel: string;
  limitationNote: string;
}

export function OfficeToPdfClient({
  kind,
  accept,
  formatsLabel,
  limitationNote,
}: OfficeToPdfClientProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [summaryText, setSummaryText] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setSummaryText(null);
    setErrorMessage(null);
    setStage("idle");
  }, []);

  useEffect(() => {
    return () => {
      revokeGeneratedDownload(activeDownloadRef.current);
    };
  }, []);

  const handleSelectFile = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;

    clearOutput();

    const acceptedList = accept
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const lower = file.name.toLowerCase();
    if (!acceptedList.some((ext) => lower.endsWith(ext))) {
      setErrorMessage(`Unsupported file extension. Please upload ${formatsLabel}.`);
      setSelectedFile(null);
      return;
    }

    const expectedSigKind =
      kind === "word"
        ? "docx"
        : kind === "powerpoint"
          ? "pptx"
          : lower.endsWith(".csv")
            ? "csv"
            : "xlsx";

    if (!lower.endsWith(".doc") && !lower.endsWith(".xls") && !lower.endsWith(".ppt")) {
      const sigCheck = await validateDocumentUploadSignature(file, expectedSigKind);
      if (!sigCheck.ok) {
        setErrorMessage(sigCheck.reason);
        setSelectedFile(null);
        return;
      }
    }

    setSelectedFile(file);
  };

  const isProcessing = stage === "processing";

  const handleConvert = async () => {
    if (!selectedFile) return;

    clearOutput();
    setStage("processing");

    try {
      const safeName = sanitizeFilename(selectedFile.name);
      const buffer = await selectedFile.arrayBuffer();

      let outBytes: Uint8Array;
      let pageCount = 1;

      if (kind === "word") {
        const res = await convertDocxToPdf({ fileName: safeName, bytes: buffer });
        outBytes = res.bytes;
        pageCount = res.pageCount;
      } else if (kind === "excel") {
        const res = await convertSpreadsheetToPdf({ fileName: safeName, bytes: buffer });
        outBytes = res.bytes;
        pageCount = res.pageCount;
      } else {
        const res = await convertPptxToPdf({ fileName: safeName, bytes: buffer });
        outBytes = res.bytes;
        pageCount = res.pageCount;
      }

      const baseName = safeName.replace(/\.[^.]+$/, "") || "document";
      const generated = createGeneratedDownload({
        bytes: outBytes,
        fileName: `${baseName}.pdf`,
        mimeType: "application/pdf",
        originalSize: selectedFile.size,
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setSummaryText(
        `Generated ${pageCount} PDF ${pageCount === 1 ? "page" : "pages"} locally.`
      );
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to convert document to PDF."
      );
      setStage("error");
    }
  };

  const handleResetAll = () => {
    clearOutput();
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 sm:text-sm dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <span>{limitationNote}</span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isProcessing) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!isProcessing) handleSelectFile(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          isDragging
            ? "border-blue-500 bg-blue-50/80 dark:border-blue-400 dark:bg-blue-950/40"
            : "border-slate-300 bg-slate-50/60 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900/60"
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          disabled={isProcessing}
          onChange={(e) => handleSelectFile(e.target.files)}
          className="sr-only"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
          Drag &amp; drop a file here, or browse
        </p>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
          Supported: <span className="font-medium">{formatsLabel}</span> &bull; Max{" "}
          {formatFileSize(DEFAULT_MAX_FILE_SIZE_BYTES)}
        </p>

        <div className="mt-5">
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <FolderOpen className="h-4 w-4" />
            Browse File
          </label>
        </div>
      </div>

      {selectedFile && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleResetAll}
              aria-label="Remove selected file"
              className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <X className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleConvert}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Converting...
                </>
              ) : (
                "Convert to PDF"
              )}
            </button>
          </div>
        </div>
      )}

      {errorMessage && (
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
            primaryLabel="Download PDF"
            onReset={handleResetAll}
          />
        </div>
      )}
    </div>
  );
}
