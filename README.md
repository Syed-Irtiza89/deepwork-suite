# DeepWork

A calm timed-focus suite: sittings, tagged tasks, generated atmosphere, and a quiet two-week ledger. Built for still hours — not a generic pomodoro clone.

## Run

```bash
npm run dev
```

```bash
npm run build
```

## What it does

- **Timer** — Focus 25 / short pause 5 / long pause 15 (every 4 focuses). Custom minutes, start / pause / reset, and a large ring countdown.
- **Tasks** — Tagged list; the selected task is bound to the current sitting.
- **History** — Completed sittings log minutes. Optional desktop notification if you allow it. Remaining time can live in the tab title.
- **Analytics** — Last 14 days of minutes (stacked focus vs pause), session count, and a consecutive-day streak (a day counts when at least one focus sitting is finished).
- **Atmosphere** — Rain, woods, cafe hush, or stillness, generated with the Web Audio API (no audio files). Play / stop, volume, and the audio graph is torn down on unmount.

Settings, tasks, history, and streak persist in `localStorage` under `deepwork.v1`. A first visit is seeded with a few tasks and a week of history so the chart is not empty.

## Stack

Vite, React 19, TypeScript (strict), Tailwind v4, lucide-react, Recharts.
