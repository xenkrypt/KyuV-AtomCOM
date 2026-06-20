import { useState } from 'react';
import {
  FolderGit2,
  Search,
  Settings,
  ShieldCheck,
  BrainCircuit,
  Atom,
} from 'lucide-react';

type NavItem = {
  id: string;
  label: string;
  icon: React.ElementType;
};

const navItems: NavItem[] = [
  { id: 'repository', label: 'Repository', icon: FolderGit2 },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const [activeNav, setActiveNav] = useState('repository');

  return (
    <aside className="flex flex-col w-72 h-full bg-surface-1 border-r border-border shrink-0 select-none">
      {/* ── Logo ── */}
      <div className="flex items-center gap-3 px-5 h-14 border-b border-border shrink-0">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-accent-bg">
          <Atom className="w-5 h-5 text-accent" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-bold tracking-tight text-text-primary">KyuV</span>
          <span className="text-lg font-semibold tracking-tight text-accent">AtomCOM</span>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex flex-col gap-1 px-3 pt-4 flex-1">
        <span className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-widest text-text-muted">
          Navigate
        </span>
        {navItems.map((item) => {
          const isActive = item.id === activeNav;
          return (
            <button
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              className={`
                group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium
                transition-all duration-200 cursor-pointer
                ${
                  isActive
                    ? 'bg-accent-bg text-accent'
                    : 'text-text-secondary hover:bg-surface-2 hover:text-text-primary'
                }
              `}
            >
              <item.icon
                className={`w-[18px] h-[18px] shrink-0 transition-colors duration-200 ${
                  isActive ? 'text-accent' : 'text-text-muted group-hover:text-text-secondary'
                }`}
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* ── Bottom badges ── */}
      <div className="flex flex-col gap-2 px-3 pb-4 mt-auto">
        <div className="border-t border-border-subtle mb-2" />

        {/* Local Only badge */}
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-accent-bg/40 border border-accent-bg">
          <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-accent">Local Only</span>
            <span className="text-[10px] text-text-muted leading-tight">All data stays on device</span>
          </div>
        </div>

        {/* QVAC-Powered badge */}
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-qvac-bg/40 border border-qvac-bg">
          <BrainCircuit className="w-4 h-4 text-qvac shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-qvac">QVAC-Powered</span>
            <span className="text-[10px] text-text-muted leading-tight">Edge intelligence engine</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
