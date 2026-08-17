export type AmbientKind = 'silence' | 'rain' | 'forest' | 'cafe';

export type AmbientHandle = {
  play: (kind: AmbientKind) => Promise<void>;
  stop: () => void;
  setVolume: (value: number) => void;
  dispose: () => void;
};

type Graph = {
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
  timers: number[];
};

function fillWhite(data: Float32Array): void {
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
}

function fillBrown(data: Float32Array): void {
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    const sample = last * 3.5;
    data[i] = Math.max(-1, Math.min(1, sample));
  }
}

function makeBuffer(
  ctx: AudioContext,
  seconds: number,
  kind: 'white' | 'brown',
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  if (kind === 'white') fillWhite(data);
  else fillBrown(data);
  return buffer;
}

function loopNoise(
  ctx: AudioContext,
  buffer: AudioBuffer,
  graph: Graph,
): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  graph.sources.push(src);
  return src;
}

function connectLfo(
  ctx: AudioContext,
  param: AudioParam,
  rate: number,
  depth: number,
  graph: Graph,
): void {
  const lfo = ctx.createOscillator();
  const gain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.value = rate;
  gain.gain.value = depth;
  lfo.connect(gain);
  gain.connect(param);
  lfo.start();
  graph.sources.push(lfo);
  graph.nodes.push(gain);
}

function buildRain(ctx: AudioContext, dest: AudioNode, graph: Graph): void {
  const hiss = loopNoise(ctx, makeBuffer(ctx, 2.4, 'white'), graph);
  const rumble = loopNoise(ctx, makeBuffer(ctx, 2.8, 'brown'), graph);

  const high = ctx.createBiquadFilter();
  high.type = 'bandpass';
  high.frequency.value = 2800;
  high.Q.value = 0.7;

  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 420;
  low.Q.value = 0.4;

  const hissGain = ctx.createGain();
  hissGain.gain.value = 0.22;
  const rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0.18;

  hiss.connect(high);
  high.connect(hissGain);
  hissGain.connect(dest);

  rumble.connect(low);
  low.connect(rumbleGain);
  rumbleGain.connect(dest);

  connectLfo(ctx, hissGain.gain, 0.13, 0.06, graph);
  connectLfo(ctx, rumbleGain.gain, 0.07, 0.05, graph);

  hiss.start();
  rumble.start();
  graph.nodes.push(high, low, hissGain, rumbleGain);
}

function playChirp(ctx: AudioContext, dest: AudioNode, graph: Graph): void {
  if (ctx.state === 'closed') return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const pan = ctx.createStereoPanner();
  osc.type = 'sine';
  const now = ctx.currentTime;
  const startF = 1600 + Math.random() * 2400;
  const endF = Math.max(400, startF * (0.55 + Math.random() * 0.5));
  osc.frequency.setValueAtTime(startF, now);
  osc.frequency.exponentialRampToValueAtTime(endF, now + 0.14);
  pan.pan.value = Math.random() * 1.6 - 0.8;
  const peak = 0.03 + Math.random() * 0.035;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  osc.connect(gain);
  gain.connect(pan);
  pan.connect(dest);
  osc.start(now);
  osc.stop(now + 0.18);
  graph.sources.push(osc);
  graph.nodes.push(gain, pan);
}

function scheduleForestChirps(
  ctx: AudioContext,
  dest: AudioNode,
  graph: Graph,
  alive: () => boolean,
): void {
  const tick = (): void => {
    if (!alive() || ctx.state === 'closed') return;
    const wait = 700 + Math.random() * 3800;
    const id = window.setTimeout(() => {
      if (!alive()) return;
      playChirp(ctx, dest, graph);
      tick();
    }, wait);
    graph.timers.push(id);
  };
  tick();
}

function buildForest(ctx: AudioContext, dest: AudioNode, graph: Graph, alive: () => boolean): void {
  const canopy = loopNoise(ctx, makeBuffer(ctx, 2.2, 'white'), graph);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.5;
  const gain = ctx.createGain();
  gain.gain.value = 0.08;
  canopy.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  connectLfo(ctx, filter.frequency, 0.08, 180, graph);
  canopy.start();
  graph.nodes.push(filter, gain);
  scheduleForestChirps(ctx, dest, graph, alive);
}

function playClink(ctx: AudioContext, dest: AudioNode, graph: Graph): void {
  if (ctx.state === 'closed') return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  osc.type = 'triangle';
  const now = ctx.currentTime;
  const f = 1200 + Math.random() * 900;
  osc.frequency.setValueAtTime(f, now);
  osc.frequency.exponentialRampToValueAtTime(f * 0.7, now + 0.08);
  filter.type = 'highpass';
  filter.frequency.value = 800;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.025, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + 0.14);
  graph.sources.push(osc);
  graph.nodes.push(gain, filter);
}

function scheduleCafeClinks(
  ctx: AudioContext,
  dest: AudioNode,
  graph: Graph,
  alive: () => boolean,
): void {
  const tick = (): void => {
    if (!alive() || ctx.state === 'closed') return;
    const wait = 2200 + Math.random() * 6500;
    const id = window.setTimeout(() => {
      if (!alive()) return;
      playClink(ctx, dest, graph);
      tick();
    }, wait);
    graph.timers.push(id);
  };
  tick();
}

function buildCafe(ctx: AudioContext, dest: AudioNode, graph: Graph, alive: () => boolean): void {
  const murmur = loopNoise(ctx, makeBuffer(ctx, 3.1, 'brown'), graph);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 760;
  filter.Q.value = 0.35;
  const gain = ctx.createGain();
  gain.gain.value = 0.28;
  murmur.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  connectLfo(ctx, filter.frequency, 0.05, 140, graph);
  connectLfo(ctx, gain.gain, 0.11, 0.05, graph);
  murmur.start();
  graph.nodes.push(filter, gain);
  scheduleCafeClinks(ctx, dest, graph, alive);
}

function clearGraph(graph: Graph): void {
  for (const id of graph.timers) window.clearTimeout(id);
  graph.timers.length = 0;
  for (const src of graph.sources) {
    try {
      src.stop();
    } catch {
      /* already stopped */
    }
    try {
      src.disconnect();
    } catch {
      /* already disconnected */
    }
  }
  graph.sources.length = 0;
  for (const node of graph.nodes) {
    try {
      node.disconnect();
    } catch {
      /* already disconnected */
    }
  }
  graph.nodes.length = 0;
}

export function createAmbientEngine(): AmbientHandle {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let volume = 0.4;
  let generation = 0;
  const graph: Graph = { sources: [], nodes: [], timers: [] };

  async function ensureContext(): Promise<AudioContext> {
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx;
  }

  return {
    async play(kind: AmbientKind) {
      const token = ++generation;
      clearGraph(graph);
      if (kind === 'silence') return;
      const audio = await ensureContext();
      if (token !== generation) return;
      const dest = master;
      if (!dest) return;
      const alive = () => token === generation;
      if (kind === 'rain') buildRain(audio, dest, graph);
      else if (kind === 'forest') buildForest(audio, dest, graph, alive);
      else buildCafe(audio, dest, graph, alive);
    },
    stop() {
      generation += 1;
      clearGraph(graph);
    },
    setVolume(value: number) {
      volume = Math.max(0, Math.min(1, value));
      if (master) {
        master.gain.value = volume;
      }
    },
    dispose() {
      generation += 1;
      clearGraph(graph);
      const audio = ctx;
      master = null;
      ctx = null;
      if (audio && audio.state !== 'closed') {
        void audio.close();
      }
    },
  };
}
