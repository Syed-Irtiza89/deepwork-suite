import type { AmbientKind } from './audio';

export type SessionMode = 'focus' | 'shortBreak' | 'longBreak';

export type Task = {
  id: string;
  title: string;
  tags: string[];
  done: boolean;
};

export type HistoryEntry = {
  id: string;
  date: string;
  mode: SessionMode;
  minutes: number;
  taskId: string | null;
};

export type Settings = {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  notifyOnComplete: boolean;
  showTimeInTitle: boolean;
  ambientKind: AmbientKind;
  ambientVolume: number;
};

export type PersistedState = {
  settings: Settings;
  tasks: Task[];
  history: HistoryEntry[];
  activeTaskId: string | null;
  completedFocuses: number;
  streak: number;
};

export const STORAGE_KEY = 'deepwork.v1';

export const DEFAULT_SETTINGS: Settings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  notifyOnComplete: false,
  showTimeInTitle: true,
  ambientKind: 'silence',
  ambientVolume: 0.4,
};

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftDate(key: string, days: number): string {
  const parts = key.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return todayKey(dt);
}

export function computeStreak(history: HistoryEntry[]): number {
  const days = new Set(
    history.filter((entry) => entry.mode === 'focus').map((entry) => entry.date),
  );
  const today = todayKey();
  let cursor = days.has(today) ? today : shiftDate(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

export function minutesForMode(mode: SessionMode, settings: Settings): number {
  if (mode === 'focus') return settings.focusMinutes;
  if (mode === 'shortBreak') return settings.shortBreakMinutes;
  return settings.longBreakMinutes;
}

export function formatMs(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function seedTasks(): Task[] {
  return [
    {
      id: 'seed-task-1',
      title: 'Morning pages — three longhand sheets',
      tags: ['writing', 'ritual'],
      done: false,
    },
    {
      id: 'seed-task-2',
      title: 'Shape the architecture notes',
      tags: ['code', 'deep'],
      done: false,
    },
    {
      id: 'seed-task-3',
      title: 'Read one chapter without a screen',
      tags: ['reading'],
      done: false,
    },
    {
      id: 'seed-task-4',
      title: 'Walk after the long pause',
      tags: ['body'],
      done: true,
    },
  ];
}

function seedHistory(): HistoryEntry[] {
  const entries: HistoryEntry[] = [];
  const today = todayKey();
  const focusSessions = [2, 3, 1, 4, 2, 3, 2];
  const taskIds = [
    'seed-task-1',
    'seed-task-2',
    'seed-task-3',
    'seed-task-2',
    'seed-task-1',
    'seed-task-3',
    'seed-task-2',
  ];

  for (let i = 6; i >= 0; i--) {
    const date = shiftDate(today, -i);
    const index = 6 - i;
    const sessions = focusSessions[index] ?? 2;
    const taskId = taskIds[index] ?? null;
    for (let s = 0; s < sessions; s++) {
      entries.push({
        id: `seed-${date}-f${s}`,
        date,
        mode: 'focus',
        minutes: 25,
        taskId,
      });
      const isLong = (s + 1) % 4 === 0;
      entries.push({
        id: `seed-${date}-b${s}`,
        date,
        mode: isLong ? 'longBreak' : 'shortBreak',
        minutes: isLong ? 15 : 5,
        taskId: null,
      });
    }
  }
  return entries;
}

export function createSeedState(): PersistedState {
  const tasks = seedTasks();
  const history = seedHistory();
  return {
    settings: { ...DEFAULT_SETTINGS },
    tasks,
    history,
    activeTaskId: tasks[1]?.id ?? null,
    completedFocuses: 2,
    streak: computeStreak(history),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function parseAmbient(value: unknown): AmbientKind {
  if (value === 'rain' || value === 'forest' || value === 'cafe' || value === 'silence') {
    return value;
  }
  return 'silence';
}

function parseMode(value: unknown): SessionMode {
  if (value === 'focus' || value === 'shortBreak' || value === 'longBreak') {
    return value;
  }
  return 'focus';
}

function parseTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return seedTasks();
  const tasks: Task[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = asString(item.id, '');
    const title = asString(item.title, '');
    if (!id || !title) continue;
    const tags = Array.isArray(item.tags)
      ? item.tags.filter((tag): tag is string => typeof tag === 'string')
      : [];
    tasks.push({ id, title, tags, done: asBoolean(item.done, false) });
  }
  return tasks.length > 0 ? tasks : seedTasks();
}

function parseHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return seedHistory();
  const history: HistoryEntry[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = asString(item.id, '');
    const date = asString(item.date, '');
    if (!id || !date) continue;
    history.push({
      id,
      date,
      mode: parseMode(item.mode),
      minutes: asNumber(item.minutes, 25),
      taskId: typeof item.taskId === 'string' ? item.taskId : null,
    });
  }
  return history;
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return createSeedState();
    const settingsRaw = isRecord(parsed.settings) ? parsed.settings : {};
    const settings: Settings = {
      focusMinutes: Math.max(1, asNumber(settingsRaw.focusMinutes, 25)),
      shortBreakMinutes: Math.max(1, asNumber(settingsRaw.shortBreakMinutes, 5)),
      longBreakMinutes: Math.max(1, asNumber(settingsRaw.longBreakMinutes, 15)),
      notifyOnComplete: asBoolean(settingsRaw.notifyOnComplete, false),
      showTimeInTitle: asBoolean(settingsRaw.showTimeInTitle, true),
      ambientKind: parseAmbient(settingsRaw.ambientKind),
      ambientVolume: Math.max(0, Math.min(1, asNumber(settingsRaw.ambientVolume, 0.4))),
    };
    const history = parseHistory(parsed.history);
    return {
      settings,
      tasks: parseTasks(parsed.tasks),
      history,
      activeTaskId: typeof parsed.activeTaskId === 'string' ? parsed.activeTaskId : null,
      completedFocuses: Math.max(0, asNumber(parsed.completedFocuses, 0)),
      streak: computeStreak(history),
    };
  } catch {
    return createSeedState();
  }
}

export function saveState(state: PersistedState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
