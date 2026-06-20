/**
 * @fileoverview Shared TypeScript interfaces and types for KyuV AtomCOM.
 *
 * This module defines every data shape used across the core engine:
 * storage records, scanner intermediates, indexing progress, repository
 * statistics, QVAC engine status, and search results.
 *
 * All types are fully local — no cloud / network dependencies.
 */

// ─── Storage Records (persisted in IndexedDB via Dexie) ─────────────────────

/**
 * Represents a single source file stored in IndexedDB.
 * The `path` (relative to the repo root) serves as the primary key.
 */
export interface FileRecord {
  /** Relative path from the repository root (e.g. `src/core/db.ts`). */
  path: string;
  /** Base file name (e.g. `db.ts`). */
  name: string;
  /** File extension including the leading dot (e.g. `.ts`). */
  extension: string;
  /** Human-readable language name derived from the extension. */
  language: string;
  /** File size in bytes. */
  size: number;
  /** Total number of lines in the file. */
  lines: number;
  /** SHA-256 hex digest used for change detection. */
  hash: string;
  /** Epoch timestamp (`Date.now()`) when the file was last indexed. */
  indexedAt: number;
}

/**
 * A single chunk of source code, stored in IndexedDB.
 * Chunks are the atomic unit fed into embeddings and search.
 */
export interface ChunkRecord {
  /** Composite key: `${filePath}::${chunkIndex}`. */
  id: string;
  /** The file this chunk belongs to. */
  filePath: string;
  /** Zero-based index of this chunk within its file. */
  chunkIndex: number;
  /** Raw text content of the chunk. */
  content: string;
  /** 1-based starting line number (inclusive). */
  lineStart: number;
  /** 1-based ending line number (inclusive). */
  lineEnd: number;
  /** Language identifier (mirrors `FileRecord.language`). */
  language: string;
}

// ─── Scanner Intermediates ──────────────────────────────────────────────────

/**
 * Lightweight descriptor produced by the folder scanner before file
 * contents are read.  Carries the `FileSystemFileHandle` so the
 * indexer can lazily read the file later.
 */
export interface ScannedFile {
  /** Relative path from the repo root. */
  path: string;
  /** Base file name. */
  name: string;
  /** Native File System Access API handle. */
  handle: FileSystemFileHandle;
  /** File extension including the leading dot. */
  extension: string;
  /** File size in bytes. */
  size: number;
}

// ─── Indexing Progress ──────────────────────────────────────────────────────

/**
 * Describes the current state of an indexing operation.
 * Consumed by the UI to render progress indicators.
 */
export interface IndexingProgress {
  /** Which pipeline phase is currently running. */
  phase: 'scanning' | 'reading' | 'chunking' | 'storing' | 'complete' | 'error';
  /** How many items have been processed in this phase. */
  current: number;
  /** Total items expected in this phase (0 if unknown). */
  total: number;
  /** Human-readable status message for the UI. */
  message: string;
}

// ─── Repository Statistics ──────────────────────────────────────────────────

/** Per-language breakdown entry. */
export interface LanguageStat {
  /** Language name (e.g. `TypeScript`). */
  name: string;
  /** Number of files in this language. */
  count: number;
  /** Percentage of total files (0–100). */
  percentage: number;
}

/** Summary of a single large file. */
export interface LargeFile {
  /** Relative path. */
  path: string;
  /** Size in bytes. */
  size: number;
}

/**
 * Aggregate statistics computed from the IndexedDB tables.
 * Used by the dashboard / overview UI.
 */
export interface RepoStats {
  totalFiles: number;
  totalChunks: number;
  /** Sum of all file sizes in bytes. */
  totalSize: number;
  /** Sum of all line counts. */
  totalLines: number;
  /** Language breakdown sorted by count descending. */
  languages: LanguageStat[];
  /** Top-N largest files sorted by size descending. */
  largestFiles: LargeFile[];
}

// ─── QVAC Engine ────────────────────────────────────────────────────────────

/**
 * Lifecycle status of the QVAC local inference engine.
 *
 * - `idle`    – No model loaded yet.
 * - `loading` – A model is being downloaded / loaded into memory.
 * - `ready`   – Model is loaded and inference calls will succeed.
 * - `error`   – Initialization failed; see logs for details.
 */
export type QVACStatus = 'idle' | 'loading' | 'ready' | 'error';

// ─── Search ─────────────────────────────────────────────────────────────────

/** How the match was found. */
export type MatchType = 'keyword' | 'semantic';

/**
 * A single search hit returned to the UI.
 */
export interface SearchResult {
  /** The matched chunk. */
  chunk: ChunkRecord;
  /** Relevance score (higher is better; 0–1 for semantic, count-based for keyword). */
  score: number;
  /** Whether this result came from keyword or semantic search. */
  matchType: MatchType;
}
