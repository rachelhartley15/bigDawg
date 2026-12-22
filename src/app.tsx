import { APP_CONSTANTS } from './core/constants';

export default function App() {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '1.5rem' }}>
      <h1>{APP_CONSTANTS.appName}</h1>
      <p>PWA scaffold initialized. Calendar target: {APP_CONSTANTS.calendarTitle}</p>
    </main>
  );
}