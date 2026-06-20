/**
 * @fileoverview Indexer service — orchestrates the full indexing pipeline.
 *
 * Pipeline stages:
 *   1. **Scan** — walk the directory tree via File System Access API.
 *   2. **Read** — load each file's text content.
 *   3. **Hash** — compute SHA-256 for change detection; skip unchanged files.
 *   4. **Chunk** — split file content into overlapping code chunks.
 *   5. **Store** — persist `FileRecord` and `ChunkRecord` rows in IndexedDB.
 *   6. **Stats** — compute and return aggregate {@link RepoStats}.
 *
 * Errors in individual files are caught and logged so a single broken
 * file never aborts the entire indexing run.
 */

import type {
  FileRecord,
  ChunkRecord,
  IndexingProgress,
  RepoStats,
  ScannedFile,
} from '../../types';
import { db } from '../storage/db';
import { scanDirectory } from '../scanner/scanner';
import { getLanguage } from '../scanner/languages';
import { chunkFileContent, computeFileHash } from '../chunker/chunker';

// ─── Progress Callback ─────────────────────────────────────────────────────

/** Callback signature for indexing progress updates. */
export type IndexingProgressCallback = (progress: IndexingProgress) => void;

// ─── Indexer Service ────────────────────────────────────────────────────────

/**
 * Orchestrates the full scan → read → hash → chunk → store pipeline.
 *
 * @example
 * ```ts
 * import { indexerService } from './indexer';
 *
 * const dirHandle = await window.showDirectoryPicker();
 * const stats = await indexerService.indexDirectory(dirHandle, (p) => {
 *   console.log(`[${p.phase}] ${p.current}/${p.total} — ${p.message}`);
 * });
 * ```
 */
export class IndexerService {
  /**
   * Run the indexing pipeline on the given directory.
   *
   * @param dirHandle  - User-selected directory handle (File System Access API).
   * @param onProgress - Optional callback for UI progress updates.
   * @returns Aggregate statistics for the indexed repository.
   */
  async indexDirectory(
    dirHandle: FileSystemDirectoryHandle,
    onProgress?: IndexingProgressCallback,
  ): Promise<RepoStats> {
    const startTime = performance.now();

    try {
      // ── Phase 1: Scan ────────────────────────────────────────────
      this.emit(onProgress, 'scanning', 0, 0, 'Scanning file tree…');

      const scannedFiles = await scanDirectory(dirHandle, (found) => {
        this.emit(onProgress, 'scanning', found, 0, `Found ${found} files…`);
      });

      const total = scannedFiles.length;
      console.log(`[Indexer] Scan complete — ${total} eligible files.`);

      if (total === 0) {
        this.emit(onProgress, 'complete', 0, 0, 'No eligible files found.');
        return db.getStats();
      }

      // ── Phase 2: Read + Hash + Chunk ─────────────────────────────
      const allFileRecords: FileRecord[] = [];
      const allChunks: ChunkRecord[] = [];
      let skippedCount = 0;
      let errorCount = 0;

      for (let i = 0; i < total; i++) {
        const scanned = scannedFiles[i];
        this.emit(
          onProgress,
          'reading',
          i + 1,
          total,
          `Processing ${scanned.name} (${i + 1}/${total})`,
        );

        try {
          const result = await this.processFile(scanned);

          if (result === null) {
            // File unchanged — skip.
            skippedCount++;
            continue;
          }

          allFileRecords.push(result.fileRecord);
          allChunks.push(...result.chunks);
        } catch (err) {
          errorCount++;
          console.warn(
            `[Indexer] Error processing file: ${scanned.path}`,
            err instanceof Error ? err.message : err,
          );
        }
      }

      console.log(
        `[Indexer] Read phase done — ${allFileRecords.length} new/updated, ${skippedCount} skipped, ${errorCount} errors.`,
      );

      // ── Phase 3: Store ───────────────────────────────────────────
      this.emit(
        onProgress,
        'storing',
        0,
        allFileRecords.length,
        'Storing indexed data…',
      );

      await this.bulkStore(allFileRecords, allChunks, onProgress);

      // ── Phase 4: Stats ───────────────────────────────────────────
      const stats = await db.getStats();
      const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);

      this.emit(
        onProgress,
        'complete',
        total,
        total,
        `Indexing complete — ${stats.totalFiles} files, ${stats.totalChunks} chunks in ${elapsed}s`,
      );

      console.log(`[Indexer] Pipeline finished in ${elapsed}s.`, stats);
      return stats;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[Indexer] Fatal error:', message);
      this.emit(onProgress, 'error', 0, 0, `Indexing failed: ${message}`);
      throw err;
    }
  }

  // ─── Private Helpers ────────────────────────────────────────────────

  /**
   * Process a single scanned file: read → hash → detect change → chunk.
   *
   * @returns `null` if the file is unchanged (hash match), otherwise the
   *          file record and its chunks.
   */
  private async processFile(
    scanned: ScannedFile,
  ): Promise<{ fileRecord: FileRecord; chunks: ChunkRecord[] } | null> {
    // Read the file content.
    const file = await scanned.handle.getFile();
    const content = await file.text();

    // Compute hash for change detection.
    const hash = await computeFileHash(content);

    // Check if we already have this file with the same hash.
    const existing = await db.files.get(scanned.path);
    if (existing && existing.hash === hash) {
      return null; // Unchanged — skip re-indexing.
    }

    // Derive metadata.
    const language = getLanguage(scanned.extension);
    const lines = content.split('\n').length;

    const fileRecord: FileRecord = {
      path: scanned.path,
      name: scanned.name,
      extension: scanned.extension,
      language,
      size: scanned.size,
      lines,
      hash,
      indexedAt: Date.now(),
    };

    // Chunk the content.
    const chunks = chunkFileContent(scanned.path, content, language);

    return { fileRecord, chunks };
  }

  /**
   * Persist file records and chunks to IndexedDB in a single transaction.
   *
   * Deletes stale chunks for each file before inserting the new ones,
   * so re-indexing a changed file replaces its old chunks cleanly.
   */
  private async bulkStore(
    fileRecords: FileRecord[],
    chunks: ChunkRecord[],
    onProgress?: IndexingProgressCallback,
  ): Promise<void> {
    // Group chunks by filePath for efficient stale-chunk deletion.
    const chunksByFile = new Map<string, ChunkRecord[]>();
    for (const chunk of chunks) {
      const existing = chunksByFile.get(chunk.filePath);
      if (existing) {
        existing.push(chunk);
      } else {
        chunksByFile.set(chunk.filePath, [chunk]);
      }
    }

    // Use a Dexie transaction for atomicity.
    await db.transaction('rw', [db.files, db.chunks], async () => {
      for (let i = 0; i < fileRecords.length; i++) {
        const record = fileRecords[i];

        // Delete old chunks for this file (if re-indexing).
        await db.chunks.where('filePath').equals(record.path).delete();

        // Store the file record (upsert).
        await db.files.put(record);

        // Store new chunks.
        const fileChunks = chunksByFile.get(record.path);
        if (fileChunks && fileChunks.length > 0) {
          await db.chunks.bulkPut(fileChunks);
        }

        // Progress callback every 50 files to avoid flooding the UI.
        if ((i + 1) % 50 === 0 || i === fileRecords.length - 1) {
          this.emit(
            onProgress,
            'storing',
            i + 1,
            fileRecords.length,
            `Stored ${i + 1}/${fileRecords.length} files…`,
          );
        }
      }
    });

    console.log(
      `[Indexer] Stored ${fileRecords.length} file records and ${chunks.length} chunks.`,
    );
  }

  /**
   * Convenience wrapper to fire the progress callback (if provided).
   */
  private emit(
    callback: IndexingProgressCallback | undefined,
    phase: IndexingProgress['phase'],
    current: number,
    total: number,
    message: string,
  ): void {
    callback?.({ phase, current, total, message });
  }
}

// ─── Singleton ──────────────────────────────────────────────────────────────

/**
 * Global indexer service instance.
 *
 * @example
 * ```ts
 * import { indexerService } from './indexer';
 * const stats = await indexerService.indexDirectory(dirHandle);
 * ```
 */
export const indexerService = new IndexerService();
