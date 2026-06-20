/**
 * @fileoverview Search service for KyuV AtomCOM.
 *
 * Provides two search modes:
 *   1. **Keyword search** — scans IndexedDB chunks for case-insensitive
 *      text matches and ranks by hit frequency.
 *   2. **Semantic search** — (placeholder) generates an embedding for the
 *      query and computes cosine similarity against stored chunk embeddings.
 *      Currently falls back to keyword search until embeddings are stored.
 *
 * Both modes return a unified {@link SearchResult} array.
 */

import { db } from '../storage/db';
import type { SearchResult, ChunkRecord } from '../../types';

// ─── Configuration ──────────────────────────────────────────────────────────

/** Default maximum number of results to return. */
const DEFAULT_LIMIT = 20;

// ─── Keyword Search ─────────────────────────────────────────────────────────

/**
 * Perform a case-insensitive keyword search across all stored chunks.
 *
 * Scoring is based on the number of non-overlapping occurrences of the
 * query string within each chunk's content.
 *
 * @param query - The search string (case-insensitive).
 * @param limit - Maximum results to return (default {@link DEFAULT_LIMIT}).
 * @returns Matching chunks sorted by score descending.
 *
 * @example
 * ```ts
 * const results = await keywordSearch('useState');
 * ```
 */
export async function keywordSearch(
  query: string,
  limit: number = DEFAULT_LIMIT,
): Promise<SearchResult[]> {
  if (!query.trim()) return [];

  const normalizedQuery = query.toLowerCase();
  const allChunks = await db.chunks.toArray();

  const scored: SearchResult[] = [];

  for (const chunk of allChunks) {
    const score = countOccurrences(chunk.content.toLowerCase(), normalizedQuery);
    if (score > 0) {
      scored.push({ chunk, score, matchType: 'keyword' });
    }
  }

  // Sort by score descending, then by file path for stability.
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.chunk.filePath.localeCompare(b.chunk.filePath);
  });

  return scored.slice(0, limit);
}

// ─── Semantic Search (placeholder) ──────────────────────────────────────────

/**
 * Perform a semantic search using embedding similarity.
 *
 * **Current behaviour:** Falls back to {@link keywordSearch} because
 * chunk embeddings are not yet persisted in IndexedDB.  When the
 * embedding pipeline is wired up, this will:
 *   1. Generate a query embedding via `qvacProvider.generateEmbedding`.
 *   2. Retrieve stored chunk embeddings from a dedicated table.
 *   3. Rank by cosine similarity.
 *
 * @param query - Natural-language query.
 * @param limit - Maximum results to return.
 * @returns Matching chunks sorted by relevance.
 */
export async function semanticSearch(
  query: string,
  limit: number = DEFAULT_LIMIT,
): Promise<SearchResult[]> {
  // TODO: Replace with real embedding-based search when chunk embeddings
  // are persisted.  For now, fall back to keyword search and re-label.
  console.log('[Search] Semantic search not yet available — falling back to keyword search.');

  const results = await keywordSearch(query, limit);

  // Re-tag so the caller knows the actual match type used.
  return results.map((r) => ({
    ...r,
    matchType: 'keyword' as const,
  }));
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Count non-overlapping occurrences of `needle` in `haystack`.
 *
 * @param haystack - The text to search in (already lower-cased).
 * @param needle   - The term to count (already lower-cased).
 * @returns Number of occurrences (≥ 0).
 */
function countOccurrences(haystack: string, needle: string): number {
  if (needle.length === 0) return 0;

  let count = 0;
  let pos = 0;

  while (true) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    count++;
    pos = idx + needle.length;
  }

  return count;
}

/**
 * Search across chunks that belong to a specific file.
 *
 * Useful for scoping a search to a single file the user has open.
 *
 * @param filePath - Relative path of the file to search within.
 * @param query    - The keyword query.
 * @param limit    - Maximum results.
 * @returns Matching chunks sorted by score descending.
 */
export async function searchInFile(
  filePath: string,
  query: string,
  limit: number = DEFAULT_LIMIT,
): Promise<SearchResult[]> {
  if (!query.trim()) return [];

  const normalizedQuery = query.toLowerCase();
  const fileChunks: ChunkRecord[] = await db.chunks
    .where('filePath')
    .equals(filePath)
    .toArray();

  const scored: SearchResult[] = [];

  for (const chunk of fileChunks) {
    const score = countOccurrences(chunk.content.toLowerCase(), normalizedQuery);
    if (score > 0) {
      scored.push({ chunk, score, matchType: 'keyword' });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
