import {
  FolderUp,
  Lock,
  Network,
  ShieldCheck,
} from 'lucide-react';

interface EmptyStateProps {
  onImport: () => void;
}

const featurePills = [
  { label: '100% Local', Icon: Lock },
  { label: 'P2P Ready', Icon: Network },
  { label: 'Privacy First', Icon: ShieldCheck },
] as const;

export function EmptyState({ onImport }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 animate-fade-in select-none px-4">
      {/* ── Gradient-bordered icon circle ── */}
      <div className="relative mb-8">
        {/* Outer glow ring */}
        <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-accent via-qvac to-accent opacity-30 blur-lg" />
        {/* Gradient border */}
        <div className="relative flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-accent to-qvac p-[2px]">
          <div className="flex items-center justify-center w-full h-full rounded-full bg-surface-0">
            <FolderUp className="w-10 h-10 text-accent" />
          </div>
        </div>
      </div>

      {/* ── Heading ── */}
      <h1 className="text-3xl font-bold tracking-tight text-text-primary mb-3">
        Import Local Repository
      </h1>
      <p className="text-text-secondary text-center max-w-md leading-relaxed mb-8">
        Select a local code folder to begin indexing. All data stays on your device.
        <br />
        <span className="text-qvac">Powered by QVAC edge intelligence.</span>
      </p>

      {/* ── CTA Button ── */}
      <button
        onClick={onImport}
        className="
          group flex items-center gap-2.5 px-7 py-3 rounded-xl
          bg-accent text-surface-0 font-semibold text-sm
          shadow-lg shadow-accent/20
          transition-all duration-200
          hover:scale-105 hover:shadow-xl hover:shadow-accent/30
          active:scale-[0.98]
          cursor-pointer
        "
      >
        <FolderUp className="w-5 h-5 transition-transform duration-200 group-hover:-translate-y-0.5" />
        Select Folder
      </button>

      {/* ── Feature pills ── */}
      <div className="flex items-center gap-3 mt-8">
        {featurePills.map(({ label, Icon }) => (
          <div
            key={label}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-1 border border-border text-xs text-text-secondary"
          >
            <Icon className="w-3 h-3 text-text-muted" />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
