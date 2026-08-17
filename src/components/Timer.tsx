import { Pause, Play, RotateCcw } from 'lucide-react';
import { formatMs, type SessionMode } from '../storage';

type TimerProps = {
  mode: SessionMode;
  remainingMs: number;
  totalMs: number;
  running: boolean;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  completedFocuses: number;
  activeTaskTitle: string | null;
  onModeChange: (mode: SessionMode) => void;
  onFocusMinutesChange: (value: number) => void;
  onShortBreakMinutesChange: (value: number) => void;
  onLongBreakMinutesChange: (value: number) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
};

const SIZE = 360;
const CX = SIZE / 2;
const CY = SIZE / 2;
const RADIUS = 142;
const STROKE = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const MODE_COPY: Record<SessionMode, { label: string; whisper: string }> = {
  focus: { label: 'Focus', whisper: 'One thing. This hour.' },
  shortBreak: { label: 'Short pause', whisper: 'Look away. Soften.' },
  longBreak: { label: 'Long pause', whisper: 'A longer exhale.' },
};

function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(90, Math.round(value)));
}

export default function Timer({
  mode,
  remainingMs,
  totalMs,
  running,
  focusMinutes,
  shortBreakMinutes,
  longBreakMinutes,
  completedFocuses,
  activeTaskTitle,
  onModeChange,
  onFocusMinutesChange,
  onShortBreakMinutesChange,
  onLongBreakMinutesChange,
  onStart,
  onPause,
  onReset,
}: TimerProps) {
  const progress = totalMs <= 0 ? 0 : Math.min(1, Math.max(0, remainingMs / totalMs));
  const dash = CIRCUMFERENCE * progress;
  const untilLong = 4 - (completedFocuses % 4);
  const copy = MODE_COPY[mode];

  return (
    <section className="rounded-[2rem] bg-cream/80 p-6 shadow-[0_24px_60px_-32px_rgba(11,61,58,0.45)] ring-1 ring-ink/8 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] tracking-[0.28em] text-moss uppercase">This sitting</p>
        <p className="text-sm text-ink-soft">
          Long pause in {untilLong} focus{untilLong === 1 ? '' : 'es'}
        </p>
      </div>

      <div className="mt-5 flex justify-center">
        <div className="relative">
          <div className="absolute inset-8 rounded-full bg-ink/10 blur-2xl" />
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="relative h-[min(68vw,22rem)] w-[min(68vw,22rem)]"
            aria-hidden="true"
          >
            <circle cx={CX} cy={CY} r={RADIUS + 22} fill="none" stroke="#c5d1be" strokeWidth="1" opacity="0.55" />
            {Array.from({ length: 48 }, (_, i) => {
              const angle = (i / 48) * Math.PI * 2 - Math.PI / 2;
              const outer = RADIUS + 22;
              const inner = i % 4 === 0 ? RADIUS + 12 : RADIUS + 17;
              const x1 = CX + Math.cos(angle) * inner;
              const y1 = CY + Math.sin(angle) * inner;
              const x2 = CX + Math.cos(angle) * outer;
              const y2 = CY + Math.sin(angle) * outer;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#0b3d3a"
                  strokeWidth={i % 4 === 0 ? 1.6 : 0.8}
                  opacity={i % 4 === 0 ? 0.45 : 0.22}
                />
              );
            })}
            <circle cx={CX} cy={CY} r={RADIUS} fill="#f7f2e8" stroke="#0b3d3a" strokeWidth="1.25" opacity="0.9" />
            <circle
              cx={CX}
              cy={CY}
              r={RADIUS}
              fill="none"
              stroke="#c5d1be"
              strokeWidth={STROKE}
              opacity="0.35"
            />
            <circle
              cx={CX}
              cy={CY}
              r={RADIUS}
              fill="none"
              stroke="#0b3d3a"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
              transform={`rotate(-90 ${CX} ${CY})`}
              className="transition-[stroke-dasharray] duration-200 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            <p className="font-display text-sm italic text-moss">{copy.label}</p>
            <p className="font-display mt-1 text-6xl tracking-tight text-ink sm:text-7xl" aria-live="polite">
              {formatMs(remainingMs)}
            </p>
            <p className="mt-2 max-w-[14rem] text-sm text-ink-soft">{copy.whisper}</p>
            {activeTaskTitle ? (
              <p className="mt-3 line-clamp-2 max-w-[16rem] text-xs tracking-wide text-ink/70">
                {activeTaskTitle}
              </p>
            ) : (
              <p className="mt-3 text-xs tracking-wide text-moss">Open attention</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {(['focus', 'shortBreak', 'longBreak'] as const).map((item) => {
          const active = item === mode;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onModeChange(item)}
              className={`rounded-full px-4 py-1.5 text-sm transition ${
                active ? 'bg-ink text-sand' : 'bg-sage/50 text-ink hover:bg-sage'
              }`}
            >
              {MODE_COPY[item].label}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {running ? (
          <button
            type="button"
            onClick={onPause}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-8 py-3 text-sand shadow-lg shadow-ink/20 transition hover:bg-ink-soft"
          >
            <Pause size={18} fill="currentColor" />
            Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-8 py-3 text-sand shadow-lg shadow-ink/20 transition hover:bg-ink-soft"
          >
            <Play size={18} fill="currentColor" />
            Begin
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-ink ring-1 ring-ink/15 transition hover:bg-sage/40"
        >
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-3">
        <MinuteField
          label="Focus"
          value={focusMinutes}
          disabled={running}
          onChange={onFocusMinutesChange}
        />
        <MinuteField
          label="Pause"
          value={shortBreakMinutes}
          disabled={running}
          onChange={onShortBreakMinutesChange}
        />
        <MinuteField
          label="Long"
          value={longBreakMinutes}
          disabled={running}
          onChange={onLongBreakMinutesChange}
        />
      </div>
    </section>
  );
}

function MinuteField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 rounded-2xl bg-sand/70 px-3 py-2.5">
      <span className="text-[11px] tracking-[0.2em] text-moss uppercase">{label}</span>
      <input
        type="number"
        min={1}
        max={90}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(clampMinutes(Number(event.target.value)))}
        className="w-full bg-transparent font-display text-2xl text-ink outline-none disabled:opacity-50"
      />
      <span className="text-[11px] text-ink/50">minutes</span>
    </label>
  );
}
