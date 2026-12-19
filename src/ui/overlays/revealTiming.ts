import type { SfxName } from '../../audio/sfx';
import { TIER, TV, type SampleResult, type Tier } from '../../engine';

export const SHAKE_PERIOD_MS = 120;
export const HIT_STOP_CAP_MS = 160;
export const SPOTLIGHT_MS = 520;
export const RAYS_MS = 300;
export const REVEAL_TIMING = {
  slop: { lead: 0, px: 0, degrees: 0, hitStop: 0 },
  common: { lead: 0, px: 0, degrees: 0, hitStop: 0 },
  rare: { lead: 300, px: 2, degrees: 1, hitStop: 40 },
  ssr: { lead: 640, px: 4, degrees: 2, hitStop: 80 },
  legendary: { lead: 900, px: 6, degrees: 3, hitStop: 120 },
  mythic: { lead: 1200, px: 8, degrees: 4, hitStop: 160 },
} satisfies Record<Tier, { lead: number; px: number; degrees: number; hitStop: number }>;

export function revealTiming(tier: Tier, kind?: SampleResult['kind']) {
  const big = TV[tier] >= TV.ssr;
  return {
    ...REVEAL_TIMING[tier],
    lead: kind === 'relic' ? 1600 : REVEAL_TIMING[tier].lead,
    flip: big ? 400 : 280,
    curve: big ? '--ease-flip-big' : '--ease-flip-small',
    pulse: big,
    ringFrom: 40,
    ringTo: TV[tier] >= TV.legendary ? 150 : 90,
    ringMs: 450,
  };
}

/** A prompt owns its hit index, starting at zero. Five notes return to the same octave. */
export const pitchLadderStep = (hitIndex: number): number => hitIndex % 5;

type RevealKind = Pick<SampleResult, 'kind'> & { upgraded?: boolean };
type SpotlightResult = RevealKind & {
  fromLv?: number;
  toLv?: number;
  tier?: Tier;
  fromGrade?: Tier;
  toGrade?: Tier;
};

export function revealSound(res: RevealKind): SfxName {
  if (res.kind === 'relic') return 'anachronism';
  if (res.kind === 'refine') return res.upgraded ? 'upgrade' : 'levelup';
  if (res.kind === 'agent') return 'agent';
  return 'chime';
}

export function spotlightEyebrow(res: SpotlightResult): string {
  if (res.kind === 'relic') return 'NOT FROM HERE';
  if (res.kind === 'refine') {
    if (res.upgraded) return 'UPGRADE';
    return res.fromLv != null && res.fromLv === res.toLv ? 'COPY' : 'LEVEL UP';
  }
  if (res.kind === 'agent') return 'A NEW MODEL JOINS';
  return 'BREAKTHROUGH';
}

/** Show only changes that happened, preserving a grade upgrade even at the level cap. */
export function spotlightProgress(res: SpotlightResult): string {
  if (res.kind !== 'refine') return '';
  const grade =
    res.upgraded && res.toGrade && (res.fromGrade ?? res.tier)
      ? `${TIER[(res.fromGrade ?? res.tier)!].label.toUpperCase()} → ${TIER[res.toGrade].label.toUpperCase()}`
      : '';
  const level =
    res.fromLv != null && res.toLv != null && res.toLv > res.fromLv ? `LV ${res.fromLv} → ${res.toLv}` : '';
  return [grade, level].filter(Boolean).join(' · ');
}

/** Split a cubic at exactly half its rotation, retaining the original curve and moving duration.
 * The first segment never exposes the face; the second retains the large flip's overshoot. */
export function splitFlipCurve(curve: string, duration: number) {
  const [x1, y1, x2, y2] = curve.match(/-?\d*\.?\d+/g)!.map(Number);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const point = (a: number, b: number, t: number) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 40; i++) {
    const t = (lo + hi) / 2;
    if (point(y1, y2, t) < 0.5) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2,
    x = point(x1, x2, t);
  const ax = x1 * t,
    ay = y1 * t;
  const bx = mix(x1, x2, t),
    by = mix(y1, y2, t);
  const cx = mix(x2, 1, t),
    cy = mix(y2, 1, t);
  const dx = mix(ax, bx, t),
    dy = mix(ay, by, t);
  const ex = mix(bx, cx, t),
    ey = mix(by, cy, t);
  return {
    before: { duration: duration * x, easing: `cubic-bezier(${ax / x},${ay / 0.5},${dx / x},${dy / 0.5})` },
    after: {
      duration: duration * (1 - x),
      easing: `cubic-bezier(${(ex - x) / (1 - x)},${(ey - 0.5) / 0.5},${(cx - x) / (1 - x)},${(cy - 0.5) / 0.5})`,
    },
  };
}
