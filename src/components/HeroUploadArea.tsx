"use client";

import {
  ArrowRight,
  FileCheck2,
  FolderOpen,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { formatFileSize } from "@/lib/validation/fileValidation";

interface SelectedPreviewFile {
  id: string;
  file: File;
  kind: "pdf" | "image";
}

const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];

function classifyFile(file: File): "pdf" | "image" | null {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
    return "pdf";
  }
  if (
    lowerName.endsWith(".jpg") ||
    lowerName.endsWith(".jpeg") ||
    lowerName.endsWith(".png") ||
    lowerName.endsWith(".webp") ||
    file.type.startsWith("image/")
  ) {
    return "image";
  }
  return null;
}

export function HeroUploadArea() {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<SelectedPreviewFile[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const valid: SelectedPreviewFile[] = [];
    const rejectedNames: string[] = [];

    Array.from(fileList).forEach((file) => {
      const kind = classifyFile(file);
      if (kind) {
        valid.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          kind,
        });
      } else {
        rejectedNames.push(file.name);
      }
    });

    if (rejectedNames.length > 0) {
      setErrorMessage(
        `Unsupported format for: ${rejectedNames.join(", ")}. Please choose PDF, JPG, PNG, or WebP files.`
      );
    } else {
      setErrorMessage(null);
    }

    if (valid.length > 0) {
      setSelectedFiles((prev) => [...prev, ...valid]);
    }
  };

  const removeFile = (id: string) => {
    setSelectedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const clearAll = () => {
    setSelectedFiles([]);
    setErrorMessage(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const suggestedTools = useMemo(() => {
    const pdfCount = selectedFiles.filter((f) => f.kind === "pdf").length;
    const imageCount = selectedFiles.filter((f) => f.kind === "image").length;

    if (pdfCount >= 2 && imageCount === 0) {
      return [
        { label: "Merge PDF", href: "/merge-pdf" },
        { label: "Compare PDFs", href: "/compare-pdfs" },
      ];
    }
    if (pdfCount >= 1 && imageCount === 0) {
      return [
        { label: "Split PDF", href: "/split-pdf" },
        { label: "Compress PDF", href: "/compress-pdf" },
        { label: "Rotate PDF", href: "/rotate-pdf" },
        { label: "PDF to JPG", href: "/pdf-to-jpg" },
      ];
    }
    if (imageCount >= 1 && pdfCount === 0) {
      return [
        { label: "JPG to PDF", href: "/jpg-to-pdf" },
        { label: "Images to PDF", href: "/images-to-pdf" },
        { label: "WebP Converter", href: "/webp-converter" },
      ];
    }
    return [
      { label: "Merge PDF", href: "/merge-pdf" },
      { label: "Images to PDF", href: "/images-to-pdf" },
    ];
  }, [selectedFiles]);

  return (
    <div className="mx-auto mt-8 w-full max-w-3xl">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        className={`rounded-3xl border-2 border-dashed p-6 text-center transition sm:p-10 ${
          isDragging
            ? "border-blue-500 bg-blue-50/80 dark:border-blue-400 dark:bg-blue-950/40"
            : "border-slate-300 bg-white shadow-sm hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900/90 dark:hover:border-blue-600"
        }`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS.join(",")}
          onChange={(event) => addFiles(event.target.files)}
          className="sr-only"
        />

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
          <UploadCloud className="h-7 w-7" aria-hidden="true" />
        </div>

        <h2 className="mt-4 text-lg font-semibold text-slate-900 sm:text-xl dark:text-white">
          Drop your PDF or image files here
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Supports PDF, JPG, JPEG, PNG, and WebP. Files stay in your browser for local tools.
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600"
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            Browse Files
          </label>
          <Link
            href="/#popular-tools"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Explore Popular Tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-5 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          No account required &bull; No watermarks &bull; Processed locally
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss file warning"
            className="rounded-lg p-1 hover:bg-rose-100 dark:hover:bg-rose-900/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <FileCheck2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              {selectedFiles.length} {selectedFiles.length === 1 ? "file" : "files"} staged
            </div>
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>

          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {selectedFiles.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {item.file.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.kind.toUpperCase()} &bull; {formatFileSize(item.file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Suggested tools:
            </span>
            {suggestedTools.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/70 dark:text-blue-300 dark:hover:bg-blue-900/70"
              >
                {tool.label}
                <ArrowRight className="h-3 w-3" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
