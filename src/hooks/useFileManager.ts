"use client";

import { useCallback, useMemo, useState } from "react";
import { validateFileBatch } from "@/lib/validation/fileValidation";
import type {
  FileValidationIssue,
  FileValidationRules,
  ManagedFile,
} from "@/types/files";

export interface UseFileManagerOptions {
  rules: FileValidationRules;
  onFilesChanged?: () => void;
}

export function useFileManager({ rules, onFilesChanged }: UseFileManagerOptions) {
  const [files, setFiles] = useState<ManagedFile[]>([]);
  const [issues, setIssues] = useState<FileValidationIssue[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const addFiles = useCallback(
    async (incoming: FileList | File[] | null) => {
      if (!incoming) return;
      const list = Array.from(incoming);
      if (list.length === 0) return;

      setIsValidating(true);
      try {
        const isSingleMode = rules.maxFiles === 1;
        const baseFiles = isSingleMode ? [] : files;
        const targetList = isSingleMode ? [list[0]] : list;

        const { accepted, rejected } = await validateFileBatch(
          targetList,
          baseFiles,
          rules
        );

        if (isSingleMode && list.length > 1) {
          rejected.push({
            fileName: `${list.length - 1} extra file(s)`,
            reason: "This tool accepts one file at a time; only the first file was checked.",
          });
        }

        if (accepted.length > 0) {
          setFiles((prev) => (isSingleMode ? accepted : [...prev, ...accepted]));
          onFilesChanged?.();
        }
        setIssues(rejected);
      } finally {
        setIsValidating(false);
      }
    },
    [files, onFilesChanged, rules]
  );

  const removeFile = useCallback(
    (id: string) => {
      setFiles((prev) => prev.filter((item) => item.id !== id));
      onFilesChanged?.();
    },
    [onFilesChanged]
  );

  const reorderFiles = useCallback(
    (fromIndex: number, toIndex: number) => {
      setFiles((prev) => {
        if (
          fromIndex === toIndex ||
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= prev.length ||
          toIndex >= prev.length
        ) {
          return prev;
        }
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
      onFilesChanged?.();
    },
    [onFilesChanged]
  );

  const moveFile = useCallback(
    (id: string, direction: "up" | "down") => {
      setFiles((prev) => {
        const index = prev.findIndex((item) => item.id === id);
        if (index === -1) return prev;
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);
        return next;
      });
      onFilesChanged?.();
    },
    [onFilesChanged]
  );

  const clearFiles = useCallback(() => {
    setFiles([]);
    setIssues([]);
    onFilesChanged?.();
  }, [onFilesChanged]);

  const clearIssues = useCallback(() => {
    setIssues([]);
  }, []);

  const totalSizeBytes = useMemo(
    () => files.reduce((sum, item) => sum + item.size, 0),
    [files]
  );

  return {
    files,
    issues,
    isValidating,
    totalSizeBytes,
    addFiles,
    removeFile,
    reorderFiles,
    moveFile,
    clearFiles,
    clearIssues,
  };
}
