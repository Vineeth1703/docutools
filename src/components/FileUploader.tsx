"use client";

import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  FileText,
  FolderOpen,
  GripVertical,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  formatFileSize,
  getAcceptAttribute,
  getAllowedFormatsLabel,
} from "@/lib/validation/fileValidation";
import type { FileValidationIssue, ManagedFile, SupportedFileKind } from "@/types/files";

interface FileUploaderProps {
  files: ManagedFile[];
  issues: FileValidationIssue[];
  isValidating?: boolean;
  allowedKinds: SupportedFileKind[];
  multiple?: boolean;
  allowReorder?: boolean;
  maxFileSizeBytes?: number;
  maxFiles?: number;
  disabled?: boolean;
  onAddFiles: (files: FileList | null) => void;
  onRemoveFile: (id: string) => void;
  onReorderFiles?: (fromIndex: number, toIndex: number) => void;
  onMoveFile?: (id: string, direction: "up" | "down") => void;
  onClearFiles: () => void;
  onDismissIssues: () => void;
}

export function FileUploader({
  files,
  issues,
  isValidating = false,
  allowedKinds,
  multiple = true,
  allowReorder = false,
  maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles = 50,
  disabled = false,
  onAddFiles,
  onRemoveFile,
  onReorderFiles,
  onMoveFile,
  onClearFiles,
  onDismissIssues,
}: FileUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const acceptValue = getAcceptAttribute(allowedKinds);
  const formatsLabel = getAllowedFormatsLabel(allowedKinds);

  const handleFileChange = (fileList: FileList | null) => {
    if (!disabled) {
      onAddFiles(fileList);
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setIsDraggingOver(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDraggingOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDraggingOver(false);
          if (!disabled) {
            onAddFiles(event.dataTransfer.files);
          }
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-70 dark:border-slate-800 dark:bg-slate-900/50"
            : isDraggingOver
              ? "border-blue-500 bg-blue-50/80 dark:border-blue-400 dark:bg-blue-950/40"
              : "border-slate-300 bg-slate-50/60 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-blue-600"
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple={multiple}
          accept={acceptValue}
          disabled={disabled || isValidating}
          onChange={(event) => handleFileChange(event.target.files)}
          className="sr-only"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
          {isValidating ? (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          )}
        </div>

        <p className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
          {isValidating
            ? "Validating file signatures..."
            : multiple
              ? "Drag & drop files here, or browse"
              : "Drag & drop a file here, or browse"}
        </p>

        <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
          Supported: <span className="font-medium">{formatsLabel}</span> &bull; Max{" "}
          {formatFileSize(maxFileSizeBytes)} per file
          {multiple ? ` (up to ${maxFiles} files)` : ""}
        </p>

        <div className="mt-5">
          <label
            htmlFor={inputId}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition ${
              disabled || isValidating
                ? "cursor-not-allowed bg-slate-400"
                : "cursor-pointer bg-blue-600 hover:bg-blue-700"
            }`}
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            {files.length > 0 && multiple ? "Add More Files" : "Browse Files"}
          </label>
        </div>
      </div>

      {issues.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div>
                <p className="font-semibold">
                  {issues.length === 1
                    ? "1 file could not be added:"
                    : `${issues.length} files could not be added:`}
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs sm:text-sm">
                  {issues.map((issue, idx) => (
                    <li key={`${issue.fileName}-${idx}`}>
                      <span className="font-medium">{issue.fileName}:</span> {issue.reason}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissIssues}
              aria-label="Dismiss validation errors"
              className="rounded-lg p-1 hover:bg-rose-100 dark:hover:bg-rose-900/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Selected {files.length === 1 ? "File" : `Files (${files.length})`}
              <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">
                ({formatFileSize(files.reduce((sum, item) => sum + item.size, 0))} total)
              </span>
            </p>
            <button
              type="button"
              disabled={disabled}
              onClick={onClearFiles}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {files.map((item, index) => (
              <li
                key={item.id}
                draggable={allowReorder && !disabled && files.length > 1}
                onDragStart={() => setDraggedIndex(index)}
                onDragOver={(event) => {
                  if (allowReorder && draggedIndex !== null && draggedIndex !== index) {
                    event.preventDefault();
                  }
                }}
                onDrop={() => {
                  if (
                    allowReorder &&
                    onReorderFiles &&
                    draggedIndex !== null &&
                    draggedIndex !== index
                  ) {
                    onReorderFiles(draggedIndex, index);
                  }
                  setDraggedIndex(null);
                }}
                onDragEnd={() => setDraggedIndex(null)}
                className={`flex items-center justify-between gap-3 px-4 py-3 transition ${
                  draggedIndex === index ? "bg-blue-50/70 dark:bg-blue-950/30" : ""
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {allowReorder && files.length > 1 && (
                    <GripVertical
                      className="hidden h-4 w-4 shrink-0 cursor-grab text-slate-400 sm:block"
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {allowReorder && files.length > 1 ? `${index + 1}. ` : ""}
                      {item.safeName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.kind.toUpperCase()} &bull; {formatFileSize(item.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {allowReorder && onMoveFile && files.length > 1 && (
                    <>
                      <button
                        type="button"
                        disabled={disabled || index === 0}
                        onClick={() => onMoveFile(item.id, "up")}
                        aria-label={`Move ${item.safeName} up`}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={disabled || index === files.length - 1}
                        onClick={() => onMoveFile(item.id, "down")}
                        aria-label={`Move ${item.safeName} down`}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRemoveFile(item.id)}
                    aria-label={`Remove ${item.safeName}`}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
