"use client";

import { AlertCircle, Loader2, Stamp } from "lucide-react";
import { useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useSinglePdfAction } from "@/hooks/useSinglePdfAction";
import {
  addWatermarkToPdf,
  type WatermarkColor,
  type WatermarkPosition,
} from "@/lib/pdf/editPdf";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";

export function AddWatermarkClient() {
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.25);
  const [fontSize, setFontSize] = useState(44);
  const [angleDegrees, setAngleDegrees] = useState(45);
  const [position, setPosition] = useState<WatermarkPosition>("center");
  const [color, setColor] = useState<WatermarkColor>("slate");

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
    void runAction("watermarked", async (fileName, bytes) => {
      const res = await addWatermarkToPdf({
        fileName,
        bytes,
        text,
        opacity,
        fontSize,
        angleDegrees,
        position,
        color,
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="wm-text"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Watermark Text
              </label>
              <input
                id="wm-text"
                type="text"
                value={text}
                disabled={isProcessing}
                onChange={(e) => setText(e.target.value)}
                placeholder="CONFIDENTIAL"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="wm-position"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Position
              </label>
              <select
                id="wm-position"
                value={position}
                disabled={isProcessing}
                onChange={(e) => setPosition(e.target.value as WatermarkPosition)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="center">Center</option>
                <option value="top">Top</option>
                <option value="bottom">Bottom</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="wm-color"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Color
              </label>
              <select
                id="wm-color"
                value={color}
                disabled={isProcessing}
                onChange={(e) => setColor(e.target.value as WatermarkColor)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="slate">Neutral Gray</option>
                <option value="blue">Blue</option>
                <option value="red">Red</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="wm-opacity"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Opacity ({Math.round(opacity * 100)}%)
              </label>
              <input
                id="wm-opacity"
                type="range"
                min={0.1}
                max={0.8}
                step={0.05}
                value={opacity}
                disabled={isProcessing}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="mt-3 w-full accent-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="wm-fontsize"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Font Size ({fontSize} pt)
              </label>
              <input
                id="wm-fontsize"
                type="range"
                min={18}
                max={84}
                step={2}
                value={fontSize}
                disabled={isProcessing}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="mt-3 w-full accent-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="wm-angle"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Rotation Angle
              </label>
              <select
                id="wm-angle"
                value={angleDegrees}
                disabled={isProcessing}
                onChange={(e) => setAngleDegrees(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value={45}>45° Diagonal</option>
                <option value={0}>0° Horizontal</option>
                <option value={-45}>-45° Diagonal</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleApply}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Applying Watermark...
                </>
              ) : (
                <>
                  <Stamp className="h-4 w-4" />
                  Add Watermark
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
          primaryLabel="Download Watermarked PDF"
          onReset={resetAll}
        />
      )}
    </div>
  );
}
