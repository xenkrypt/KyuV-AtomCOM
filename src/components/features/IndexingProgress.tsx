import { Loader2 } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

const phaseLabels: Record<string, string> = {
  scanning: 'Scanning repository…',
  reading: 'Parsing source files…',
  chunking: 'Chunking code blocks…',
  storing: 'Storing vectors locally…',
  complete: 'Indexing complete!',
  error: 'Indexing error',
};

export function IndexingProgress() {
  const { indexingProgress } = useAppStore();

  if (!indexingProgress) return null;

  const { phase, current, total, message } = indexingProgress;
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
  const phaseText = phaseLabels[phase] ?? 'Processing…';

  return (
    <div className="flex items-center justify-center flex-1 px-4 animate-fade-in">
      <div className="relative w-full max-w-lg">
        {/* Pulse glow behind the card */}
        <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-accent/20 to-qvac/20 animate-pulse-glow blur-sm" />

        {/* Card */}
        <div className="relative flex flex-col bg-surface-1 border border-border rounded-2xl p-8 shadow-2xl backdrop-blur-sm">
          {/* ── Spinner + phase text ── */}
          <div className="flex items-center gap-3 mb-6">
            <Loader2 className="w-6 h-6 text-accent animate-spin" />
            <span className="text-sm font-semibold text-text-primary">{phaseText}</span>
          </div>

          {/* ── Progress bar ── */}
          <div className="w-full h-2 rounded-full bg-surface-3 overflow-hidden mb-3">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300 ease-out"
              style={{ width: `${percentage}%` }}
            />
          </div>

          {/* ── Counter ── */}
          <div className="flex items-center justify-between text-xs text-text-secondary mb-5">
            <span>
              {message}
            </span>
            <span className="text-accent font-semibold">{percentage}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
