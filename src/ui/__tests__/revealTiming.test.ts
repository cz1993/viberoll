import { describe, expect, it } from 'vitest';
import { chimeNotes, revealPitch } from '../../audio/sfx';
import { TIERS } from '../../engine';
import {
  HIT_STOP_CAP_MS,
  pitchLadderStep,
  revealSound,
  revealTiming,
  splitFlipCurve,
  spotlightEyebrow,
  spotlightProgress,
} from '../overlays/revealTiming';

describe('tiered reveal', () => {
  it('grows honestly with tier, with the specified durations and amplitudes', () => {
    const timings = TIERS.map((t) => revealTiming(t));
    expect(timings.map((t) => t.lead)).toEqual([0, 0, 300, 640, 900, 1200]);
    expect(timings.map((t) => t.px)).toEqual([0, 0, 2, 4, 6, 8]);
    expect(timings.map((t) => t.degrees)).toEqual([0, 0, 1, 2, 3, 4]);
    for (const field of ['lead', 'px', 'degrees', 'hitStop'] as const)
      expect(timings.map((t) => t[field])).toEqual(timings.map((t) => t[field]).sort((a, b) => a - b));
    expect(timings.map((t) => t.hitStop)).toEqual([0, 0, 40, 80, 120, 160]);
    expect(timings.every((t) => t.hitStop <= HIT_STOP_CAP_MS)).toBe(true);
  });
  it('keeps small flips short and large rings exclusive to Legendary and up', () => {
    expect(TIERS.map((t) => revealTiming(t).flip)).toEqual([280, 280, 280, 400, 400, 400]);
    expect(TIERS.map((t) => revealTiming(t).ringTo)).toEqual([90, 90, 90, 90, 150, 150]);
    expect(revealTiming('mythic', 'relic').lead).toBe(1600);
    expect(revealTiming('rare').curve).toBe('--ease-flip-small');
    expect(revealTiming('ssr').curve).toBe('--ease-flip-big');
  });
  it('steps a pentatonic octave, wraps, and starts each new prompt at zero', () => {
    const prompt = (hits: number) => Array.from({ length: hits }, (_, i) => pitchLadderStep(i));
    expect(prompt(12)).toEqual([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0, 1]);
    expect(prompt(3)).toEqual([0, 1, 2]);
    expect(prompt(6).map((step) => revealPitch(0, step))).toEqual([392, 440, 523.25, 587.33, 659.25, 392]);
    // Higher notes in a chime stay above its root as the root climbs.
    for (const step of prompt(5)) expect(revealPitch(5, step)).toBe(revealPitch(0, step) * 2);
  });
  it('preserves the original tier melodies before applying the pitch ladder', () => {
    const original = {
      common: [523.25],
      rare: [523.25, 659.25],
      ssr: [523.25, 659.25, 783.99, 1046.5],
      legendary: [523.25, 659.25, 783.99, 1046.5, 1046.5],
      mythic: [392, 523.25, 659.25, 783.99, 880, 1046.5],
    };
    for (const tier of Object.keys(original) as (keyof typeof original)[]) {
      const notes = chimeNotes(tier);
      expect(notes).toHaveLength(original[tier].length);
      notes.forEach((frequency, i) => expect(Math.abs(frequency - original[tier][i])).toBeLessThan(0.02));
      expect(chimeNotes(tier, pitchLadderStep(5))).toEqual(notes);
      expect(chimeNotes(tier, 1).every((frequency, i) => frequency > notes[i])).toBe(true);
    }
  });
  it('keeps distinct landing sounds for upgrades, copies, models and anachronisms', () => {
    expect(revealSound({ kind: 'discovery' })).toBe('chime');
    expect(revealSound({ kind: 'refine', upgraded: true })).toBe('upgrade');
    expect(revealSound({ kind: 'refine', upgraded: false })).toBe('levelup');
    expect(revealSound({ kind: 'agent' })).toBe('agent');
    expect(revealSound({ kind: 'relic' })).toBe('anachronism');
  });
  it('labels capped copies honestly while retaining grade changes at the cap', () => {
    const capped = { kind: 'refine' as const, fromLv: 30, toLv: 30 };
    expect(spotlightEyebrow(capped)).toBe('COPY');
    expect(spotlightProgress(capped)).toBe('');
    const upgrade = {
      ...capped,
      upgraded: true,
      tier: 'ssr' as const,
      fromGrade: 'rare' as const,
      toGrade: 'ssr' as const,
    };
    expect(spotlightEyebrow(upgrade)).toBe('UPGRADE');
    expect(spotlightProgress(upgrade)).toBe('RARE → EPIC');
    expect(spotlightProgress({ ...upgrade, fromLv: 25 })).toBe('RARE → EPIC · LV 25 → 30');
    expect(spotlightProgress({ kind: 'refine', fromLv: 29, toLv: 30 })).toBe('LV 29 → 30');
    expect(spotlightProgress({ kind: 'refine' })).toBe('');
  });
  it('names the result kind independently of tier', () => {
    expect(spotlightEyebrow({ kind: 'discovery' })).toBe('BREAKTHROUGH');
    expect(spotlightEyebrow({ kind: 'refine', upgraded: true })).toBe('UPGRADE');
    expect(spotlightEyebrow({ kind: 'refine' })).toBe('LEVEL UP');
    expect(spotlightEyebrow({ kind: 'relic' })).toBe('NOT FROM HERE');
    expect(spotlightEyebrow({ kind: 'agent' })).toBe('A NEW MODEL JOINS');
  });
  it.each(['cubic-bezier(.2,.8,.2,1)', 'cubic-bezier(.3,1.4,.5,1)'])(
    'splits %s at the edge without losing moving time',
    (curve) => {
      const { before, after } = splitFlipCurve(curve, 400);
      expect(before.duration + after.duration).toBeCloseTo(400);
      expect(before.duration).toBeGreaterThan(0);
      const [, y1, , y2] = before.easing.match(/-?\d*\.?\d+/g)!.map(Number);
      expect(y1).toBeGreaterThanOrEqual(0);
      expect(y2).toBeLessThanOrEqual(1);
    },
  );
});
