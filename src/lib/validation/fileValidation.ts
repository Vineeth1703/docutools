import type {
  FileValidationBatchResult,
  FileValidationIssue,
  FileValidationRules,
  ManagedFile,
  SupportedFileKind,
} from "@/types/files";

export const DEFAULT_MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
export const DEFAULT_MAX_TOTAL_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB

const KIND_LABELS: Record<SupportedFileKind, string> = {
  pdf: "PDF",
  jpg: "JPG",
  png: "PNG",
  webp: "WebP",
};

const KIND_MIME_TYPES: Record<SupportedFileKind, string[]> = {
  pdf: ["application/pdf"],
  jpg: ["image/jpeg", "image/jpg"],
  png: ["image/png"],
  webp: ["image/webp"],
};

const KIND_EXTENSIONS: Record<SupportedFileKind, string[]> = {
  pdf: [".pdf"],
  jpg: [".jpg", ".jpeg"],
  png: [".png"],
  webp: [".webp"],
};

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

export function sanitizeFilename(rawName: string, fallback = "document"): string {
  const baseName = rawName.split(/[\\/]/).pop() ?? "";
  const cleaned = baseName
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "");

  if (!cleaned) return fallback;
  return cleaned.slice(0, 180);
}

export function getAcceptAttribute(allowedKinds: SupportedFileKind[]): string {
  const extensions = allowedKinds.flatMap((kind) => KIND_EXTENSIONS[kind]);
  const mimes = allowedKinds.flatMap((kind) => KIND_MIME_TYPES[kind]);
  return Array.from(new Set([...extensions, ...mimes])).join(",");
}

export function getAllowedFormatsLabel(allowedKinds: SupportedFileKind[]): string {
  return allowedKinds.map((kind) => KIND_LABELS[kind]).join(", ");
}

/**
 * Inspects leading file bytes to verify the actual binary file format
 * rather than trusting only the filename extension or browser MIME string.
 */
export function detectKindFromBytes(bytes: Uint8Array): SupportedFileKind | null {
  if (bytes.length < 4) return null;

  // PDF files start with %PDF- (some generators include leading whitespace/BOM within first 1024 bytes)
  if (bytes.length >= 5) {
    const scanLimit = Math.min(bytes.length - 5, 1024);
    for (let i = 0; i <= scanLimit; i++) {
      if (
        bytes[i] === 0x25 && // %
        bytes[i + 1] === 0x50 && // P
        bytes[i + 2] === 0x44 && // D
        bytes[i + 3] === 0x46 && // F
        bytes[i + 4] === 0x2d // -
      ) {
        return "pdf";
      }
    }
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return "webp";
  }

  return null;
}

function extensionMatchesKind(fileName: string, kind: SupportedFileKind): boolean {
  const lower = fileName.toLowerCase();
  return KIND_EXTENSIONS[kind].some((ext) => lower.endsWith(ext));
}

function mimeMatchesKind(mimeType: string, kind: SupportedFileKind): boolean {
  if (!mimeType) return true; // Browsers sometimes leave File.type empty for valid files
  const normalized = mimeType.toLowerCase().trim();
  return KIND_MIME_TYPES[kind].includes(normalized);
}

export async function validateSingleFile(
  file: File,
  rules: FileValidationRules
): Promise<{ ok: true; value: ManagedFile } | { ok: false; issue: FileValidationIssue }> {
  const safeName = sanitizeFilename(file.name);
  const maxFileSizeBytes = rules.maxFileSizeBytes ?? DEFAULT_MAX_FILE_SIZE_BYTES;

  if (file.size === 0) {
    return {
      ok: false,
      issue: { fileName: safeName, reason: "File is empty (0 bytes)." },
    };
  }

  if (file.size > maxFileSizeBytes) {
    return {
      ok: false,
      issue: {
        fileName: safeName,
        reason: `Exceeds the ${formatFileSize(maxFileSizeBytes)} per-file limit.`,
      },
    };
  }

  const headerSlice = await file.slice(0, 1024).arrayBuffer();
  const detectedKind = detectKindFromBytes(new Uint8Array(headerSlice));

  if (!detectedKind) {
    return {
      ok: false,
      issue: {
        fileName: safeName,
        reason: "Unrecognized or corrupted file signature.",
      },
    };
  }

  if (!rules.allowedKinds.includes(detectedKind)) {
    return {
      ok: false,
      issue: {
        fileName: safeName,
        reason: `Expected ${getAllowedFormatsLabel(rules.allowedKinds)}, but detected ${KIND_LABELS[detectedKind]}.`,
      },
    };
  }

  if (!extensionMatchesKind(file.name, detectedKind)) {
    return {
      ok: false,
      issue: {
        fileName: safeName,
        reason: `File extension does not match its ${KIND_LABELS[detectedKind]} file signature.`,
      },
    };
  }

  if (!mimeMatchesKind(file.type, detectedKind)) {
    return {
      ok: false,
      issue: {
        fileName: safeName,
        reason: `MIME type (${file.type}) does not match its ${KIND_LABELS[detectedKind]} content.`,
      },
    };
  }

  return {
    ok: true,
    value: {
      id: `${safeName}-${file.size}-${file.lastModified}-${crypto.randomUUID().slice(0, 8)}`,
      file,
      name: file.name,
      safeName,
      size: file.size,
      kind: detectedKind,
      mimeType: file.type || KIND_MIME_TYPES[detectedKind][0],
    },
  };
}

export async function validateFileBatch(
  incomingFiles: File[],
  existingFiles: ManagedFile[],
  rules: FileValidationRules
): Promise<FileValidationBatchResult> {
  const maxFiles = rules.maxFiles ?? 50;
  const maxTotalSizeBytes = rules.maxTotalSizeBytes ?? DEFAULT_MAX_TOTAL_SIZE_BYTES;

  const accepted: ManagedFile[] = [];
  const rejected: FileValidationIssue[] = [];

  let runningCount = existingFiles.length;
  let runningBytes = existingFiles.reduce((sum, item) => sum + item.size, 0);

  for (const file of incomingFiles) {
    const safeName = sanitizeFilename(file.name);

    if (runningCount >= maxFiles) {
      rejected.push({
        fileName: safeName,
        reason: `Maximum of ${maxFiles} ${maxFiles === 1 ? "file" : "files"} reached.`,
      });
      continue;
    }

    const result = await validateSingleFile(file, rules);
    if (!result.ok) {
      rejected.push(result.issue);
      continue;
    }

    if (runningBytes + result.value.size > maxTotalSizeBytes) {
      rejected.push({
        fileName: safeName,
        reason: `Total batch size would exceed ${formatFileSize(maxTotalSizeBytes)}.`,
      });
      continue;
    }

    accepted.push(result.value);
    runningCount += 1;
    runningBytes += result.value.size;
  }

  return { accepted, rejected };
}

/**
 * Verifies ZIP magic bytes (PK\x03\x04 or empty archive PK\x05\x06) used by OOXML
 * formats (.docx, .xlsx, .pptx) and checks text files (.csv, .html) for binary payloads.
 */
export async function validateDocumentUploadSignature(
  file: File,
  expectedKind: "docx" | "xlsx" | "pptx" | "csv" | "html"
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const safeName = sanitizeFilename(file.name);
  if (file.size === 0) {
    return { ok: false, reason: `"${safeName}" is empty (0 bytes).` };
  }
  if (file.size > DEFAULT_MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      reason: `"${safeName}" exceeds the ${formatFileSize(DEFAULT_MAX_FILE_SIZE_BYTES)} limit.`,
    };
  }

  const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());

  if (expectedKind === "docx" || expectedKind === "xlsx" || expectedKind === "pptx") {
    const isZip =
      head.length >= 4 &&
      head[0] === 0x50 && // P
      head[1] === 0x4b && // K
      ((head[2] === 0x03 && head[3] === 0x04) || (head[2] === 0x05 && head[3] === 0x06));

    if (!isZip) {
      return {
        ok: false,
        reason: `"${safeName}" does not have a valid .${expectedKind} (OOXML ZIP) file signature.`,
      };
    }
    return { ok: true };
  }

  // Reject binary files (PE/ELF/NUL bytes) masquerading as .csv or .html
  const hasNullByte = head.some((b) => b === 0x00);
  if (hasNullByte) {
    return {
      ok: false,
      reason: `"${safeName}" appears to contain binary data rather than plain ${expectedKind.toUpperCase()} text.`,
    };
  }

  return { ok: true };
}
