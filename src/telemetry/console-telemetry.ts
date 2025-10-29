import type { HashResult } from '../lib/hash';

const isProd = process.env.NODE_ENV === "production";
const depth  = Number(Bun.env.BUN_CONSOLE_DEPTH ?? 2);

export interface SourceMapRecord {
  contentHash: string;
  sources: string[];
  sizeBytes: number;
  action: "stored" | "deduped" | "downloaded" | "validated";
}

export const tel = {
  log(record: SourceMapRecord, action?: string) {
    const payload = {
      t: Date.now(),
      a: action || record.action,
      h: record.contentHash.slice(0, 12),
      s: record.sources.length,
      b: record.sizeBytes,
    };

    // prod → single-line JSON (easy for Loki/CloudWatch)
    // dev → pretty, depth-limited
    console.log(isProd ? JSON.stringify(payload) : payload);
  },

  // Log hash operation
  hashResult(hashResult: HashResult, operation: string) {
    const payload = {
      t: Date.now(),
      op: operation,
      alg: hashResult.algorithm,
      size: hashResult.originalSize,
      hash: hashResult.hash.slice(0, 12),
    };
    console.log(isProd ? JSON.stringify(payload) : payload);
  },

  // Log push operation
  pushResult(endpoint: string, fileCount: number, successCount: number, duration: number) {
    const payload = {
      t: Date.now(),
      op: "push",
      endpoint: endpoint.split('/').pop(), // Just the endpoint name
      files: fileCount,
      success: successCount,
      duration,
    };
    console.log(isProd ? JSON.stringify(payload) : payload);
  }
};
