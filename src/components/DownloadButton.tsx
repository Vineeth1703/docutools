"use client";

import { CheckCircle2, Download, RotateCcw } from "lucide-react";
import { triggerBlobDownload } from "@/lib/files/download";
import { formatFileSize } from "@/lib/validation/fileValidation";
import type { GeneratedDownload } from "@/types/files";

interface DownloadButtonProps {
  download: GeneratedDownload;
  primaryLabel?: string;
  onReset?: () => void;
}

export function DownloadButton({
  download,
  primaryLabel = "Download File",
  onReset,
}: DownloadButtonProps) {
  const hasOriginalSize =
    typeof download.originalSize === "number" && download.originalSize > 0;
  const savedBytes = hasOriginalSize
    ? (download.originalSize as number) - download.size
    : 0;
  const savedPercent =
    hasOriginalSize && savedBytes > 0
      ? Math.round((savedBytes / (download.originalSize as number)) * 100)
      : 0;

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
              {download.fileName}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              Output size: <span className="font-medium">{formatFileSize(download.size)}</span>
              {hasOriginalSize && (
                <>
                  {" "}
                  &bull; Original:{" "}
                  <span className="font-medium">
                    {formatFileSize(download.originalSize as number)}
                  </span>
                  {savedPercent > 0 ? (
                    <span className="ml-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      (-{savedPercent}%)
                    </span>
                  ) : (
                    <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                      (no size reduction)
                    </span>
                  )}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerBlobDownload(download)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {primaryLabel}
          </button>

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Process another
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
