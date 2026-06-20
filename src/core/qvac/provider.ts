/**
 * @fileoverview QVAC Provider — Abstraction over @qvac/sdk for local AI.
 *
 * In the MVP, this provides placeholder implementations that log to console.
 * When running in a QVAC-compatible runtime (Bare, Electron+QVAC, etc.),
 * the real SDK functions are used.
 *
 * Integration points:
 * - embeddings: loadModel + embed (for semantic search)
 * - completion: loadModel + completion (for code chat)
 * - ragChunk / ragIngest / ragSearch (for full RAG pipeline)
 *
 * All operations are fully local — no network calls.
 */

import type { QVACStatus } from '../../types';

// ─── Provider Interface ─────────────────────────────────────────────────────

/**
 * Abstract contract for a QVAC-backed AI provider.
 *
 * Implementations may use the real `@qvac/sdk` or a stub that
 * returns placeholder data during development.
 */
export interface QVACProvider {
  /** Current lifecycle status of the provider. */
  readonly status: QVACStatus;

  /** Load models and prepare for inference. */
  initialize(): Promise<void>;

  /** Generate an embedding vector for a single text. */
  generateEmbedding(text: string): Promise<number[]>;

  /** Generate embedding vectors for multiple texts in one call. */
  generateEmbeddingsBatch(texts: string[]): Promise<number[][]>;

  /** Generate a text completion given a prompt and optional context. */
  generateCompletion(prompt: string, context?: string): Promise<string>;

  /** Release all models and free resources. */
  dispose(): Promise<void>;
}

// ─── QVAC SDK Types (subset we rely on) ─────────────────────────────────────

/** Minimal shape of the @qvac/sdk module we dynamically import. */
interface QVACSDKModule {
  loadModel(opts: {
    modelSrc: string;
    modelType: 'llm' | 'embeddings';
    onProgress?: (p: number) => void;
  }): Promise<string>;

  unloadModel(opts: { modelId: string }): Promise<void>;

  embed(opts: {
    modelId: string;
    content: string;
  }): Promise<number[]>;

  completion(opts: {
    modelId: string;
    history: Array<{ role: string; content: string }>;
    stream?: boolean;
  }): Promise<string>;

  NOMIC_EMBED_TEXT_V1_5_Q8_0: string;
  LLAMA_3_2_1B_INST_Q4_0: string;
}

// ─── Concrete Implementation ────────────────────────────────────────────────

/**
 * Local QVAC provider that tries to use the real `@qvac/sdk`.
 *
 * Falls back to a stub implementation when the SDK is unavailable
 * (e.g. during plain browser-based Vite dev server runs).
 */
class LocalQVACProvider implements QVACProvider {
  private _status: QVACStatus = 'idle';
  private _sdk: QVACSDKModule | null = null;
  private _embeddingModelId: string | null = null;
  private _llmModelId: string | null = null;
  private _sdkAvailable = false;

  get status(): QVACStatus {
    return this._status;
  }

  /**
   * Attempt to dynamically import `@qvac/sdk` and load both the
   * embedding and LLM models.
   *
   * If the SDK is not available (module resolution fails), the
   * provider silently falls back to stubs and logs a warning.
   */
  async initialize(): Promise<void> {
    if (this._status === 'ready' || this._status === 'loading') {
      console.log('[QVAC] Already initialized or loading — skipping.');
      return;
    }

    this._status = 'loading';
    console.log('[QVAC] Initializing provider…');

    try {
      // Dynamic import so the build doesn't hard-fail when the SDK
      // is not installed (e.g. pure browser dev mode).
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sdk = await import('@qvac/sdk' as any) as unknown as QVACSDKModule;
      this._sdk = sdk;
      this._sdkAvailable = true;

      console.log('[QVAC] SDK loaded — loading models…');

      // Load embedding model.
      this._embeddingModelId = await sdk.loadModel({
        modelSrc: sdk.NOMIC_EMBED_TEXT_V1_5_Q8_0,
        modelType: 'embeddings',
        onProgress: (p) => console.log(`[QVAC] Embedding model progress: ${(p * 100).toFixed(0)}%`),
      });
      console.log(`[QVAC] Embedding model loaded: ${this._embeddingModelId}`);

      // Load LLM.
      this._llmModelId = await sdk.loadModel({
        modelSrc: sdk.LLAMA_3_2_1B_INST_Q4_0,
        modelType: 'llm',
        onProgress: (p) => console.log(`[QVAC] LLM progress: ${(p * 100).toFixed(0)}%`),
      });
      console.log(`[QVAC] LLM loaded: ${this._llmModelId}`);

      this._status = 'ready';
      console.log('[QVAC] Provider ready.');
    } catch (err) {
      // SDK not available — fall back to stubs.
      this._sdkAvailable = false;
      this._status = 'ready'; // Mark ready so the rest of the app works in dev mode.
      console.warn(
        '[QVAC] @qvac/sdk not available — running in stub mode.',
        err instanceof Error ? err.message : err,
      );
    }
  }

  /**
   * Generate an embedding vector for the given text.
   *
   * @param text - The text to embed.
   * @returns A float array of embedding dimensions, or an empty array in stub mode.
   */
  async generateEmbedding(text: string): Promise<number[]> {
    if (this._sdkAvailable && this._sdk && this._embeddingModelId) {
      console.log(`[QVAC] Embedding text (${text.length} chars)…`);
      return this._sdk.embed({
        modelId: this._embeddingModelId,
        content: text,
      });
    }

    // Stub: return an empty vector.
    console.log(`[QVAC][stub] generateEmbedding called (${text.length} chars)`);
    return [];
  }

  /**
   * Batch-embed multiple texts.
   *
   * Currently calls {@link generateEmbedding} sequentially.
   * A future optimisation could batch them through the SDK.
   *
   * @param texts - Array of texts to embed.
   * @returns Array of embedding vectors (same order as input).
   */
  async generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
    console.log(`[QVAC] Batch embedding ${texts.length} texts…`);
    const results: number[][] = [];
    for (const text of texts) {
      results.push(await this.generateEmbedding(text));
    }
    return results;
  }

  /**
   * Generate a text completion.
   *
   * @param prompt  - The user prompt.
   * @param context - Optional context (e.g. retrieved code chunks).
   * @returns The model's completion text, or a placeholder in stub mode.
   */
  async generateCompletion(prompt: string, context?: string): Promise<string> {
    if (this._sdkAvailable && this._sdk && this._llmModelId) {
      console.log(`[QVAC] Generating completion (prompt: ${prompt.length} chars)…`);
      const history: Array<{ role: string; content: string }> = [];

      if (context) {
        history.push({
          role: 'system',
          content: `You are a helpful code assistant. Use the following code context to answer the user's question:\n\n${context}`,
        });
      }

      history.push({ role: 'user', content: prompt });

      return this._sdk.completion({
        modelId: this._llmModelId,
        history,
        stream: false,
      });
    }

    // Stub response.
    console.log(`[QVAC][stub] generateCompletion called (prompt: ${prompt.length} chars)`);
    return `[QVAC stub] Completion not available — @qvac/sdk is not loaded. Prompt was: "${prompt.slice(0, 80)}…"`;
  }

  /**
   * Unload all models and release resources.
   */
  async dispose(): Promise<void> {
    console.log('[QVAC] Disposing provider…');

    if (this._sdkAvailable && this._sdk) {
      try {
        if (this._embeddingModelId) {
          await this._sdk.unloadModel({ modelId: this._embeddingModelId });
          console.log('[QVAC] Embedding model unloaded.');
        }
        if (this._llmModelId) {
          await this._sdk.unloadModel({ modelId: this._llmModelId });
          console.log('[QVAC] LLM unloaded.');
        }
      } catch (err) {
        console.error('[QVAC] Error during dispose:', err);
      }
    }

    this._embeddingModelId = null;
    this._llmModelId = null;
    this._sdk = null;
    this._sdkAvailable = false;
    this._status = 'idle';
    console.log('[QVAC] Provider disposed.');
  }
}

// ─── Singleton Export ───────────────────────────────────────────────────────

/**
 * Global QVAC provider instance.
 *
 * Call `qvacProvider.initialize()` once at app startup, then use
 * `generateEmbedding`, `generateCompletion`, etc. throughout the app.
 *
 * @example
 * ```ts
 * import { qvacProvider } from './provider';
 * await qvacProvider.initialize();
 * const embedding = await qvacProvider.generateEmbedding('function hello() {}');
 * ```
 */
export const qvacProvider: QVACProvider = new LocalQVACProvider();
