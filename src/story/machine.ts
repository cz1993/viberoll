// The story intro as a plain state machine: steps, timing, the deal's dodging button, the audit count-up.
import {
  AUDIT,
  AUDIT_HEAD,
  AUDIT_PER_MS,
  CAPTIONS_PENTHOUSE,
  CAPTIONS_TERMINAL,
  CAPTION_AUDIT,
  CAPTION_DEAL,
  CAPTION_DECLINES,
  CAPTION_END,
  CAPTION_OUT,
  CONFETTI_COLORS,
  DEAL_HEAD,
  DECLINE_DODGE,
  DECLINE_TEXT,
  INTRO_3D_MS,
  INTRO_LOAD_TIMEOUT_MS,
  OUT_OF_TOKENS_LINE,
  SHARD_COLORS,
  STEP_DUR,
  TERMINAL_LINES,
  VERDICTS,
  type LineKind,
} from './script';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  c: string;
  t0: number;
  dur: number;
  ph: number;
}
export type StoryCue =
  'happy' | 'stab' | 'alarm' | 'shatter' | 'accept' | 'flip' | 'levelup' | 'thud' | 'beat' | 'drone';
export type StoryEffect =
  | { type: 'sfx'; name: StoryCue }
  | { type: 'shake' }
  | { type: 'auditPop'; i: number }
  | { type: 'dealShake' }
  | { type: 'flash' }
  | { type: 'vigBeat' }
  | { type: 'shatter' }
  /** The terminal has taken over: tear the 3D scene down after its fade. */
  | { type: 'intro3dOff' }
  | { type: 'end' };

export const mix = (a: string, b: string, t: number): string => {
  const p = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const A = p(a),
    B = p(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};

export type StoryView = ReturnType<StoryMachine['view']>;

export class StoryMachine {
  step = 0;
  stepAt: number;
  decl = 0;
  confetti: Particle[] = [];
  shards: Particle[] = [];
  private auditN = 0;
  private beatAt = 0;
  private droned = false;
  private glitch = { on: false, gx: 0, gy: 0, gc: 3 };
  /** The 3D penthouse: loading until it mounts (step 0 waits up to INTRO_LOAD_TIMEOUT_MS), ok runs introDur, fail skips. */
  intro: 'loading' | 'ok' | 'fail' = 'loading';
  introDur: number | null = null;
  constructor(now: number) {
    this.stepAt = now;
  }
  /** The 3D scene mounted (or a video started): step 0 restarts its clock so the shot plays in full. */
  introReady(now: number, dur = INTRO_3D_MS): void {
    this.intro = 'ok';
    this.introDur = dur;
    if (this.step === 0) this.stepAt = now;
  }
  introFailed(): void {
    this.intro = 'fail';
  }
  /** Step 0 waits for the 3D scene, then runs it; everything else follows STEP_DUR. */
  stepDur(el: number): number | null {
    if (this.step !== 0) return STEP_DUR[this.step];
    if (this.intro === 'ok') return this.introDur ?? INTRO_3D_MS;
    return this.intro === 'fail' || el > INTRO_LOAD_TIMEOUT_MS ? 0 : null;
  }

  go(n: number, now: number): StoryEffect[] {
    const fx: StoryEffect[] = [];
    if (n >= 10) return [{ type: 'end' }];
    if (n === 3) {
      fx.push({ type: 'sfx', name: 'happy' });
      for (let i = 0; i < 150; i++)
        this.confetti.push({
          x: Math.random() * 1440,
          y: -20 - Math.random() * 400,
          vx: (Math.random() - 0.5) * 50,
          vy: 90 + Math.random() * 120,
          s: 6 + Math.random() * 6,
          c: CONFETTI_COLORS[i % 5],
          ph: Math.random() * 6,
          t0: now,
          dur: 4500 + Math.random() * 2500,
        });
    }
    if (n === 1) fx.push({ type: 'intro3dOff' });
    if (n === 4) {
      this.auditN = 0;
      this.droned = false;
    }
    if (n === 5 || n === 6) fx.push({ type: 'sfx', name: 'stab' }, { type: 'shake' });
    if (n === 7) fx.push({ type: 'sfx', name: 'alarm' });
    if (n === 8) fx.push({ type: 'shatter' });
    this.step = n;
    this.stepAt = now;
    return fx;
  }
  click(now: number): StoryEffect[] {
    if (this.step === 1 || this.step === 4) {
      this.stepAt -= 2600;
      return [];
    }
    if ([0, 2, 5, 6, 7, 9].includes(this.step)) return this.go(this.step + 1, now);
    return [];
  }
  accept(now: number): StoryEffect[] {
    if (this.step !== 3) return [];
    return [{ type: 'sfx', name: 'accept' }, ...this.go(4, now)];
  }
  decline(now: number): StoryEffect[] {
    if (this.step !== 3) return [];
    if (this.decl >= 3) return this.accept(now);
    this.decl++;
    return [{ type: 'sfx', name: 'flip' }];
  }
  /** Add verdict shards from a rectangle in stage coordinates. */
  shatter(x0: number, y0: number, w: number, h: number, now: number): void {
    for (let y = 0; y < h; y += 10)
      for (let x = 0; x < w; x += 10) {
        const cx = x0 + x,
          cy = y0 + y;
        this.shards.push({
          x: cx,
          y: cy,
          s: 9,
          c: SHARD_COLORS[(Math.random() * SHARD_COLORS.length) | 0],
          vx: (cx - 720) * 1.1 + (Math.random() - 0.5) * 300,
          vy: (cy - 450) * 0.8 - 160 - Math.random() * 220,
          t0: now + Math.random() * 300,
          dur: 1400 + Math.random() * 1000,
          ph: 0,
        });
      }
  }
  /** Advance timers; returns effects to apply this frame. */
  tick(now: number): StoryEffect[] {
    const fx: StoryEffect[] = [],
      el = now - this.stepAt,
      dur = this.stepDur(el);
    if (this.step === 4) {
      const n = Math.min(8, Math.floor(el / AUDIT_PER_MS) + 1),
        dark = Math.min(1, el / (8 * AUDIT_PER_MS));
      if (n !== this.auditN) {
        this.auditN = n;
        fx.push(
          { type: 'sfx', name: dark < 0.35 ? 'levelup' : dark < 0.7 ? 'thud' : 'stab' },
          { type: 'auditPop', i: n - 1 },
        );
        if (n >= 4) fx.push({ type: 'dealShake' });
        if (n === 8) fx.push({ type: 'flash' });
      }
      if (dark > 0.45 && now - this.beatAt > 1050) {
        this.beatAt = now;
        fx.push({ type: 'sfx', name: 'beat' }, { type: 'vigBeat' });
      }
      if (dark > 0.6 && !this.droned) {
        this.droned = true;
        fx.push({ type: 'sfx', name: 'drone' });
      }
    }
    if (this.step >= 5 && this.step <= 7)
      this.glitch =
        Math.random() < 0.35
          ? {
              on: true,
              gx: (Math.random() - 0.5) * 16,
              gy: (Math.random() - 0.5) * 6,
              gc: 4 + Math.random() * 8,
            }
          : { on: false, gx: 0, gy: 0, gc: 3 };
    if (dur != null && el >= dur) fx.push(...this.go(this.step + 1, now));
    return fx;
  }
  /** Everything the component renders, computed from the clock. */
  view(now: number) {
    const s = this.step,
      el = now - this.stepAt,
      decl = this.decl;
    const tl = s === 1 ? el : 1e9;
    let vis: (readonly [number, LineKind, string])[] = TERMINAL_LINES.filter((l) => l[0] <= tl);
    if (s >= 2) vis = [...TERMINAL_LINES, OUT_OF_TOKENS_LINE];
    const last = vis.slice(-17),
      firstIndex = vis.length - last.length;
    const tok = s === 1 ? Math.max(1, 22 - (21 * el) / 24200) : s >= 2 ? 0 : 22;
    const per = AUDIT_PER_MS,
      nA = s === 4 ? Math.min(8, Math.floor(el / per) + 1) : s > 4 ? 8 : 0,
      dark = s === 4 ? Math.min(1, el / (8 * per)) : s > 4 ? 1 : 0;
    const cap =
      s === 0
        ? (CAPTIONS_PENTHOUSE.filter((c) => c[0] <= el).pop()?.[1] ?? '')
        : s === 1
          ? (CAPTIONS_TERMINAL.filter((c) => c[0] <= el).pop()?.[1] ?? '')
          : s === 2
            ? CAPTION_OUT
            : s === 3
              ? decl
                ? CAPTION_DECLINES[Math.min(3, decl)]
                : CAPTION_DEAL
              : s === 4
                ? CAPTION_AUDIT(dark)
                : s === 9
                  ? CAPTION_END
                  : '';
    const happy = s === 3 ? 1 : s === 4 ? Math.max(0, 1 - dark * 1.7) : 0,
      night = dark >= 0.5,
      smile = s === 3 ? 1 : 1 - 2 * dark,
      ec = mix('#3a2b4a', '#0a0a0c', dark);
    const mouth =
      smile > 0.2
        ? { r: '0 0 16px 16px', bc: `transparent transparent ${ec} transparent`, top: 42, h: 4 + smile * 8 }
        : smile < -0.2
          ? { r: '16px 16px 0 0', bc: `${ec} transparent transparent transparent`, top: 50, h: 4 - smile * 8 }
          : { r: '0', bc: `transparent transparent ${ec} transparent`, top: 48, h: 0 };
    const head: readonly string[] = s === 3 ? DEAL_HEAD : [...AUDIT_HEAD(dark), '', ''];
    const audit = AUDIT.map(([k, v, ev], i) => {
      const shown = i < nA,
        e = Math.min(1, Math.max(0, (el - i * per) / 950)),
        ease = 1 - Math.pow(1 - e, 3),
        mm = v.match(/^([\d,]+)(.*)$/),
        vv =
          shown && mm
            ? Math.round(parseInt(mm[1].replace(/,/g, ''), 10) * ease).toLocaleString('en-US') + mm[2]
            : v;
      return { k, v: shown ? vv : '', ev: shown ? ev : '', shown };
    });
    return {
      s,
      el,
      decl,
      last,
      firstIndex,
      tl,
      tok,
      nA,
      dark,
      cap,
      happy,
      night,
      ec,
      mouth,
      head,
      audit,
      verdict: VERDICTS[s] ?? ['', '', ''],
      glitch: this.glitch,
      dodge: DECLINE_DODGE[decl % 4],
      declineText: DECLINE_TEXT[Math.min(3, decl)],
      rootBg: s >= 8 ? '#000000' : s === 4 ? mix('#07090d', '#1a0306', dark) : '#07090d',
    };
  }
}
