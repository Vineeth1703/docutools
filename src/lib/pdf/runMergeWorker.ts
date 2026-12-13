import {
  mergePdfDocuments,
  type MergePdfInput,
  type MergePdfProgress,
  type MergePdfResult,
} from "@/lib/pdf/mergePdf";

type WorkerResponse =
  | { type: "progress"; progress: MergePdfProgress }
  | {
      type: "done";
      result: {
        buffer: ArrayBuffer;
        totalPages: number;
        fileCount: number;
        pageCounts: number[];
      };
    }
  | { type: "error"; message: string };

/**
 * Runs PDF merging on a dedicated Web Worker with transferable ArrayBuffers
 * so large multi-file merges do not freeze UI scrolling or progress bars.
 * Falls back cleanly to main-thread execution if Worker fails to initialize.
 */
export async function mergePdfWithWorker(
  inputs: MergePdfInput[],
  onProgress?: (progress: MergePdfProgress) => void
): Promise<MergePdfResult> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return mergePdfDocuments(inputs, onProgress);
  }

  let worker: Worker;
  try {
    worker = new Worker(
      new URL("../../workers/pdfMerge.worker.ts", import.meta.url)
    );
  } catch {
    return mergePdfDocuments(inputs, onProgress);
  }

  return new Promise<MergePdfResult>((resolve, reject) => {
    const cleanup = () => {
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.type === "progress") {
        onProgress?.(msg.progress);
        return;
      }
      if (msg.type === "done") {
        cleanup();
        resolve({
          bytes: new Uint8Array(msg.result.buffer),
          totalPages: msg.result.totalPages,
          fileCount: msg.result.fileCount,
          pageCounts: msg.result.pageCounts,
        });
        return;
      }
      cleanup();
      reject(new Error(msg.message));
    };

    worker.onerror = () => {
      cleanup();
      mergePdfDocuments(inputs, onProgress).then(resolve, reject);
    };

    const transferBuffers: ArrayBuffer[] = [];
    const payloadInputs = inputs.map((item) => {
      const buf =
        item.bytes instanceof ArrayBuffer
          ? item.bytes
          : item.bytes.buffer.slice(
              item.bytes.byteOffset,
              item.bytes.byteOffset + item.bytes.byteLength
            );
      if (buf instanceof ArrayBuffer) {
        transferBuffers.push(buf);
      }
      return { name: item.name, bytes: buf };
    });

    worker.postMessage({ inputs: payloadInputs }, transferBuffers);
  });
}
