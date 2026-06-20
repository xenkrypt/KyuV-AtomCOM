import { useAppStore } from '../../store/useAppStore';

export function Topbar() {
  const { isRepoLoaded, repoName, qvacStatus } = useAppStore();

  const isReady = qvacStatus === 'ready';

  return (
    <header className="flex items-center justify-between px-6 h-14 bg-surface-0 border-b border-border shrink-0">
      {/* ── Breadcrumb ── */}
      <div className="flex items-center gap-1.5 text-sm">
        <span className="text-text-muted">Workspace</span>
        <span className="text-text-muted">/</span>
        <span className="text-text-secondary font-medium">
          {isRepoLoaded ? repoName : 'Repository'}
        </span>
      </div>

      {/* ── QVAC Engine Status ── */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-1 border border-border text-xs font-medium text-text-secondary">
        <span
          className={`relative flex h-2 w-2`}
        >
          {isReady && (
            <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-50 animate-ping" />
          )}
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${
              isReady ? 'bg-accent' : 'bg-text-muted'
            }`}
          />
        </span>
        <span>
          QVAC Engine: <span className={isReady ? 'text-accent' : 'text-text-muted'}>{isReady ? 'Ready' : 'Idle'}</span>
        </span>
      </div>
    </header>
  );
}
