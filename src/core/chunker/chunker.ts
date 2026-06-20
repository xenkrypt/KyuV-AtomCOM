/**
 * @fileoverview Line-based code chunker and file hashing for KyuV AtomCOM.
 *
 * Splits source files into overlapping chunks of configurable size so
 * each chunk can be independently embedded and searched.  Uses the
 * Web Crypto API (SHA-256) for content-addressable change detection.
 */

import type { ChunkRecord } from '../../types';

// ─── Configuration ──────────────────────────────────────────────────────────

/** Target number of lines per chunk. */
export const CHUNK_SIZE = 80;

/**
 * Number of overlapping lines between consecutive chunks.
 * Overlap ensures that constructs spanning a chunk boundary are
 * captured in at least one chunk.
 */
export const CHUNK_OVERLAP = 15;

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Split a file's text content into overlapping {@link ChunkRecord}s.
 *
 * @param filePath  - Relative path from the repo root (used as part of the chunk ID).
 * @param content   - Full text content of the file.
 * @param language  - Language identifier (e.g. `'TypeScript'`).
 * @returns An array of `ChunkRecord` objects, one per chunk.
 *
 * @remarks
 * - Empty files produce an empty array.
 * - Files shorter than {@link CHUNK_SIZE} lines produce a single chunk.
 * - Chunks use 1-based line numbers for `lineStart` / `lineEnd`.
 *
 * @example
 * ```ts
 * const chunks = chunkFileContent('src/foo.ts', fileText, 'TypeScript');
 * // chunks[0].id === 'src/foo.ts::0'
 * ```
 */
export function chunkFileContent(
  filePath: string,
  content: string,
  language: string,
): ChunkRecord[] {
  // Edge case: empty or whitespace-only content.
  if (!content || content.trim().length === 0) {
    return [];
  }

  const lines = content.split('\n');
  const totalLines = lines.length;
  const chunks: ChunkRecord[] = [];

  // Files smaller than CHUNK_SIZE → single chunk.
  if (totalLines <= CHUNK_SIZE) {
    chunks.push({
      id: `${filePath}::0`,
      filePath,
      chunkIndex: 0,
      content,
      lineStart: 1,
      lineEnd: totalLines,
      language,
    });
    return chunks;
  }

  // Sliding window with overlap.
  const stride = CHUNK_SIZE - CHUNK_OVERLAP;
  let chunkIndex = 0;

  for (let start = 0; start < totalLines; start += stride) {
    const end = Math.min(start + CHUNK_SIZE, totalLines);
    const chunkLines = lines.slice(start, end);

    chunks.push({
      id: `${filePath}::${chunkIndex}`,
      filePath,
      chunkIndex,
      content: chunkLines.join('\n'),
      lineStart: start + 1,          // 1-based
      lineEnd: end,                   // 1-based (inclusive)
      language,
    });

    chunkIndex++;

    // If this chunk reached the end of the file, stop.
    if (end >= totalLines) {
      break;
    }
  }

  return chunks;
}

/**
 * Compute a SHA-256 hex digest of the given text content using the
 * Web Crypto API.
 *
 * Used for change detection: if the hash hasn't changed since the last
 * index run, the file can be skipped.
 *
 * @param content - Raw text content to hash.
 * @returns A lowercase hex string (64 characters).
 *
 * @example
 * ```ts
 * const hash = await computeFileHash('hello world');
 * // hash === 'b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9'
 * ```
 */
export async function computeFileHash(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
