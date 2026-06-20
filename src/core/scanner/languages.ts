/**
 * @fileoverview Language detection and color mapping for KyuV AtomCOM.
 *
 * Maps file extensions (with leading dot) to human-readable language
 * names and assigns a branded hex colour per language for UI charts.
 */

// ─── Extension → Language Map ───────────────────────────────────────────────

/**
 * File extension (with leading dot, lower-case) → language name.
 * Covers the most common web, systems, scripting, and data languages.
 */
const EXTENSION_MAP: Record<string, string> = {
  // TypeScript / JavaScript
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript React',
  '.js': 'JavaScript',
  '.jsx': 'JavaScript React',
  '.mjs': 'JavaScript',
  '.cjs': 'JavaScript',

  // Systems
  '.rs': 'Rust',
  '.go': 'Go',
  '.c': 'C',
  '.cpp': 'C++',
  '.cc': 'C++',
  '.cxx': 'C++',
  '.h': 'C Header',
  '.hpp': 'C++ Header',

  // JVM / Mobile
  '.java': 'Java',
  '.kt': 'Kotlin',
  '.kts': 'Kotlin',
  '.dart': 'Dart',
  '.swift': 'Swift',

  // Scripting
  '.py': 'Python',
  '.rb': 'Ruby',
  '.php': 'PHP',
  '.sh': 'Shell',
  '.bash': 'Shell',
  '.zsh': 'Shell',
  '.bat': 'Batch',
  '.ps1': 'PowerShell',

  // Web / Markup
  '.html': 'HTML',
  '.htm': 'HTML',
  '.css': 'CSS',
  '.scss': 'SCSS',
  '.sass': 'SCSS',
  '.less': 'LESS',
  '.vue': 'Vue',
  '.svelte': 'Svelte',

  // Data / Config
  '.json': 'JSON',
  '.jsonc': 'JSON',
  '.yaml': 'YAML',
  '.yml': 'YAML',
  '.toml': 'TOML',
  '.xml': 'XML',
  '.svg': 'SVG',
  '.graphql': 'GraphQL',
  '.gql': 'GraphQL',

  // Docs
  '.md': 'Markdown',
  '.mdx': 'Markdown',
  '.txt': 'Text',

  // Database
  '.sql': 'SQL',

  // Other
  '.cs': 'C#',
  '.r': 'R',
  '.lua': 'Lua',
  '.ex': 'Elixir',
  '.exs': 'Elixir',
  '.erl': 'Erlang',
  '.hs': 'Haskell',
  '.scala': 'Scala',
  '.clj': 'Clojure',
  '.dockerfile': 'Dockerfile',
  '.tf': 'Terraform',
  '.proto': 'Protobuf',
};

/**
 * Resolve a file extension to its language name.
 *
 * @param extension - The file extension **with** leading dot (e.g. `.ts`).
 *                    Case-insensitive.
 * @returns The human-readable language name, or `'Text'` for unknown extensions.
 *
 * @example
 * ```ts
 * getLanguage('.tsx'); // → 'TypeScript React'
 * getLanguage('.RS');  // → 'Rust'
 * getLanguage('.foo'); // → 'Text'
 * ```
 */
export function getLanguage(extension: string): string {
  return EXTENSION_MAP[extension.toLowerCase()] ?? 'Text';
}

// ─── Language → Colour Map ──────────────────────────────────────────────────

/**
 * Hex colours per language, loosely matching GitHub / editor conventions.
 * Used by the dashboard charts and file-tree badges.
 */
export const LANGUAGE_COLORS: Record<string, string> = {
  'TypeScript': '#3178c6',
  'TypeScript React': '#3178c6',
  'JavaScript': '#f7df1e',
  'JavaScript React': '#f7df1e',
  'Python': '#3572a5',
  'Rust': '#dea584',
  'Go': '#00add8',
  'C': '#555555',
  'C++': '#f34b7d',
  'C Header': '#555555',
  'C++ Header': '#f34b7d',
  'C#': '#239120',
  'Java': '#b07219',
  'Kotlin': '#A97BFF',
  'Dart': '#00b4ab',
  'Swift': '#FA7343',
  'Ruby': '#701516',
  'PHP': '#4F5D95',
  'Shell': '#89e051',
  'Batch': '#C1F12E',
  'PowerShell': '#012456',
  'HTML': '#e34c26',
  'CSS': '#563d7c',
  'SCSS': '#c6538c',
  'LESS': '#1d365d',
  'Vue': '#41b883',
  'Svelte': '#ff3e00',
  'JSON': '#8bc34a',
  'YAML': '#cb171e',
  'TOML': '#9c4221',
  'XML': '#0060ac',
  'SVG': '#ff9900',
  'GraphQL': '#e535ab',
  'Markdown': '#083fa1',
  'SQL': '#e38c00',
  'R': '#198CE7',
  'Lua': '#000080',
  'Elixir': '#6e4a7e',
  'Erlang': '#B83998',
  'Haskell': '#5e5086',
  'Scala': '#c22d40',
  'Clojure': '#db5855',
  'Dockerfile': '#384d54',
  'Terraform': '#7B42BC',
  'Protobuf': '#7AC143',
  'Text': '#6b7280',
};
