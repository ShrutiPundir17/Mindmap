// What is sent when something breaks. Error messages are left out on purpose:
// they can repeat what someone typed. The database checks the same limits.
export interface ErrorReport {
  kind: string;
  page: string;
  place: string;
  version: string;
}

const PAGES = ['/', '/chat', '/mood', '/habits', '/support', '/emergency', '/profile', '/privacy'];
const MOST_PER_VISIT = 10;
const sent = new Set<string>();

// Returns null for repeats, and for errors from outside the app, such as
// browser extensions.
export function toReport(error: unknown, code?: string): ErrorReport | null {
  if (!(error instanceof Error)) return null;
  const place = /\/assets\/([\w-]+\.js:\d+:\d+)/.exec(error.stack ?? '')?.[1];
  if (!place) return null;
  const page = window.location.pathname;
  const report = {
    kind: (code ? `Database_${code}` : error.name).replace(/\W/g, '').slice(0, 40) || 'Error',
    page: PAGES.includes(page) ? page : '/other',
    place,
    version: __APP_VERSION__,
  };
  const key = JSON.stringify(report);
  if (sent.has(key) || sent.size >= MOST_PER_VISIT) return null;
  sent.add(key);
  return report;
}
