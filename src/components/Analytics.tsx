import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { HistoryEntry } from '../storage';
import { shiftDate, todayKey } from '../storage';

type AnalyticsProps = {
  history: HistoryEntry[];
  streak: number;
};

type DayPoint = {
  label: string;
  focus: number;
  rest: number;
};

function lastFourteen(history: HistoryEntry[]): DayPoint[] {
  const today = todayKey();
  const byDay = new Map<string, { focus: number; rest: number }>();
  for (const entry of history) {
    const current = byDay.get(entry.date) ?? { focus: 0, rest: 0 };
    if (entry.mode === 'focus') current.focus += entry.minutes;
    else current.rest += entry.minutes;
    byDay.set(entry.date, current);
  }

  const points: DayPoint[] = [];
  for (let i = 13; i >= 0; i--) {
    const date = shiftDate(today, -i);
    const bucket = byDay.get(date) ?? { focus: 0, rest: 0 };
    const parts = date.split('-');
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    points.push({
      label: `${month}/${day}`,
      focus: bucket.focus,
      rest: bucket.rest,
    });
  }
  return points;
}

export default function Analytics({ history, streak }: AnalyticsProps) {
  const today = todayKey();
  const windowStart = shiftDate(today, -13);
  const recent = history.filter((entry) => entry.date >= windowStart);
  const sessions = recent.length;
  const focusMinutes = recent
    .filter((entry) => entry.mode === 'focus')
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const restMinutes = recent
    .filter((entry) => entry.mode !== 'focus')
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const total = focusMinutes + restMinutes;
  const focusShare = total === 0 ? 0 : Math.round((focusMinutes / total) * 100);
  const data = lastFourteen(history);

  return (
    <section className="rounded-[2rem] bg-cream/80 p-6 ring-1 ring-ink/8 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.28em] text-moss uppercase">Fourteen days</p>
          <h2 className="font-display mt-1 text-3xl text-ink">Still hours</h2>
        </div>
        <p className="rounded-full bg-ink px-4 py-1.5 text-sm text-sand">
          {streak} day streak
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Sessions" value={String(sessions)} hint="logged in this window" />
        <Stat label="Focus" value={`${focusMinutes}m`} hint="deep work minutes" />
        <Stat label="Pause" value={`${restMinutes}m`} hint="rest minutes" />
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs text-ink-soft">
          <span>Focus vs pause</span>
          <span>{focusShare}% focus</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-sage/60">
          <div className="h-full rounded-full bg-ink" style={{ width: `${focusShare}%` }} />
        </div>
      </div>

      <div className="mt-6 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap="18%">
            <CartesianGrid vertical={false} stroke="#c5d1be" strokeOpacity={0.6} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#7d9b88', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#7d9b88', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={32}
            />
            <Tooltip
              cursor={{ fill: '#0b3d3a', fillOpacity: 0.06 }}
              contentStyle={{
                background: '#f7f2e8',
                border: '1px solid rgba(11,61,58,0.12)',
                borderRadius: 16,
                fontSize: 13,
                color: '#0b3d3a',
              }}
            />
            <Bar dataKey="focus" name="Focus" stackId="minutes" fill="#0b3d3a" radius={[0, 0, 0, 0]} />
            <Bar dataKey="rest" name="Pause" stackId="minutes" fill="#7d9b88" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl bg-sand/80 px-4 py-3">
      <p className="text-[11px] tracking-[0.2em] text-moss uppercase">{label}</p>
      <p className="font-display mt-1 text-3xl text-ink">{value}</p>
      <p className="text-xs text-ink/50">{hint}</p>
    </div>
  );
}
