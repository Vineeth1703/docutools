import {
  mergePdfDocuments,
  type MergePdfInput,
  type MergePdfProgress,
} from "../lib/pdf/mergePdf.ts";

interface WorkerMergeRequest {
  inputs: MergePdfInput[];
}

self.onmessage = async (event: MessageEvent<WorkerMergeRequest>) => {
  try {
    const result = await mergePdfDocuments(
      event.data.inputs,
      (progress: MergePdfProgress) => {
        self.postMessage({ type: "progress", progress });
      }
    );

    const buffer = result.bytes.buffer.slice(
      result.bytes.byteOffset,
      result.bytes.byteOffset + result.bytes.byteLength
    );

    self.postMessage(
      {
        type: "done",
        result: {
          buffer,
          totalPages: result.totalPages,
          fileCount: result.fileCount,
          pageCounts: result.pageCounts,
        },
      },
      { transfer: [buffer] }
    );
  } catch (error) {
    self.postMessage({
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "Failed to merge PDF files in worker.",
    });
  }
};
