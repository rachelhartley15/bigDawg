export type NavTab = 'today' | 'routines' | 'benchmarks' | 'fueling' | 'sync';

interface NavShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  sessionCount: number;
  routineCount: number;
  children: React.ReactNode;
}

const TABS: Array<{ id: NavTab; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'routines', label: 'Routines' },
  { id: 'benchmarks', label: 'Benchmarks' },
  { id: 'fueling', label: 'Fueling' },
  { id: 'sync', label: 'Sync' },
];

export function NavShell({
  activeTab,
  onSelectTab,
  sessionCount,
  routineCount,
  children,
}: NavShellProps) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, sans-serif' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1rem',
          borderBottom: '1px solid #d1d5db',
        }}
      >
        <strong>bigDawg</strong>
        <span style={{ fontSize: '0.875rem', opacity: 0.75 }}>
          {routineCount} routines · {sessionCount} sessions
        </span>
      </header>

      <nav
        aria-label="Primary PWA Navigation"
        style={{
          display: 'flex',
          gap: '0.5rem',
          padding: '0.5rem 1rem',
          borderBottom: '1px solid #e5e7eb',
          overflowX: 'auto',
        }}
      >
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              style={{
                padding: '0.4rem 0.75rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                background: active ? '#0f172a' : 'transparent',
                color: active ? '#ffffff' : 'inherit',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <main style={{ flex: 1, padding: '1rem' }}>{children}</main>
    </div>
  );
}