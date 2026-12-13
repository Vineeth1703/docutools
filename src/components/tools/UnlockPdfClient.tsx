"use client";

import { AlertCircle, Info, Loader2, Unlock } from "lucide-react";
import { useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useSinglePdfAction } from "@/hooks/useSinglePdfAction";
import { unlockAuthorizedPdf } from "@/lib/pdf/securityPdf";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";

export function UnlockPdfClient() {
  const [password, setPassword] = useState("");
  const [progressPercent, setProgressPercent] = useState(0);

  const {
    fileManager,
    activeFile,
    stage,
    errorMessage,
    download,
    isProcessing,
    runAction,
    resetAll,
  } = useSinglePdfAction(() => {
    setPassword("");
    setProgressPercent(0);
  });

  const handleUnlock = () => {
    void runAction("unlocked", async (fileName, bytes) => {
      const res = await unlockAuthorizedPdf({
        fileName,
        bytes,
        password,
        onProgress: setProgressPercent,
      });
      return res.bytes;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 sm:text-sm dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <span>
          For authorized documents where you already know the password. Browser unlocking opens the PDF with your password via PDF.js and rebuilds an unencrypted PDF copy (pages are rasterized during rebuild).
        </span>
      </div>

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
              htmlFor="unlock-password"
              className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
            >
              Document Password
            </label>
            <input
              id="unlock-password"
              type="password"
              value={password}
              disabled={isProcessing}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter authorized PDF password"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            disabled={isProcessing || !password}
            onClick={handleUnlock}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Unlocking ({progressPercent}%)...
              </>
            ) : (
              <>
                <Unlock className="h-4 w-4" />
                Unlock PDF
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
        <DownloadButton
          download={download}
          primaryLabel="Download Unlocked PDF"
          onReset={resetAll}
        />
      )}
    </div>
  );
}
