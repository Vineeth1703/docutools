"use client";

import { AlertCircle, GitCompare, Loader2 } from "lucide-react";
import { useState } from "react";
import { FileUploader } from "@/components/FileUploader";
import { useFileManager } from "@/hooks/useFileManager";
import {
  comparePdfPagesText,
  extractPdfTextPages,
  type PdfDiffPageSummary,
} from "@/lib/pdf/extractAndCompare";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";
import type { FileValidationRules } from "@/types/files";

const COMPARE_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 2,
};

export function ComparePdfsClient() {
  const [isComparing, setIsComparing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [diffSummary, setDiffSummary] = useState<PdfDiffPageSummary[] | null>(null);

  const fileManager = useFileManager({
    rules: COMPARE_RULES,
    onFilesChanged: () => {
      setDiffSummary(null);
      setErrorMessage(null);
    },
  });

  const handleCompare = async () => {
    if (fileManager.files.length !== 2) return;
    setIsComparing(true);
    setErrorMessage(null);
    setDiffSummary(null);

    try {
      const [fileA, fileB] = fileManager.files;
      const [bytesA, bytesB] = await Promise.all([
        fileA.file.arrayBuffer(),
        fileB.file.arrayBuffer(),
      ]);

      const [pagesA, pagesB] = await Promise.all([
        extractPdfTextPages({ fileName: fileA.safeName, bytes: bytesA }),
        extractPdfTextPages({ fileName: fileB.safeName, bytes: bytesB }),
      ]);

      setDiffSummary(comparePdfPagesText(pagesA, pagesB));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to compare PDF files."
      );
    } finally {
      setIsComparing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploader
        files={fileManager.files}
        issues={fileManager.issues}
        isValidating={fileManager.isValidating}
        allowedKinds={["pdf"]}
        multiple
        maxFileSizeBytes={DEFAULT_MAX_FILE_SIZE_BYTES}
        maxFiles={2}
        disabled={isComparing}
        onAddFiles={fileManager.addFiles}
        onRemoveFile={fileManager.removeFile}
        onClearFiles={fileManager.clearFiles}
        onDismissIssues={fileManager.clearIssues}
      />

      {fileManager.files.length === 1 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Add a second PDF file to compare text differences side by side.
        </p>
      )}

      {fileManager.files.length === 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Comparing <strong>1. {fileManager.files[0].safeName}</strong> vs{" "}
            <strong>2. {fileManager.files[1].safeName}</strong>
          </p>

          <button
            type="button"
            disabled={isComparing}
            onClick={handleCompare}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
          >
            {isComparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Comparing PDFs...
              </>
            ) : (
              <>
                <GitCompare className="h-4 w-4" />
                Compare Text Differences
              </>
            )}
          </button>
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

      {diffSummary && (
        <div className="space-y-4">
          {diffSummary.map((item) => (
            <div
              key={item.pageNumber}
              className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Page {item.pageNumber}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    item.status === "unchanged"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  }`}
                >
                  {item.status === "unchanged"
                    ? "Identical text"
                    : item.status === "added-in-b"
                      ? "Only in 2nd PDF"
                      : item.status === "removed-in-b"
                        ? "Only in 1st PDF"
                        : "Text differences found"}
                </span>
              </div>

              {item.status !== "unchanged" && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-rose-50/70 p-3 text-xs dark:bg-rose-950/30">
                    <p className="mb-1.5 font-semibold text-rose-800 dark:text-rose-300">
                      Only in 1st PDF ({item.onlyInA.length} lines)
                    </p>
                    <ul className="space-y-1 font-mono text-rose-900 dark:text-rose-200">
                      {item.onlyInA.slice(0, 20).map((line, idx) => (
                        <li key={idx}>- {line}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-emerald-50/70 p-3 text-xs dark:bg-emerald-950/30">
                    <p className="mb-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                      Only in 2nd PDF ({item.onlyInB.length} lines)
                    </p>
                    <ul className="space-y-1 font-mono text-emerald-900 dark:text-emerald-200">
                      {item.onlyInB.slice(0, 20).map((line, idx) => (
                        <li key={idx}>+ {line}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
