"use client";

import { AlertCircle, Loader2, Tags } from "lucide-react";
import { useEffect, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useSinglePdfAction } from "@/hooks/useSinglePdfAction";
import {
  readPdfMetadata,
  updatePdfMetadata,
  type PdfMetadataFields,
} from "@/lib/pdf/editPdf";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";

const EMPTY_META: PdfMetadataFields = {
  title: "",
  author: "",
  subject: "",
  keywords: "",
  creator: "",
  producer: "",
};

export function EditMetadataClient() {
  const [fields, setFields] = useState<PdfMetadataFields>(EMPTY_META);
  const [inspectError, setInspectError] = useState<string | null>(null);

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
    setFields(EMPTY_META);
    setInspectError(null);
  });

  useEffect(() => {
    if (!activeFile) return;
    let cancelled = false;

    activeFile.file
      .arrayBuffer()
      .then((buf) => readPdfMetadata(activeFile.safeName, buf))
      .then(({ metadata }) => {
        if (!cancelled) {
          setFields(metadata);
          setInspectError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setInspectError(
            error instanceof Error ? error.message : "Could not read PDF metadata."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeFile]);

  const handleSave = () => {
    void runAction("metadata", async (fileName, bytes) => {
      const res = await updatePdfMetadata({ fileName, bytes, metadata: fields });
      return res.bytes;
    });
  };

  const updateField = (key: keyof PdfMetadataFields, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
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

      {inspectError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{inspectError}</span>
        </div>
      )}

      {activeFile && !inspectError && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["title", "Title"],
                ["author", "Author"],
                ["subject", "Subject"],
                ["keywords", "Keywords (comma-separated)"],
                ["creator", "Creator Application"],
                ["producer", "PDF Producer"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label
                  htmlFor={`meta-${key}`}
                  className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                >
                  {label}
                </label>
                <input
                  id={`meta-${key}`}
                  type="text"
                  value={fields[key]}
                  disabled={isProcessing}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-between gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setFields(EMPTY_META)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Clear all metadata fields
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Metadata...
                </>
              ) : (
                <>
                  <Tags className="h-4 w-4" />
                  Save Metadata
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
