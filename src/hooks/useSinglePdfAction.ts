"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFileManager } from "@/hooks/useFileManager";
import {
  createGeneratedDownload,
  revokeGeneratedDownload,
} from "@/lib/files/download";
import { DEFAULT_MAX_FILE_SIZE_BYTES } from "@/lib/validation/fileValidation";
import type {
  FileValidationRules,
  GeneratedDownload,
  ProcessingStage,
} from "@/types/files";

const SINGLE_PDF_RULES: FileValidationRules = {
  allowedKinds: ["pdf"],
  maxFileSizeBytes: DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles: 1,
};

export function useSinglePdfAction(onFilesReset?: () => void) {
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

  const fileManager = useFileManager({
    rules: SINGLE_PDF_RULES,
    onFilesChanged: () => {
      clearOutput();
      onFilesReset?.();
    },
  });

  const activeFile = fileManager.files[0] ?? null;

  const runAction = useCallback(
    async (
      outputSuffix: string,
      task: (fileName: string, bytes: ArrayBuffer) => Promise<Uint8Array>
    ) => {
      if (!activeFile) return;

      clearOutput();
      setStage("processing");

      try {
        const buffer = await activeFile.file.arrayBuffer();
        const outBytes = await task(activeFile.safeName, buffer);
        const baseName = activeFile.safeName.replace(/\.pdf$/i, "") || "document";
        const generated = createGeneratedDownload({
          bytes: outBytes,
          fileName: `${baseName}-${outputSuffix}.pdf`,
          mimeType: "application/pdf",
          originalSize: activeFile.size,
        });

        activeDownloadRef.current = generated;
        setDownload(generated);
        setStage("success");
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to process PDF."
        );
        setStage("error");
      }
    },
    [activeFile, clearOutput]
  );

  const resetAll = useCallback(() => {
    clearOutput();
    fileManager.clearFiles();
    onFilesReset?.();
  }, [clearOutput, fileManager, onFilesReset]);

  return {
    fileManager,
    activeFile,
    stage,
    errorMessage,
    download,
    isProcessing: stage === "processing",
    clearOutput,
    runAction,
    resetAll,
  };
}
