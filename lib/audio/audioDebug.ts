/**
 * Tampon de logs audio pour diagnostic sur appareil (sans Mac/Console.app).
 * Gardé en mémoire, limité en taille. Utilisé par l'écran Tajwid pour afficher
 * les événements lock screen / audio mode.
 */

export type AudioLogLevel = 'log' | 'warn' | 'error';

export interface AudioLogEntry {
  ts: number;
  level: AudioLogLevel;
  message: string;
}

const MAX_ENTRIES = 200;
const entries: AudioLogEntry[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function pushAudioLog(level: AudioLogLevel, ...args: unknown[]): void {
  const message = args
    .map((a) => {
      if (typeof a === 'string') return a;
      try {
        return JSON.stringify(a);
      } catch {
        return String(a);
      }
    })
    .join(' ');
  entries.push({ ts: Date.now(), level, message });
  if (entries.length > MAX_ENTRIES) entries.splice(0, entries.length - MAX_ENTRIES);
  emit();
}

export function audioLog(...args: unknown[]): void {
  console.log(...args);
  pushAudioLog('log', ...args);
}

export function audioWarn(...args: unknown[]): void {
  console.warn(...args);
  pushAudioLog('warn', ...args);
}

export function audioError(...args: unknown[]): void {
  console.error(...args);
  pushAudioLog('error', ...args);
}

export function getAudioLogs(): AudioLogEntry[] {
  return entries.slice();
}

export function clearAudioLogs(): void {
  entries.length = 0;
  emit();
}

export function subscribeAudioLogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function formatAudioLogs(): string {
  return entries
    .map((e) => {
      const t = new Date(e.ts).toISOString().slice(11, 23);
      const lvl = e.level === 'log' ? 'I' : e.level === 'warn' ? 'W' : 'E';
      return `${t} ${lvl} ${e.message}`;
    })
    .join('\n');
}
