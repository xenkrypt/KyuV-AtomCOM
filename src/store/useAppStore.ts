/**
 * @fileoverview Zustand store for KyuV AtomCOM application state.
 *
 * Holds all runtime state consumed by the UI:
 *   - Indexing progress
 *   - Repository metadata & statistics
 *   - QVAC engine status
 *   - Search query / results
 *
 * Actions are co-located with state for simplicity.
 * No persistence — this is ephemeral session state.
 */

import { create } from 'zustand';
import type {
  IndexingProgress,
  RepoStats,
  QVACStatus,
  SearchResult,
} from '../types';

// ─── State Shape ────────────────────────────────────────────────────────────

/**
 * Full application state interface.
 * Every UI component reads from this single store.
 */
export interface AppState {
  // ── Indexing ────────────────────────────────────────────────────
  /** Whether an indexing operation is currently in progress. */
  isIndexing: boolean;
  /** Detailed progress info for the current indexing run, or `null`. */
  indexingProgress: IndexingProgress | null;

  // ── Repository ─────────────────────────────────────────────────
  /** Whether a repo has been successfully indexed and stats are available. */
  isRepoLoaded: boolean;
  /** Display name of the loaded repository (directory name). */
  repoName: string | null;
  /** Aggregate statistics from the latest indexing run. */
  repoStats: RepoStats | null;

  // ── QVAC Engine ────────────────────────────────────────────────
  /** Current status of the local QVAC AI engine. */
  qvacStatus: QVACStatus;

  // ── Search ─────────────────────────────────────────────────────
  /** Current search input value. */
  searchQuery: string;
  /** Latest search results. */
  searchResults: SearchResult[];
  /** Whether a search operation is in flight. */
  isSearching: boolean;

  // ── Actions ────────────────────────────────────────────────────

  /** Mark the indexing pipeline as started / stopped. */
  setIndexing(indexing: boolean): void;

  /** Update the indexing progress (or clear it with `null`). */
  setIndexingProgress(progress: IndexingProgress | null): void;

  /** Populate repository metadata after a successful indexing run. */
  setRepoLoaded(name: string, stats: RepoStats): void;

  /** Update the QVAC engine lifecycle status. */
  setQVACStatus(status: QVACStatus): void;

  /** Update the current search query string. */
  setSearchQuery(query: string): void;

  /** Replace the search results array. */
  setSearchResults(results: SearchResult[]): void;

  /** Mark a search operation as in-progress or finished. */
  setIsSearching(searching: boolean): void;

  /** Clear all repo-related state (for re-indexing or switching repos). */
  resetRepo(): void;
}

// ─── Store Creation ─────────────────────────────────────────────────────────

/**
 * Global Zustand store.
 *
 * @example
 * ```tsx
 * // In a React component:
 * import { useAppStore } from '../store/useAppStore';
 *
 * function Dashboard() {
 *   const stats = useAppStore((s) => s.repoStats);
 *   const isIndexing = useAppStore((s) => s.isIndexing);
 *   // …
 * }
 * ```
 *
 * @example
 * ```ts
 * // Outside React (e.g. in the indexer):
 * import { useAppStore } from '../store/useAppStore';
 *
 * useAppStore.getState().setIndexing(true);
 * ```
 */
export const useAppStore = create<AppState>((set) => ({
  // ── Initial State ──────────────────────────────────────────────

  isIndexing: false,
  indexingProgress: null,

  isRepoLoaded: false,
  repoName: null,
  repoStats: null,

  qvacStatus: 'idle',

  searchQuery: '',
  searchResults: [],
  isSearching: false,

  // ── Actions ────────────────────────────────────────────────────

  setIndexing: (indexing) =>
    set({ isIndexing: indexing }),

  setIndexingProgress: (progress) =>
    set({ indexingProgress: progress }),

  setRepoLoaded: (name, stats) =>
    set({
      isRepoLoaded: true,
      repoName: name,
      repoStats: stats,
      isIndexing: false,
      indexingProgress: null,
    }),

  setQVACStatus: (status) =>
    set({ qvacStatus: status }),

  setSearchQuery: (query) =>
    set({ searchQuery: query }),

  setSearchResults: (results) =>
    set({ searchResults: results }),

  setIsSearching: (searching) =>
    set({ isSearching: searching }),

  resetRepo: () =>
    set({
      isRepoLoaded: false,
      repoName: null,
      repoStats: null,
      isIndexing: false,
      indexingProgress: null,
      searchQuery: '',
      searchResults: [],
      isSearching: false,
    }),
}));
