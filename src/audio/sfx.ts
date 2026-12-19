// Synthesised sound effects (Web Audio, no files). Ported from the v13 prototype palette.
// Safe to call anywhere: it no-ops without an AudioContext (tests, SSR) or while muted.
export type SfxName =
  | 'press'
  | 'whoosh'
  | 'flip'
  | 'tick'
  | 'reject'
  | 'leak'
  | 'riser'
  | 'chime'
  | 'anachronism'
  | 'levelup'
  | 'upgrade'
  | 'collect'
  | 'setOn'
  | 'fanfare'
  | 'rumble'
  | 'grind'
  | 'drum'
  | 'type'
  | 'blip'
  | 'repair'
  | 'agent'
  | 'error'
  | 'buy'
  | 'stoke'
  | 'crackle'
  | 'high5'
  | 'swap'
  | 'accept'
  | 'shatter'
  | 'happy'
  | 'stab'
  | 'alarm'
  | 'drone'
  | 'thud'
  | 'beat'
  | 'hammer';
type Tier = 'common' | 'rare' | 'ssr' | 'legendary' | 'mythic';

let ac: AudioContext | null = null,
  master: GainNode | null = null,
  noiseBuf: AudioBuffer | null = null,
  enabled = true;
const P = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}
export function isSoundEnabled(): boolean {
  return enabled;
}

function ensure(): AudioContext | null {
  if (ac) {
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  }
  if (typeof window === 'undefined') return null;
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    const ctx = new AC(),
      m = ctx.createGain();
    m.gain.value = 0.32;
    m.connect(ctx.destination);
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
      ch = b.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    ac = ctx;
    master = m;
    noiseBuf = b;
    return ctx;
  } catch {
    return null;
  }
}
function tone(
  f: number,
  dur: number,
  type: OscillatorType = 'square',
  vol = 0.2,
  when = 0,
  slide?: number,
): void {
  if (!ac || !master) return;
  const t = ac.currentTime + when,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(
  dur: number,
  vol: number,
  ftype: BiquadFilterType = 'lowpass',
  freq = 1000,
  when = 0,
  q = 1,
  sweep?: number,
): void {
  if (!ac || !master || !noiseBuf) return;
  const t = ac.currentTime + when,
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = noiseBuf;
  f.type = ftype;
  f.frequency.setValueAtTime(freq, t);
  f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

const CHIME: Record<Tier, number[]> = {
  common: [2],
  rare: [2, 4],
  ssr: [2, 4, 5, 7],
  legendary: [2, 4, 5, 7, 7],
  mythic: [0, 2, 4, 5, 6, 7],
};
/** Shift within the existing five-note scale; each hit wraps within the same octave. */
export const revealPitch = (note: number, step: number): number =>
  P[(note + step) % 5] * 2 ** Math.floor((note + step) / 5);

/** Preserve the tier melody while shifting it by the current reveal's pentatonic step. */
export const chimeNotes = (tier: Tier, step = 0): number[] => CHIME[tier].map((n) => revealPitch(n, step));

export function sfx(name: SfxName, tier?: Tier, reveal: { step?: number; durationMs?: number } = {}): void {
  if (!enabled || !ensure()) return;
  switch (name) {
    case 'press':
      tone(120, 0.14, 'sine', 0.55, 0, 52);
      noise(0.06, 0.25, 'highpass', 1800);
      break;
    case 'whoosh':
      noise(0.55, 0.1, 'bandpass', 500, 0, 2, 3200);
      break;
    case 'flip':
      tone(1300 + Math.random() * 300, 0.035, 'square', 0.05);
      break;
    case 'tick':
      tone(1700, 0.02, 'square', 0.03);
      break;
    case 'reject':
      noise(0.22, 0.18, 'lowpass', 700, 0, 1, 120);
      tone(140, 0.14, 'square', 0.06, 0, 70);
      break;
    case 'leak':
      for (let i = 0; i < 7; i++) tone(180 + Math.random() * 1400, 0.03, 'square', 0.07, i * 0.035);
      break;
    case 'riser': {
      const dur = (reveal.durationMs ?? 400) / 1000;
      const top = Math.max(...chimeNotes(tier ?? 'common', reveal.step));
      noise(dur, 0.08, 'bandpass', 400, 0, 2, 2600);
      tone(300, dur, 'triangle', 0.05, 0, top);
      // The target note remains audible as the sweep reaches its end.
      tone(top, 0.12, 'triangle', 0.08, Math.max(0, dur - 0.06));
      break;
    }
    case 'chime': {
      chimeNotes(tier ?? 'common', reveal.step).forEach((frequency, i) =>
        tone(frequency, 0.5, 'triangle', 0.16, i * 0.07),
      );
      break;
    }
    case 'anachronism':
      [392, 523.25, 659.25].forEach((f, i) => {
        tone(f * 2 ** ((i % 2 ? -17 : 13) / 1200), 1.4, 'triangle', 0.12);
        tone(f / 2, 1.4, 'sine', 0.04);
      });
      break;
    case 'levelup':
      [4, 5, 7].forEach((n, i) => tone(revealPitch(n, reveal.step ?? 0), 0.24, 'triangle', 0.13, i * 0.055));
      break;
    case 'upgrade':
      [2, 4, 5, 7].forEach((n, i) => {
        tone(revealPitch(n, reveal.step ?? 0), 0.5, 'triangle', 0.16, i * 0.06);
        tone(revealPitch(n, reveal.step ?? 0) * 2, 0.3, 'sine', 0.05, i * 0.06 + 0.02);
      });
      noise(0.6, 0.05, 'highpass', 5000, 0.15);
      break;
    case 'collect':
      [0, 2, 4].forEach((n, i) => tone(P[n], 0.18, 'triangle', 0.1, i * 0.05));
      noise(0.3, 0.06, 'bandpass', 1200, 0, 1.5, 3000);
      break;
    case 'setOn':
      [P[2], P[4], P[7]].forEach((f, i) => tone(f, 0.9, 'triangle', 0.11, i * 0.02));
      tone(P[2] / 2, 0.9, 'sine', 0.14);
      noise(0.5, 0.05, 'highpass', 4500, 0.1);
      break;
    case 'fanfare': {
      const seq =
        tier === 'mythic' ? [0, 2, 4, 7, 4, 7] : tier === 'legendary' ? [0, 2, 4, 5, 7] : [2, 4, 5, 7];
      seq.forEach((n, i) => {
        tone(P[n], 0.7, 'triangle', 0.18, i * 0.09);
        tone(P[n] * 2, 0.5, 'sine', 0.05, i * 0.09 + 0.02);
      });
      noise(1.2, 0.06, 'highpass', 6000, 0.2);
      break;
    }
    case 'rumble':
      tone(60, 0.8, 'sawtooth', 0.12, 0, 40);
      noise(0.8, 0.1, 'lowpass', 300);
      break;
    case 'grind':
      noise(0.42, 0.2, 'bandpass', 240, 0, 2.5, 160);
      tone(68, 0.28, 'sine', 0.32);
      break;
    case 'drum':
      tone(95, 0.32, 'sine', 0.7, 0, 45);
      tone(72, 0.38, 'sine', 0.55, 0.2, 40);
      noise(0.08, 0.2, 'lowpass', 900, 0);
      break;
    case 'type':
      tone(850 + Math.random() * 250, 0.018, 'square', 0.035);
      break;
    case 'blip':
      tone(520 + Math.random() * 90, 0.02, 'triangle', 0.03);
      break;
    case 'repair':
      tone(660, 0.07, 'triangle', 0.12);
      tone(990, 0.1, 'triangle', 0.1, 0.07);
      break;
    case 'agent':
      [0, 2, 4, 7].forEach((n, i) =>
        tone(revealPitch(n, reveal.step ?? 0) / 2, 0.35, 'square', 0.05, i * 0.08),
      );
      break;
    case 'error':
      tone(150, 0.16, 'square', 0.1, 0, 95);
      break;
    case 'buy':
      tone(330, 0.08, 'square', 0.07);
      tone(495, 0.12, 'square', 0.07, 0.07);
      noise(0.1, 0.1, 'bandpass', 2000, 0);
      break;
    case 'stoke':
      noise(0.12, 0.22, 'lowpass', 1500, 0, 1, 300);
      tone(95, 0.12, 'sine', 0.3, 0, 60);
      for (let i = 0; i < 3; i++) noise(0.02, 0.07, 'highpass', 3200, 0.03 + i * 0.04);
      break;
    case 'crackle':
      noise(0.05, 0.05, 'highpass', 2800);
      break;
    case 'high5':
      noise(0.05, 0.35, 'bandpass', 1800, 0, 1.2);
      noise(0.04, 0.2, 'bandpass', 2600, 0.03, 1.5);
      tone(880, 0.12, 'triangle', 0.08, 0.02);
      break;
    case 'swap':
      noise(0.25, 0.1, 'bandpass', 700, 0, 2, 2400);
      tone(110, 0.12, 'sine', 0.4, 0.12, 60);
      break;
    case 'accept':
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.7, 'sine', 0.12, i * 0.05));
      break;
    case 'shatter':
      noise(1.2, 0.4, 'highpass', 1200, 0, 1, 300);
      for (let i = 0; i < 12; i++) tone(2400 - i * 160, 0.08, 'square', 0.05, i * 0.05);
      tone(80, 1.2, 'sine', 0.5, 0, 30);
      break;
    case 'happy':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone(f, 0.5, 'sine', 0.12, i * 0.08);
        tone(f * 2, 0.25, 'triangle', 0.03, i * 0.08 + 0.02);
      });
      break;
    case 'stab':
      tone(55, 1.1, 'sawtooth', 0.35, 0, 38);
      tone(58, 1.1, 'sawtooth', 0.25, 0, 40);
      noise(0.9, 0.3, 'lowpass', 600, 0, 1, 90);
      break;
    case 'alarm':
      for (let i = 0; i < 6; i++) tone(i % 2 ? 660 : 494, 0.22, 'square', 0.09, i * 0.24);
      tone(48, 1.6, 'sawtooth', 0.3, 0, 32);
      break;
    case 'drone':
      tone(41, 3.5, 'sawtooth', 0.16, 0, 38);
      tone(61.7, 3.5, 'sine', 0.2);
      break;
    case 'thud':
      tone(72, 0.4, 'sine', 0.55, 0, 40);
      noise(0.14, 0.16, 'lowpass', 420);
      break;
    case 'beat':
      tone(56, 0.16, 'sine', 0.45, 0, 40);
      tone(50, 0.18, 'sine', 0.32, 0.2, 38);
      break;
    case 'hammer':
      tone(700 + Math.random() * 300, 0.03, 'square', 0.025);
      noise(0.03, 0.05, 'highpass', 3000);
      break;
  }
}

/** One plain note (the set-celebration arpeggio). */
export function note(freq: number, dur: number, vol = 0.1): void {
  if (!enabled || !ensure()) return;
  tone(freq, dur, 'triangle', vol);
}
