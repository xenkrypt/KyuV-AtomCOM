/**
 * @fileoverview Recursive folder scanner using the File System Access API.
 *
 * Walks a user-selected directory, filters out ignored directories and
 * file types, enforces a max file-size cap, and returns a flat array
 * of {@link ScannedFile} descriptors ready for the indexing pipeline.
 *
 * This module is browser-only — it relies on `FileSystemDirectoryHandle`
 * and `FileSystemFileHandle` from the File System Access API.
 */

import type { ScannedFile } from '../../types';

// ─── Filter Configuration ───────────────────────────────────────────────────

/**
 * Directory names to skip during recursive traversal.
 * These are matched exactly (case-sensitive) against each child name.
 */
const IGNORED_DIRS: ReadonlySet<string> = new Set([
  'node_modules',
  'dist',
  'build',
  '.git',
  'coverage',
  'vendor',
  '.next',
  'out',
  '.svelte-kit',
  '.nuxt',
  '__pycache__',
  '.vscode',
  '.idea',
  '.cache',
  '.parcel-cache',
]);

/**
 * File extensions (lower-case, with leading dot) that are always
 * skipped because they are binary, media, or lock files.
 */
const IGNORED_EXTENSIONS: ReadonlySet<string> = new Set([
  // Images
  '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.ico', '.webp', '.avif', '.tiff',
  // Media
  '.mp3', '.mp4', '.wav', '.ogg', '.avi', '.mov', '.mkv', '.flac', '.webm',
  // Archives
  '.zip', '.tar', '.gz', '.bz2', '.7z', '.rar', '.xz',
  // Fonts
  '.woff', '.woff2', '.ttf', '.otf', '.eot',
  // Binaries / compiled
  '.exe', '.dll', '.so', '.dylib', '.o', '.obj', '.class', '.pyc', '.pdb',
  '.wasm',
  // Lock files
  '.lock',
  // Misc large blobs
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.sqlite', '.db',
]);

/**
 * Exact file names to ignore regardless of extension.
 */
const IGNORED_FILENAMES: ReadonlySet<string> = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  '.DS_Store',
  'Thumbs.db',
]);

/** Maximum file size in bytes (2 MB). Files larger than this are skipped. */
const MAX_FILE_SIZE = 2 * 1024 * 1024;

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Extract the extension (including leading dot) from a filename.
 * Returns an empty string for files without an extension.
 */
function getExtension(name: string): string {
  const lastDot = name.lastIndexOf('.');
  if (lastDot <= 0) return '';           // no dot, or starts with dot (hidden file)
  return name.slice(lastDot).toLowerCase();
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Callback that receives the cumulative count of files found so far.
 * Useful for updating a scanning progress indicator in the UI.
 */
export type ScanProgressCallback = (filesFound: number) => void;

/**
 * Recursively scan a directory handle and collect every eligible
 * source file.
 *
 * @param dirHandle  - Root `FileSystemDirectoryHandle` chosen by the user.
 * @param onProgress - Optional callback invoked after each new file is found.
 * @returns A flat array of {@link ScannedFile} descriptors.
 *
 * @example
 * ```ts
 * const dirHandle = await window.showDirectoryPicker();
 * const files = await scanDirectory(dirHandle, (n) => console.log(`Found ${n} files`));
 * ```
 */
export async function scanDirectory(
  dirHandle: FileSystemDirectoryHandle,
  onProgress?: ScanProgressCallback,
): Promise<ScannedFile[]> {
  const results: ScannedFile[] = [];

  /**
   * Inner recursive walker.
   * @param handle   - Current directory handle.
   * @param basePath - Relative path prefix (empty string for root).
   */
  async function walk(
    handle: FileSystemDirectoryHandle,
    basePath: string,
  ): Promise<void> {
    for await (const [name, childHandle] of handle.entries()) {
      if (childHandle.kind === 'directory') {
        // Skip ignored directories.
        if (IGNORED_DIRS.has(name)) continue;

        const childPath = basePath ? `${basePath}/${name}` : name;
        await walk(childHandle as FileSystemDirectoryHandle, childPath);
        continue;
      }

      // ── File handling ──────────────────────────────────────────────
      // Skip ignored file names.
      if (IGNORED_FILENAMES.has(name)) continue;

      const extension = getExtension(name);

      // Skip ignored extensions.
      if (extension && IGNORED_EXTENSIONS.has(extension)) continue;

      const fileHandle = childHandle as FileSystemFileHandle;

      try {
        const file = await fileHandle.getFile();

        // Skip files that are too large.
        if (file.size > MAX_FILE_SIZE) continue;

        // Skip empty files (nothing to index).
        if (file.size === 0) continue;

        const relativePath = basePath ? `${basePath}/${name}` : name;

        results.push({
          path: relativePath,
          name,
          handle: fileHandle,
          extension,
          size: file.size,
        });

        // Notify caller of progress.
        onProgress?.(results.length);
      } catch (err) {
        // Some files may be unreadable (permissions, symlinks, etc.).
        console.warn(`[Scanner] Skipping unreadable file: ${basePath}/${name}`, err);
      }
    }
  }

  await walk(dirHandle, '');

  console.log(`[Scanner] Scan complete — ${results.length} files found.`);
  return results;
}
