"use client";

import { AlertCircle, Hash, Loader2 } from "lucide-react";
import { useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useSinglePdfAction } from "@/hooks/useSinglePdfAction";
import {
  addPageNumbersToPdf,
  type PageNumberFormat,
  type PageNumberPosition,
} from "@/lib/pdf/editPdf";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";

export function AddPageNumbersClient() {
  const [position, setPosition] = useState<PageNumberPosition>("bottom-center");
  const [format, setFormat] = useState<PageNumberFormat>("n-of-total");
  const [startNumber, setStartNumber] = useState(1);
  const [skipFirstPage, setSkipFirstPage] = useState(false);

  const {
    fileManager,
    activeFile,
    stage,
    errorMessage,
    download,
    isProcessing,
    runAction,
    resetAll,
  } = useSinglePdfAction();

  const handleApply = () => {
    void runAction("numbered", async (fileName, bytes) => {
      const res = await addPageNumbersToPdf({
        fileName,
        bytes,
        position,
        format,
        startNumber,
        skipFirstPage,
      });
      return res.bytes;
    });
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
                htmlFor="pn-position"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Position
              </label>
              <select
                id="pn-position"
                value={position}
                disabled={isProcessing}
                onChange={(e) => setPosition(e.target.value as PageNumberPosition)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-center">Top Center</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pn-format"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Number Format
              </label>
              <select
                id="pn-format"
                value={format}
                disabled={isProcessing}
                onChange={(e) => setFormat(e.target.value as PageNumberFormat)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="n-of-total">1 / 10</option>
                <option value="page-n">Page 1</option>
                <option value="number-only">1</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pn-start"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Starting Number
              </label>
              <input
                id="pn-start"
                type="number"
                min={1}
                value={startNumber}
                disabled={isProcessing}
                onChange={(e) =>
                  setStartNumber(Math.max(1, Number.parseInt(e.target.value || "1", 10)))
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={skipFirstPage}
                disabled={isProcessing}
                onChange={(e) => setSkipFirstPage(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Skip numbering on page 1 (cover page)
            </label>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleApply}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Numbering Pages...
                </>
              ) : (
                <>
                  <Hash className="h-4 w-4" />
                  Add Page Numbers
                </>
              )}
            </button>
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
        <DownloadButton
          download={download}
          primaryLabel="Download Numbered PDF"
          onReset={resetAll}
        />
      )}
    </div>
  );
}
