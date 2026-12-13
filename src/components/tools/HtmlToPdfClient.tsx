"use client";

import { AlertCircle, Code, FolderOpen, Loader2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { convertHtmlToPdf } from "@/lib/documents/documentConversions";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import { validateDocumentUploadSignature } from "@/lib/validation/fileValidation";
import type { GeneratedDownload, ProcessingStage } from "@/types/files";

const SAMPLE_HTML = `<!DOCTYPE html>
<html>
  <head><title>Sample Report</title></head>
  <body>
    <h1>Project Summary</h1>
    <p>DocuTools converts structured HTML headings, paragraphs, and lists into clean PDF pages locally.</p>
    <ul>
      <li>Runs privately inside your browser</li>
      <li>Strips scripts before parsing</li>
      <li>Exports clean paginated PDFs</li>
    </ul>
  </body>
</html>`;

export function HtmlToPdfClient() {
  const inputId = useId();
  const [html, setHtml] = useState(SAMPLE_HTML);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [download, setDownload] = useState<GeneratedDownload | null>(null);

  const activeDownloadRef = useRef<GeneratedDownload | null>(null);

  const clearOutput = useCallback(() => {
    if (activeDownloadRef.current) {
      revokeGeneratedDownload(activeDownloadRef.current);
      activeDownloadRef.current = null;
    }
    setDownload(null);
    setErrorMessage(null);
    setStage("idle");
  }, []);

  useEffect(() => {
    return () => {
      revokeGeneratedDownload(activeDownloadRef.current);
    };
  }, []);

  const handleUploadHtml = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    clearOutput();
    const check = await validateDocumentUploadSignature(file, "html");
    if (!check.ok) {
      setErrorMessage(check.reason);
      setStage("error");
      return;
    }
    const content = await file.text();
    setHtml(content);
  };

  const isProcessing = stage === "processing";

  const handleConvert = async () => {
    clearOutput();
    setStage("processing");

    try {
      const res = await convertHtmlToPdf({ html, title: "html-document" });
      const generated = createGeneratedDownload({
        bytes: res.bytes,
        fileName: "html-document.pdf",
        mimeType: "application/pdf",
      });

      activeDownloadRef.current = generated;
      setDownload(generated);
      setStage("success");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to convert HTML to PDF."
      );
      setStage("error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="html-source-input"
            className="text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
          >
            Paste HTML or Upload .html File
          </label>
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Load .html file
            <input
              id={inputId}
              type="file"
              accept=".html,.htm,text/html"
              onChange={handleUploadHtml}
              className="sr-only"
            />
          </label>
        </div>

        <textarea
          id="html-source-input"
          value={html}
          disabled={isProcessing}
          onChange={(e) => {
            clearOutput();
            setHtml(e.target.value);
          }}
          rows={11}
          className="w-full rounded-xl border border-slate-200 bg-white p-3.5 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        />

        <div className="flex justify-end">
          <button
            type="button"
            disabled={isProcessing || !html.trim()}
            onClick={handleConvert}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Converting HTML...
              </>
            ) : (
              <>
                <Code className="h-4 w-4" />
                Convert HTML to PDF
              </>
            )}
          </button>
        </div>
      </div>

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
          primaryLabel="Download PDF"
          onReset={clearOutput}
        />
      )}
    </div>
  );
}
