// Every sound in the game is synthesized here with Web Audio: no files to
// download, so the post stays light. Browsers only allow audio after a tap,
// so the context is created lazily on the first sound.

const MUTE_KEY = 'notonthelist:muted';

let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
})();

export const isMuted = (): boolean => muted;

export const setMuted = (value: boolean): void => {
  muted = value;
  try {
    window.localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // Storage may be blocked in the frame; the choice lasts for this visit.
  }
};

const audio = (): AudioContext | null => {
  if (muted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
};

type Note = {
  freq: number;
  /** Frequency at the end of the note, for slides. */
  to?: number;
  at?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
};

const play = (notes: Note[]): void => {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + 0.01;
  for (const n of notes) {
    const start = t0 + (n.at ?? 0);
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = n.type ?? 'triangle';
    osc.frequency.setValueAtTime(n.freq, start);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, start + n.dur);
    const peak = n.gain ?? 0.18;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
    osc.connect(g).connect(a.destination);
    osc.start(start);
    osc.stop(start + n.dur + 0.02);
  }
};

const noiseBurst = (dur: number, freq: number, gain: number): void => {
  const a = audio();
  if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++)
    data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start();
};

/** A short buzz on phones that support it. Follows the sound switch. */
const buzz = (pattern: number | number[]): void => {
  if (muted) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not every frame allows vibration; it's only a nicety.
  }
};

export const sfx = {
  /** Rope unhooks: guest let in. */
  letIn: () =>
    play([{ freq: 520, to: 880, dur: 0.12, type: 'sine', gain: 0.16 }]),
  /** Thump: guest turned away. */
  turnAway: () => {
    noiseBurst(0.12, 500, 0.5);
    play([{ freq: 160, to: 70, dur: 0.14, type: 'sine', gain: 0.25 }]);
  },
  /** The door opens: a burst of muffled club music, then it shuts. */
  music: () => {
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + 0.02;
    const muffle = a.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.setValueAtTime(900, t0);
    muffle.frequency.exponentialRampToValueAtTime(260, t0 + 0.55);
    const out = a.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(0.5, t0 + 0.03);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
    muffle.connect(out).connect(a.destination);
    // Two kicks on the beat and a chord stab, heard through the door.
    for (const at of [0, 0.25]) {
      const kick = a.createOscillator();
      const g = a.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(130, t0 + at);
      kick.frequency.exponentialRampToValueAtTime(45, t0 + at + 0.12);
      g.gain.setValueAtTime(0.9, t0 + at);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.16);
      kick.connect(g).connect(muffle);
      kick.start(t0 + at);
      kick.stop(t0 + at + 0.18);
    }
    for (const f of [220, 277, 330]) {
      const stab = a.createOscillator();
      const g = a.createGain();
      stab.type = 'sawtooth';
      stab.frequency.value = f;
      g.gain.setValueAtTime(0.12, t0 + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      stab.connect(g).connect(muffle);
      stab.start(t0 + 0.12);
      stab.stop(t0 + 0.42);
    }
  },
  /** The owner approves. */
  right: () => {
    play([
      { freq: 784, dur: 0.09, gain: 0.12 },
      { freq: 1175, at: 0.07, dur: 0.14, gain: 0.12 },
    ]);
    buzz(12);
  },
  /** The owner objects. */
  wrong: () => {
    play([
      { freq: 196, dur: 0.16, type: 'square', gain: 0.07 },
      { freq: 185, at: 0.15, dur: 0.22, type: 'square', gain: 0.07 },
    ]);
    buzz([30, 40, 30]);
  },
  /** Lights dim for the exam. */
  exam: () =>
    play([
      { freq: 392, dur: 0.18, type: 'sine', gain: 0.14 },
      { freq: 523, at: 0.16, dur: 0.18, type: 'sine', gain: 0.14 },
      { freq: 466, at: 0.32, dur: 0.35, type: 'sine', gain: 0.14 },
    ]),
  /** Exam answer locked in: a soft tick, no hint of right or wrong. */
  tick: () => play([{ freq: 660, dur: 0.05, type: 'sine', gain: 0.08 }]),
  /** Cracked it. */
  cracked: () => {
    const chord = [523, 659, 784, 1047];
    play([
      ...chord.map((f, i) => ({
        freq: f,
        at: i * 0.08,
        dur: 0.18,
        gain: 0.12,
      })),
      ...chord.map((f) => ({
        freq: f,
        at: 0.36,
        dur: 0.6,
        type: 'sine' as const,
        gain: 0.07,
      })),
    ]);
    window.setTimeout(() => noiseBurst(0.25, 6000, 0.08), 360);
    buzz([20, 30, 20, 30, 80]);
  },
  /** Busted: a sad slide. */
  busted: () => {
    play([
      { freq: 392, dur: 0.22, type: 'sawtooth', gain: 0.05 },
      { freq: 370, at: 0.22, dur: 0.22, type: 'sawtooth', gain: 0.05 },
      { freq: 349, at: 0.44, dur: 0.22, type: 'sawtooth', gain: 0.05 },
      { freq: 330, to: 300, at: 0.66, dur: 0.6, type: 'sawtooth', gain: 0.05 },
    ]);
    buzz(160);
  },
  /** A hint: a little sparkle. */
  hint: () =>
    play([
      { freq: 1319, dur: 0.08, type: 'sine', gain: 0.09 },
      { freq: 1568, at: 0.06, dur: 0.08, type: 'sine', gain: 0.09 },
      { freq: 2093, at: 0.12, dur: 0.2, type: 'sine', gain: 0.08 },
    ]),
  /** Failed exam: back to the door. */
  examFailed: () => {
    play([
      { freq: 330, dur: 0.15, type: 'square', gain: 0.06 },
      { freq: 247, at: 0.14, dur: 0.3, type: 'square', gain: 0.06 },
    ]);
    buzz([60, 50, 60]);
  },
};
