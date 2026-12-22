import { useEffect, useState } from 'react';
import { APP_CONSTANTS } from './core/constants';
import type { RoutineTemplate, WorkoutSession } from './core/models';
import { bigDawgDb } from './core/storage/indexedDb';
import { NavShell, type NavTab } from './features/NavShell';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [routines, setRoutines] = useState<RoutineTemplate[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('Loading local database...');

  useEffect(() => {
    let cancelled = false;
    Promise.all([bigDawgDb.listSessions(), bigDawgDb.listRoutines()])
      .then(([loadedSessions, loadedRoutines]) => {
        if (cancelled) return;
        setSessions(loadedSessions);
        setRoutines(loadedRoutines);
        setStatusMessage('IndexedDB ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStatusMessage(err instanceof Error ? err.message : 'Storage unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleExportBackup = async () => {
    const json = await bigDawgDb.exportSafeBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bigdawg-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <NavShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      sessionCount={sessions.length}
      routineCount={routines.length}
    >
      <section>
        <h2>{activeTab.toUpperCase()}</h2>
        <p>{statusMessage} · Calendar: {APP_CONSTANTS.calendarTitle}</p>
        <button type="button" onClick={handleExportBackup}>
          Export Safe JSON Backup
        </button>
      </section>
    </NavShell>
  );
}