import {
  FileCode2,
  Database,
  Hash,
  HardDrive,
  CheckCircle2,
} from 'lucide-react';
import type { RepoStats } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { LANGUAGE_COLORS } from '../../core/scanner/languages';

/* ── Stat card config ── */
interface StatCardDef {
  label: string;
  icon: React.ElementType;
  getValue: (s: RepoStats) => string;
  colorClass: string;
  bgClass: string;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const statCards: StatCardDef[] = [
  {
    label: 'Total Files',
    icon: FileCode2,
    getValue: (s) => s.totalFiles.toLocaleString(),
    colorClass: 'text-info',
    bgClass: 'bg-info/15',
  },
  {
    label: 'Code Chunks',
    icon: Database,
    getValue: (s) => s.totalChunks.toLocaleString(),
    colorClass: 'text-qvac',
    bgClass: 'bg-qvac/15',
  },
  {
    label: 'Languages',
    icon: Hash,
    getValue: (s) => s.languages.length.toString(),
    colorClass: 'text-pink-400',
    bgClass: 'bg-pink-400/15',
  },
  {
    label: 'Total Size',
    icon: HardDrive,
    getValue: (s) => formatBytes(s.totalSize),
    colorClass: 'text-warning',
    bgClass: 'bg-warning/15',
  },
];

export function RepoStatsView() {
  const repoStats = useAppStore((s) => s.repoStats);
  const repoName = useAppStore((s) => s.repoName);

  if (!repoStats) return null;

  const topLanguages = repoStats.languages.slice(0, 5);
  const maxLangCount = topLanguages.length > 0 ? topLanguages[0].count : 1;

  return (
    <div className="flex-1 overflow-y-auto p-6 animate-slide-up">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* ── Header ── */}
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            {repoName}
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-bg text-accent text-xs font-semibold">
            <CheckCircle2 className="w-3 h-3" />
            Indexed
          </span>
        </div>

        {/* ── Stat cards grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="flex items-center gap-4 bg-surface-1 border border-border rounded-xl p-6 transition-all duration-200 hover:border-border hover:bg-surface-2/50"
            >
              <div className={`flex items-center justify-center w-11 h-11 rounded-xl ${card.bgClass}`}>
                <card.icon className={`w-5 h-5 ${card.colorClass}`} />
              </div>
              <div className="flex flex-col">
                <span className="text-text-secondary text-sm">{card.label}</span>
                <span className="text-3xl font-bold tracking-tight text-text-primary">
                  {card.getValue(repoStats)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* ── Language Distribution ── */}
        {topLanguages.length > 0 && (
          <div className="bg-surface-1 border border-border rounded-xl p-6">
            <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">
              Language Distribution
            </h2>
            <div className="space-y-3">
              {topLanguages.map((lang) => {
                const color = LANGUAGE_COLORS[lang.name] || '#6b7280';
                return (
                <div key={lang.name} className="flex items-center gap-3">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm text-text-primary w-28 shrink-0 truncate">
                    {lang.name}
                  </span>
                  <span className="text-xs text-text-muted w-10 shrink-0 text-right font-mono">
                    {lang.count}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-surface-3 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${(lang.count / maxLangCount) * 100}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                  <span className="text-xs text-text-muted w-10 shrink-0 text-right font-mono">
                    {lang.percentage}%
                  </span>
                </div>
              )})}
            </div>
          </div>
        )}

        {/* ── Largest Files ── */}
        {repoStats.largestFiles.length > 0 && (
          <div className="bg-surface-1 border border-border rounded-xl p-6">
            <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-4">
              Largest Files
            </h2>
            <div className="space-y-2">
              {repoStats.largestFiles.map((file, i) => (
                <div
                  key={file.path}
                  className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-surface-2/50 transition-colors duration-150"
                >
                  <span className="text-sm font-mono text-text-secondary truncate mr-4">
                    <span className="text-text-muted mr-2">{i + 1}.</span>
                    {file.path}
                  </span>
                  <span className="text-xs font-mono text-text-muted whitespace-nowrap">
                    {formatBytes(file.size)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
