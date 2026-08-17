import { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Clock, Flame, Leaf } from 'lucide-react';
import type { AmbientKind } from './audio';
import Ambient from './components/Ambient';
import Analytics from './components/Analytics';
import Tasks from './components/Tasks';
import Timer from './components/Timer';
import {
  computeStreak,
  formatMs,
  loadState,
  minutesForMode,
  saveState,
  todayKey,
} from './storage';
import type { HistoryEntry, PersistedState, SessionMode, Settings, Task } from './storage';

export default function App() {
  const [data, setData] = useState<PersistedState>(() => loadState());
  const [mode, setMode] = useState<SessionMode>('focus');
  const [running, setRunning] = useState(false);
  const initialMs = minutesForMode('focus', data.settings) * 60_000;
  const [remainingMs, setRemainingMs] = useState(initialMs);
  const [totalMs, setTotalMs] = useState(initialMs);

  const dataRef = useRef(data);
  const modeRef = useRef(mode);
  const completingRef = useRef(false);
  dataRef.current = data;
  modeRef.current = mode;

  useEffect(() => {
    saveState(data);
  }, [data]);

  useEffect(() => {
    if (!data.settings.showTimeInTitle) {
      document.title = 'DeepWork | Focus & Productivity Suite';
      return;
    }
    const prefix = running ? `${formatMs(remainingMs)} · ` : '';
    document.title = `${prefix}DeepWork`;
    return () => {
      document.title = 'DeepWork | Focus & Productivity Suite';
    };
  }, [data.settings.showTimeInTitle, remainingMs, running]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingMs((prev) => Math.max(0, prev - 250));
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running || remainingMs > 0) return;
    if (completingRef.current) return;
    completingRef.current = true;
    setRunning(false);

    const prev = dataRef.current;
    const currentMode = modeRef.current;
    const minutes = minutesForMode(currentMode, prev.settings);
    const entry: HistoryEntry = {
      id: crypto.randomUUID(),
      date: todayKey(),
      mode: currentMode,
      minutes,
      taskId: currentMode === 'focus' ? prev.activeTaskId : null,
    };
    const completedFocuses =
      currentMode === 'focus' ? prev.completedFocuses + 1 : prev.completedFocuses;
    const history = [...prev.history, entry];
    setData({
      ...prev,
      history,
      completedFocuses,
      streak: computeStreak(history),
    });

    if (
      prev.settings.notifyOnComplete &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      const task = prev.tasks.find((item) => item.id === prev.activeTaskId);
      const title = currentMode === 'focus' ? 'Focus complete' : 'Pause complete';
      const body =
        currentMode === 'focus'
          ? `${minutes} minutes on ${task?.title ?? 'open attention'}. A pause is waiting.`
          : `Rest is over. ${minutes} minutes of still air.`;
      new Notification(title, { body });
    }

    const nextMode: SessionMode =
      currentMode === 'focus'
        ? completedFocuses % 4 === 0
          ? 'longBreak'
          : 'shortBreak'
        : 'focus';
    setMode(nextMode);
    const ms = minutesForMode(nextMode, prev.settings) * 60_000;
    setTotalMs(ms);
    setRemainingMs(ms);
  }, [remainingMs, running]);

  function applyDuration(nextMode: SessionMode, settings: Settings) {
    const ms = minutesForMode(nextMode, settings) * 60_000;
    setTotalMs(ms);
    setRemainingMs(ms);
  }

  function start() {
    completingRef.current = false;
    if (remainingMs <= 0) applyDuration(mode, data.settings);
    setRunning(true);
  }

  function pause() {
    setRunning(false);
  }

  function reset() {
    setRunning(false);
    completingRef.current = false;
    applyDuration(mode, data.settings);
  }

  function changeMode(next: SessionMode) {
    setRunning(false);
    completingRef.current = false;
    setMode(next);
    applyDuration(next, data.settings);
  }

  function patchSettings(partial: Partial<Settings>) {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
  }

  function changeFocusMinutes(value: number) {
    patchSettings({ focusMinutes: value });
    if (!running && mode === 'focus') applyDuration('focus', { ...data.settings, focusMinutes: value });
  }

  function changeShortBreakMinutes(value: number) {
    patchSettings({ shortBreakMinutes: value });
    if (!running && mode === 'shortBreak') {
      applyDuration('shortBreak', { ...data.settings, shortBreakMinutes: value });
    }
  }

  function changeLongBreakMinutes(value: number) {
    patchSettings({ longBreakMinutes: value });
    if (!running && mode === 'longBreak') {
      applyDuration('longBreak', { ...data.settings, longBreakMinutes: value });
    }
  }

  function addTask(title: string, tags: string[]) {
    const task: Task = { id: crypto.randomUUID(), title, tags, done: false };
    setData((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
  }

  function selectTask(id: string) {
    setData((prev) => ({
      ...prev,
      activeTaskId: prev.activeTaskId === id ? null : id,
    }));
  }

  function toggleDone(id: string) {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    }));
  }

  function removeTask(id: string) {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== id),
      activeTaskId: prev.activeTaskId === id ? null : prev.activeTaskId,
    }));
  }

  function onKindChange(kind: AmbientKind) {
    patchSettings({ ambientKind: kind });
  }

  function onVolumeChange(volume: number) {
    patchSettings({ ambientVolume: volume });
  }

  async function toggleNotify() {
    if (data.settings.notifyOnComplete) {
      patchSettings({ notifyOnComplete: false });
      return;
    }
    if (typeof Notification === 'undefined') return;
    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    patchSettings({ notifyOnComplete: permission === 'granted' });
  }

  const activeTask = data.tasks.find((task) => task.id === data.activeTaskId) ?? null;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-sand text-ink">
      <div className="grain" />
      <div className="pointer-events-none absolute -left-20 top-8 h-72 w-72 rounded-full bg-sage/45 blur-3xl" />
      <div className="pointer-events-none absolute top-52 right-0 h-80 w-80 rounded-full bg-moss/20 blur-3xl" />

      <header className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 pt-10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-moss">
            <Leaf size={18} strokeWidth={1.6} />
            <span className="text-[11px] tracking-[0.32em] uppercase">DeepWork</span>
          </div>
          <h1 className="font-display mt-2 text-4xl italic text-ink sm:text-5xl">Hours, held gently.</h1>
          <p className="mt-2 max-w-md text-sm text-ink-soft">
            A still room for timed focus — not a race against a tomato.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm text-sand">
            <Flame size={16} strokeWidth={1.75} />
            {data.streak} day streak
          </span>
          <button
            type="button"
            onClick={() => void toggleNotify()}
            className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm ring-1 ring-ink/10"
            aria-pressed={data.settings.notifyOnComplete}
          >
            {data.settings.notifyOnComplete ? <Bell size={16} /> : <BellOff size={16} />}
            {data.settings.notifyOnComplete ? 'Notify on' : 'Notify off'}
          </button>
          <button
            type="button"
            onClick={() => patchSettings({ showTimeInTitle: !data.settings.showTimeInTitle })}
            className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm ring-1 ring-ink/10"
            aria-pressed={data.settings.showTimeInTitle}
          >
            <Clock size={16} />
            {data.settings.showTimeInTitle ? 'Title time on' : 'Title time off'}
          </button>
        </div>
      </header>

      <main className="relative mx-auto grid max-w-6xl gap-6 px-4 pb-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <Timer
          mode={mode}
          remainingMs={remainingMs}
          totalMs={totalMs}
          running={running}
          focusMinutes={data.settings.focusMinutes}
          shortBreakMinutes={data.settings.shortBreakMinutes}
          longBreakMinutes={data.settings.longBreakMinutes}
          completedFocuses={data.completedFocuses}
          activeTaskTitle={activeTask?.title ?? null}
          onModeChange={changeMode}
          onFocusMinutesChange={changeFocusMinutes}
          onShortBreakMinutesChange={changeShortBreakMinutes}
          onLongBreakMinutesChange={changeLongBreakMinutes}
          onStart={start}
          onPause={pause}
          onReset={reset}
        />
        <div className="space-y-6">
          <Tasks
            tasks={data.tasks}
            activeTaskId={data.activeTaskId}
            onSelect={selectTask}
            onAdd={addTask}
            onToggleDone={toggleDone}
            onRemove={removeTask}
          />
          <Ambient
            kind={data.settings.ambientKind}
            volume={data.settings.ambientVolume}
            onKindChange={onKindChange}
            onVolumeChange={onVolumeChange}
          />
        </div>
        <div className="lg:col-span-2">
          <Analytics history={data.history} streak={data.streak} />
        </div>
      </main>
    </div>
  );
}
