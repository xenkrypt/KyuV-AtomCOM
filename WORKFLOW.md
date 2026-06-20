# KyuV AtomCOM — Project Workflow & Architecture

> **Version:** 1.0 MVP  
> **Hackathon:** QVAC Edge AI Hackathon  
> **Status:** Active Development

---

## 1. Project Overview

KyuV AtomCOM is a **fully local, privacy-first code intelligence** application built for the QVAC Edge AI Hackathon. It runs entirely on-device with zero cloud dependencies, using the QVAC SDK (`@qvac/sdk`) for local AI inference, embeddings, and RAG capabilities.

### Core Principles
| Principle | Implementation |
|-----------|---------------|
| **Local-First** | All data stays on-device in IndexedDB. No network calls. |
| **Privacy-Preserving** | Zero telemetry, no cloud APIs, no data exfiltration. |
| **P2P-Ready** | Architecture supports QVAC delegated inference for future multi-device use. |
| **Cross-Platform** | Web-based UI runs in any modern browser; QVAC SDK bridges to native runtimes. |
| **Offline-Capable** | Full functionality without internet after initial font load. |

---

## 2. Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        Browser / Runtime                      │
│                                                              │
│  ┌────────────┐  ┌─────────────────────────────────────────┐ │
│  │            │  │            Main Content Area             │ │
│  │  Sidebar   │  │  ┌─────────────────────────────────────┐ │ │
│  │            │  │  │  Topbar (QVAC Status)               │ │ │
│  │  - Repo    │  │  ├─────────────────────────────────────┤ │ │
│  │  - Search  │  │  │                                     │ │ │
│  │  - Config  │  │  │  EmptyState / Indexing / Dashboard  │ │ │
│  │            │  │  │                                     │ │ │
│  │  ───────── │  │  └─────────────────────────────────────┘ │ │
│  │  Badges:   │  └─────────────────────────────────────────┘ │
│  │  Local Only│                                              │
│  │  QVAC ⚡   │                                              │
│  └────────────┘                                              │
│                                                              │
│  ┌───────────────── Core Engine ─────────────────────────┐   │
│  │  Scanner → Chunker → Indexer → Storage (IndexedDB)    │   │
│  │                           ↕                           │   │
│  │              QVAC Provider (SDK Abstraction)          │   │
│  │              Search Service (Keyword + Semantic)       │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Runtime** | Vite 8 + React 19 | Fast HMR, modern ESM bundling |
| **Language** | TypeScript 6 | Type safety across the full stack |
| **Styling** | Tailwind CSS v4 | CSS-first config via `@theme`, no JS config files |
| **State** | Zustand | Minimal, performant global state |
| **Storage** | Dexie.js (IndexedDB) | Structured local database, no server needed |
| **AI Engine** | @qvac/sdk | Local LLM inference, embeddings, RAG pipeline |
| **Icons** | lucide-react | Clean, consistent icon set |
| **Fonts** | Inter + JetBrains Mono | Premium typography |

---

## 4. Folder Structure

```
KyuV AtomCOM/
├── public/                      # Static assets
├── src/
│   ├── core/                    # Business logic (zero UI dependencies)
│   │   ├── scanner/
│   │   │   ├── scanner.ts       # Recursive folder scanner (File System Access API)
│   │   │   └── languages.ts     # Extension → language mapping + colors
│   │   ├── chunker/
│   │   │   └── chunker.ts       # Line-based code chunker + SHA-256 hashing
│   │   ├── storage/
│   │   │   └── db.ts            # Dexie.js IndexedDB schema + helper queries
│   │   ├── indexer/
│   │   │   └── indexer.ts       # Orchestrator: scan → read → hash → chunk → store
│   │   ├── search/
│   │   │   └── search.ts        # Keyword search + semantic search placeholder
│   │   └── qvac/
│   │       └── provider.ts      # QVAC SDK abstraction layer
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx      # Left navigation sidebar
│   │   │   ├── Topbar.tsx       # Top status bar
│   │   │   └── MainContent.tsx  # Content area router
│   │   └── features/
│   │       ├── EmptyState.tsx    # Pre-import landing screen
│   │       ├── IndexingProgress.tsx  # Live progress UI
│   │       └── RepoStats.tsx    # Post-index dashboard
│   ├── store/
│   │   └── useAppStore.ts       # Zustand global state
│   ├── types/
│   │   └── index.ts             # Shared TypeScript interfaces
│   ├── App.tsx                  # Root component
│   ├── main.tsx                 # Entry point
│   └── index.css                # Tailwind v4 theme + global styles
├── index.html
├── vite.config.ts               # Vite + React + Tailwind v4 plugin
├── tsconfig.json
├── tsconfig.app.json
└── package.json
```

---

## 5. Data Flow — Indexing Pipeline

```
User clicks "Select Folder"
        │
        ▼
┌─── File System Access API ───┐
│  showDirectoryPicker()       │
│  Returns: DirectoryHandle    │
└──────────┬───────────────────┘
           │
           ▼
┌─── Scanner ──────────────────┐
│  Walk directory recursively  │
│  Skip: node_modules, .git,  │
│    dist, build, coverage,    │
│    vendor, .next, out, etc.  │
│  Skip: images, media, bins   │
│  Max file size: 2MB          │
│  Output: ScannedFile[]       │
└──────────┬───────────────────┘
           │
           ▼
┌─── Indexer (per file) ───────┐
│  1. Read file text           │
│  2. Compute SHA-256 hash     │
│  3. Check DB for existing    │
│     hash → skip if same      │
│  4. Chunk file (80-line      │
│     windows, 15-line overlap)│
│  5. Store FileRecord +       │
│     ChunkRecords in IndexedDB│
└──────────┬───────────────────┘
           │
           ▼
┌─── Stats Computation ────────┐
│  Count files, chunks, langs  │
│  Find largest files          │
│  Calculate percentages       │
│  Return RepoStats            │
└──────────┬───────────────────┘
           │
           ▼
    Dashboard renders
```

---

## 6. QVAC SDK Integration Points

The app wraps the QVAC SDK behind `src/core/qvac/provider.ts`. This abstraction allows the MVP to run without the native QVAC runtime while keeping the integration seams clean.

### Current MVP (Stubs)
| Capability | Status | Notes |
|-----------|--------|-------|
| Text Embeddings | 🔲 Placeholder | Ready for `embed()` from `@qvac/sdk` |
| Text Generation | 🔲 Placeholder | Ready for `completion()` from `@qvac/sdk` |
| RAG Pipeline | 🔲 Placeholder | Ready for `ragChunk/ragIngest/ragSearch` |
| Transcription | 🔲 Planned | Voice-to-code queries |
| Delegated Inference | 🔲 Planned | P2P offloading to more powerful peers |

### Future Integration (Post-MVP)
```typescript
import { loadModel, embed, completion, GTE_LARGE_FP16, LLAMA_3_2_1B_INST_Q4_0 } from '@qvac/sdk';

// Load embedding model locally
const embeddingModelId = await loadModel({
  modelSrc: GTE_LARGE_FP16,
  modelType: 'embeddings',
  modelConfig: { gpuLayers: 99, device: 'gpu' },
});

// Generate embeddings for code chunks
const { embedding } = await embed({
  modelId: embeddingModelId,
  text: chunkContent,
});

// Load LLM for code chat
const llmModelId = await loadModel({
  modelSrc: LLAMA_3_2_1B_INST_Q4_0,
  modelType: 'llm',
});

// Stream a completion
const result = completion({
  modelId: llmModelId,
  history: [{ role: 'user', content: 'Explain this function...' }],
  stream: true,
});
for await (const token of result.tokenStream) {
  process.stdout.write(token);
}
```

---

## 7. Incremental Reindexing Strategy

```
File changed on disk?
        │
   ┌────┴────┐
   │ Compute │
   │ SHA-256 │
   └────┬────┘
        │
   ┌────┴────────────┐
   │ Compare with DB  │
   │ stored hash      │
   └────┬─────┬──────┘
        │     │
    Same│     │Different
        │     │
   ┌────┴──┐ ┌┴──────────┐
   │ Skip  │ │ Delete old │
   │       │ │ chunks,    │
   │       │ │ re-chunk,  │
   │       │ │ re-store   │
   └───────┘ └────────────┘
```

---

## 8. Development Workflow

### Getting Started
```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Type checking
npx tsc --noEmit

# Build for production
npm run build
```

### Adding a New Feature
1. Define types in `src/types/index.ts`
2. Implement core logic in `src/core/`
3. Add state to `src/store/useAppStore.ts`
4. Build UI components in `src/components/`
5. Wire up in `App.tsx` or `MainContent.tsx`

### Adding QVAC Capabilities
1. Update `src/core/qvac/provider.ts` with the new SDK method
2. Add the corresponding state fields to the Zustand store
3. Create UI components that consume the new capability
4. Test with a QVAC-compatible runtime (Bare, Electron)

---

## 9. Security & Privacy Model

| Aspect | Guarantee |
|--------|-----------|
| **Data at rest** | IndexedDB in browser sandbox. No filesystem writes beyond browser storage. |
| **Data in transit** | Zero network requests. All processing on-device. |
| **Code access** | Read-only via File System Access API. App cannot modify source files. |
| **AI inference** | QVAC runs models locally. No cloud API calls. |
| **Telemetry** | None. Zero analytics, tracking, or reporting. |

---

## 10. Roadmap

### ✅ MVP (Current)
- [x] App shell with premium dark UI
- [x] Folder import via File System Access API
- [x] Recursive scanning with smart ignore patterns
- [x] Line-based code chunking
- [x] IndexedDB storage with incremental reindexing
- [x] Repository health dashboard
- [x] QVAC SDK abstraction layer

### 🔲 Phase 2 — Intelligence
- [ ] QVAC local embeddings for all code chunks
- [ ] Semantic code search (vector similarity)
- [ ] Code explanation via local LLM
- [ ] RAG-powered code Q&A

### 🔲 Phase 3 — Collaboration
- [ ] P2P model sharing via QVAC delegated inference
- [ ] Multi-repo workspace support
- [ ] Code review suggestions
- [ ] Voice-to-code queries via QVAC transcription
