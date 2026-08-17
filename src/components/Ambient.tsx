import { useEffect, useRef, useState } from 'react';
import { CloudRain, Coffee, Moon, Trees, Volume2, type LucideIcon } from 'lucide-react';
import { createAmbientEngine, type AmbientKind } from '../audio';

type AmbientProps = {
  kind: AmbientKind;
  volume: number;
  onKindChange: (kind: AmbientKind) => void;
  onVolumeChange: (volume: number) => void;
};

const SCENES: { id: AmbientKind; label: string; note: string; icon: LucideIcon }[] = [
  { id: 'silence', label: 'Stillness', note: 'No sound', icon: Moon },
  { id: 'rain', label: 'Rain garden', note: 'Filtered noise', icon: CloudRain },
  { id: 'forest', label: 'Woods', note: 'Leaves & calls', icon: Trees },
  { id: 'cafe', label: 'Cafe hush', note: 'Brown murmur', icon: Coffee },
];

export default function Ambient({ kind, volume, onKindChange, onVolumeChange }: AmbientProps) {
  const engineRef = useRef<ReturnType<typeof createAmbientEngine> | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const engine = createAmbientEngine();
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!playing || kind === 'silence') {
      engine.stop();
      return;
    }
    void engine.play(kind);
  }, [kind, playing]);

  function choose(next: AmbientKind) {
    onKindChange(next);
    if (next === 'silence') {
      setPlaying(false);
    } else {
      setPlaying(true);
    }
  }

  function toggle() {
    if (kind === 'silence') return;
    setPlaying((current) => !current);
  }

  return (
    <section className="rounded-[2rem] bg-cream/80 p-6 ring-1 ring-ink/8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl text-ink">Atmosphere</h2>
        <p className="text-xs tracking-[0.18em] text-moss uppercase">Web audio</p>
      </div>
      <p className="mt-2 text-sm text-ink-soft">A room tone, generated — never a file.</p>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {SCENES.map((scene) => {
          const active = scene.id === kind;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => choose(scene.id)}
              className={`rounded-2xl px-3 py-3 text-left transition ${
                active ? 'bg-ink text-sand' : 'bg-sand/80 text-ink hover:bg-sage/50'
              }`}
            >
              <scene.icon size={18} strokeWidth={1.6} className={active ? 'text-gold' : 'text-moss'} />
              <p className="mt-2 text-sm">{scene.label}</p>
              <p className={`mt-1 text-xs ${active ? 'text-sand/70' : 'text-moss'}`}>{scene.note}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-4">
        <button
          type="button"
          onClick={toggle}
          disabled={kind === 'silence'}
          className="rounded-full bg-ink px-5 py-2 text-sm text-sand disabled:cursor-not-allowed disabled:opacity-40"
        >
          {playing && kind !== 'silence' ? 'Stop' : 'Play'}
        </button>
        <label className="flex min-w-0 flex-1 items-center gap-3 text-sm text-ink-soft">
          <Volume2 size={16} className="shrink-0" />
          <span className="shrink-0">Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            onChange={(event) => onVolumeChange(Number(event.target.value) / 100)}
            className="w-full"
          />
        </label>
      </div>
    </section>
  );
}
