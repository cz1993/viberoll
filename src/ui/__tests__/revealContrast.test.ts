import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../hud.css', import.meta.url), 'utf8');
const block = (selector: string) => css.split(`${selector} {`)[1].split('}')[0];
const tokens = (source: string): Record<string, string> =>
  Object.fromEntries(
    [...source.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6}(?:[0-9a-f]{2})?)\s*;/g)].map((m) => [m[1], m[2]]),
  );
/** Composite the translucent Glass surface over each overlay scrim at both scene extremes. */
function over(foreground: string, background: string): string {
  const opacity = foreground.length === 9 ? parseInt(foreground.slice(7), 16) / 255 : 1;
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(foreground.slice(i, i + 2), 16) * opacity +
            parseInt(background.slice(i, i + 2), 16) * (1 - opacity),
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function luminance(hex: string) {
  return [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}
const contrast = (a: string, b: string) => {
  const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
};

describe('reveal material contrast', () => {
  it.each([0, 1, 2, 3])(
    'keeps card text and tier badges at 4.5:1 in age %i, including texture extremes',
    (age) => {
      const source = block(age ? `.stage[data-age='${age}']` : ':root');
      const t = { ...tokens(block(':root')), ...tokens(source) };
      const texture = source.match(/--card-texture:([^;]+);/)![1];
      const backdrops = ['#0a0807e0', '#0a0807f2'].flatMap((scrim) =>
        ['#000000', '#ffffff'].map((scene) => over(scrim, scene)),
      );
      const backgrounds = [t['card-face'], t['card-back']].flatMap((surface) =>
        backdrops.map((backdrop) => over(surface, backdrop)),
      );
      backgrounds.push(t.well, ...texture.match(/#[0-9a-f]{6}/g)!);
      const tiers = Object.keys(t).filter((key) => key.startsWith('tier-'));
      for (const ink of ['text', 'text-sec', 'text-muted', 'good', 'gold', ...tiers])
        for (const bg of backgrounds)
          expect(contrast(t[ink], bg), `${ink} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const tier of tiers)
        expect(contrast(t['on-tier'], t[tier]), `badge ${tier}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.bad, t['bad-well'])).toBeGreaterThanOrEqual(4.5);
    },
  );
});

describe('pin and medallion contrast', () => {
  it.each([0, 1, 2, 3])('keeps every tier glyph and level badge at 4.5:1 in age %i', (age) => {
    const t = { ...tokens(block(':root')), ...tokens(block(age ? `.stage[data-age='${age}']` : ':root')) };
    // Stone uses the glyph plate; painted materials use an opaque shaped well behind the rim.
    expect(block('.artifact-glyph')).toContain('background: var(--well)');
    expect(block(".stage[data-look='paint'] .artifact-medallion::before")).toContain(
      'background: var(--well)',
    );
    expect(block(".stage[data-look='paint'] .artifact-glyph")).toContain('background: none');
    expect(t.well).toMatch(/^#[0-9a-f]{6}$/);
    for (const tier of ['slop', 'common', 'rare', 'ssr', 'legendary', 'mythic']) {
      expect(contrast(t[`tier-${tier}`], t.well), `${tier} glyph on age ${age} well`).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrast(t['on-tier'], t[`tier-${tier}`]), `${tier} level badge`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it('keeps overflowing rims above painted wells and out of pointer hit testing', () => {
  const rim = block('.tier-rim');
  for (const rule of [
    'overflow: visible',
    'pointer-events: none',
    'left: 50%',
    'top: 50%',
    'transform: translate(-50%, -50%)',
    'width: var(--rim-size)',
    'height: var(--rim-size)',
    'z-index: 1',
  ])
    expect(rim).toContain(rule);
  const well = block(".stage[data-look='paint'] .artifact-medallion::before");
  for (const rule of [
    'z-index: 0',
    'border-radius: inherit',
    'width: var(--glyph-well-size)',
    'height: var(--glyph-well-size)',
  ])
    expect(well).toContain(rule);
});
