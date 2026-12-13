"use client";

import { AlertCircle, Eraser, Loader2, PenTool } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { FileUploader } from "@/components/FileUploader";
import { useSinglePdfAction } from "@/hooks/useSinglePdfAction";
import { addSignatureToPdf } from "@/lib/pdf/editPdf";
import { inspectPdfPageCount } from "@/lib/pdf/pdfLoad";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";

type PlacementPreset = "bottom-right" | "bottom-left" | "bottom-center" | "center";

const PLACEMENT_COORDS: Record<PlacementPreset, { x: number; y: number }> = {
  "bottom-right": { x: 0.62, y: 0.8 },
  "bottom-left": { x: 0.08, y: 0.8 },
  "bottom-center": { x: 0.35, y: 0.8 },
  center: { x: 0.35, y: 0.45 },
};

export function SignPdfClient() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [uploadedSig, setUploadedSig] = useState<{
    bytes: Uint8Array;
    format: "png" | "jpg";
    name: string;
  } | null>(null);

  const [pageCount, setPageCount] = useState<number>(1);
  const [targetPage, setTargetPage] = useState<number>(1);
  const [placement, setPlacement] = useState<PlacementPreset>("bottom-right");
  const [widthPercent, setWidthPercent] = useState<number>(0.26);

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
    setPageCount(1);
    setTargetPage(1);
  });

  useEffect(() => {
    if (!activeFile) return;
    let cancelled = false;

    activeFile.file
      .arrayBuffer()
      .then((buf) => inspectPdfPageCount(activeFile.safeName, buf))
      .then((count) => {
        if (!cancelled) {
          setPageCount(count);
          setTargetPage(count);
        }
      })
      .catch(() => {
        // Error surfaced on apply
      });

    return () => {
      cancelled = true;
    };
  }, [activeFile]);

  const getPointerPos = (
    event: React.PointerEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.setPointerCapture(event.pointerId);
    const { x, y } = getPointerPos(event, canvas);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawn(true);
    setUploadedSig(null);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPointerPos(event, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
    setUploadedSig(null);
  };

  const handleSignatureImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const isPng =
      bytes.length >= 4 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    const isJpg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8;
    if (!isPng && !isJpg) return;

    setUploadedSig({
      bytes,
      format: isPng ? "png" : "jpg",
      name: file.name,
    });
    setHasDrawn(false);
  };

  const handleSign = () => {
    void runAction("signed", async (fileName, bytes) => {
      let sigBytes: Uint8Array;
      let sigFormat: "png" | "jpg";

      if (uploadedSig) {
        sigBytes = uploadedSig.bytes;
        sigFormat = uploadedSig.format;
      } else {
        const canvas = canvasRef.current;
        if (!canvas || !hasDrawn) {
          throw new Error("Please draw your signature or upload a PNG/JPG signature first.");
        }
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png")
        );
        if (!blob) throw new Error("Failed to export drawn signature.");
        sigBytes = new Uint8Array(await blob.arrayBuffer());
        sigFormat = "png";
      }

      const coords = PLACEMENT_COORDS[placement];
      const res = await addSignatureToPdf({
        fileName,
        bytes,
        signatureBytes: sigBytes,
        signatureFormat: sigFormat,
        pageNumber: targetPage,
        xPercent: coords.x,
        yPercent: coords.y,
        widthPercent,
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
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                Draw Signature (or upload PNG/JPG)
              </p>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  Upload Signature Image
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg"
                    onChange={handleSignatureImageUpload}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
            </div>

            {uploadedSig ? (
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-sm text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
                Using uploaded signature image: <strong>{uploadedSig.name}</strong>
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={600}
                height={180}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="h-40 w-full touch-none rounded-xl border border-slate-300 bg-white shadow-inner"
              />
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="sign-page"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Target Page (1–{pageCount})
              </label>
              <input
                id="sign-page"
                type="number"
                min={1}
                max={pageCount}
                value={targetPage}
                disabled={isProcessing}
                onChange={(e) =>
                  setTargetPage(
                    Math.min(pageCount, Math.max(1, Number.parseInt(e.target.value || "1", 10)))
                  )
                }
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="sign-placement"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Placement
              </label>
              <select
                id="sign-placement"
                value={placement}
                disabled={isProcessing}
                onChange={(e) => setPlacement(e.target.value as PlacementPreset)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="center">Center</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sign-width"
                className="block text-xs font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-300"
              >
                Size ({Math.round(widthPercent * 100)}% width)
              </label>
              <input
                id="sign-width"
                type="range"
                min={0.14}
                max={0.45}
                step={0.02}
                value={widthPercent}
                disabled={isProcessing}
                onChange={(e) => setWidthPercent(Number(e.target.value))}
                className="mt-3 w-full accent-blue-600"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing || (!hasDrawn && !uploadedSig)}
              onClick={handleSign}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:bg-slate-400"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing PDF...
                </>
              ) : (
                <>
                  <PenTool className="h-4 w-4" />
                  Sign PDF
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
          primaryLabel="Download Signed PDF"
          onReset={resetAll}
        />
      )}
    </div>
  );
}
