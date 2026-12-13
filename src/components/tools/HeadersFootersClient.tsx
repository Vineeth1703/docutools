"use client";

import { AlertCircle, Loader2, PanelTop } from "lucide-react";
import { useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useSinglePdfAction } from "@/hooks/useSinglePdfAction";
import { addHeadersFootersToPdf } from "@/lib/pdf/editPdf";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";

export function HeadersFootersClient() {
  const [headerLeft, setHeaderLeft] = useState("");
  const [headerCenter, setHeaderCenter] = useState("");
  const [headerRight, setHeaderRight] = useState("");
  const [footerLeft, setFooterLeft] = useState("");
  const [footerCenter, setFooterCenter] = useState("");
  const [footerRight, setFooterRight] = useState("");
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
    void runAction("headers-footers", async (fileName, bytes) => {
      const res = await addHeadersFootersToPdf({
        fileName,
        bytes,
        headerLeft,
        headerCenter,
        headerRight,
        footerLeft,
        footerCenter,
        footerRight,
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
          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">
              Header Text
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Left header"
                value={headerLeft}
                disabled={isProcessing}
                onChange={(e) => setHeaderLeft(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="Center header"
                value={headerCenter}
                disabled={isProcessing}
                onChange={(e) => setHeaderCenter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="Right header"
                value={headerRight}
                disabled={isProcessing}
                onChange={(e) => setHeaderRight(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">
              Footer Text
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Left footer"
                value={footerLeft}
                disabled={isProcessing}
                onChange={(e) => setFooterLeft(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="Center footer"
                value={footerCenter}
                disabled={isProcessing}
                onChange={(e) => setFooterCenter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder="Right footer"
                value={footerRight}
                disabled={isProcessing}
                onChange={(e) => setFooterRight(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
              Skip header &amp; footer on page 1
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
                  Applying...
                </>
              ) : (
                <>
                  <PanelTop className="h-4 w-4" />
                  Apply Headers &amp; Footers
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
          primaryLabel="Download Updated PDF"
          onReset={resetAll}
        />
      )}
    </div>
  );
}
