/**
 * @fileoverview Dexie.js IndexedDB database for KyuV AtomCOM.
 *
 * Two tables:
 *   - `files`  — one row per indexed source file  (PK: `path`)
 *   - `chunks` — code chunks for search / embeddings (PK: `id`, indexed by `filePath`)
 *
 * Helper methods expose common aggregate queries so the rest of the
 * engine never has to touch raw Dexie APIs directly.
 */

import Dexie, { type Table } from 'dexie';
import type { FileRecord, ChunkRecord, RepoStats, LanguageStat, LargeFile } from '../../types';

/** Number of largest files to include in stats. */
const TOP_FILES_COUNT = 10;

/**
 * The AtomCOM local IndexedDB database.
 *
 * @example
 * ```ts
 * import { db } from './db';
 * const count = await db.files.count();
 * ```
 */
class AtomCOMDatabase extends Dexie {
  /** Indexed source files. Primary key: `path`. */
  files!: Table<FileRecord, string>;

  /** Code chunks derived from source files. Primary key: `id`. */
  chunks!: Table<ChunkRecord, string>;

  constructor() {
    super('AtomCOMDatabase');

    // Schema version 1 — keep it lean, add indices only where needed.
    this.version(1).stores({
      files: 'path, extension, language',
      chunks: 'id, filePath, language',
    });
  }

  // ─── Helper Methods ─────────────────────────────────────────────────

  /**
   * Delete every row from both tables.
   * Useful when re-indexing a repository from scratch.
   */
  async clearAll(): Promise<void> {
    await this.transaction('rw', [this.files, this.chunks], async () => {
      await this.files.clear();
      await this.chunks.clear();
    });
    console.log('[DB] All tables cleared.');
  }

  /** Total number of indexed files. */
  async getFileCount(): Promise<number> {
    return this.files.count();
  }

  /** Total number of stored chunks. */
  async getChunkCount(): Promise<number> {
    return this.chunks.count();
  }

  /**
   * Build aggregate {@link RepoStats} from the current database state.
   *
   * Scans all rows in `files` once and computes:
   * - totals (files, chunks, size, lines)
   * - per-language breakdown
   * - top-N largest files
   */
  async getStats(): Promise<RepoStats> {
    const allFiles = await this.files.toArray();
    const totalChunks = await this.chunks.count();

    let totalSize = 0;
    let totalLines = 0;
    const languageCounts = new Map<string, number>();

    for (const f of allFiles) {
      totalSize += f.size;
      totalLines += f.lines;
      languageCounts.set(f.language, (languageCounts.get(f.language) ?? 0) + 1);
    }

    const totalFiles = allFiles.length;

    // Build sorted language stats.
    const languages: LanguageStat[] = [...languageCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalFiles > 0 ? Math.round((count / totalFiles) * 1000) / 10 : 0,
      }));

    // Top largest files.
    const largestFiles: LargeFile[] = [...allFiles]
      .sort((a, b) => b.size - a.size)
      .slice(0, TOP_FILES_COUNT)
      .map((f) => ({ path: f.path, size: f.size }));

    return {
      totalFiles,
      totalChunks,
      totalSize,
      totalLines,
      languages,
      largestFiles,
    };
  }
}

/**
 * Singleton database instance.
 *
 * Import this everywhere — Dexie guarantees only one IndexedDB
 * connection per database name within the same origin.
 */
export const db = new AtomCOMDatabase();
