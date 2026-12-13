export type SupportedFileKind = "pdf" | "jpg" | "png" | "webp";

export interface ManagedFile {
  id: string;
  file: File;
  name: string;
  safeName: string;
  size: number;
  kind: SupportedFileKind;
  mimeType: string;
}

export interface FileValidationRules {
  allowedKinds: SupportedFileKind[];
  maxFileSizeBytes?: number;
  maxTotalSizeBytes?: number;
  maxFiles?: number;
}

export interface FileValidationIssue {
  fileName: string;
  reason: string;
}

export interface FileValidationBatchResult {
  accepted: ManagedFile[];
  rejected: FileValidationIssue[];
}

export type ProcessingStage = "idle" | "validating" | "processing" | "success" | "error";

export interface GeneratedDownload {
  fileName: string;
  blob: Blob;
  size: number;
  objectUrl: string;
  originalSize?: number;
}
