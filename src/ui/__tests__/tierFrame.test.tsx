import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createState, derive, NODES, RELICS, type Tier } from '../../engine';
import { TierFrame, tierShape } from '../TierFrame';
import { World } from '../hud/World';
import { ContextPanel } from '../hud/ContextPanel';
import { Codex } from '../modals/Codex';
import { DetailModal } from '../modals/DetailModal';

const state = {
  g: createState(),
  hidden: {},
  hudSeen: ['context', 'harness'],
  codexFocus: null,
  detail: null as { kind: 'node' | 'relic'; id: string } | null,
};
vi.mock('../../game/store', () => ({
  useGame: Object.assign((select: (s: typeof state) => unknown) => select(state), { getState: () => state }),
  selectDerived: () => derive(state.g),
  selectHud: () => ({ context: true, harness: false }),
}));
vi.mock('../../world/Canvases', () => ({ WorldCanvas: () => null }));

const hitTiers: Tier[] = ['common', 'rare', 'ssr', 'legendary', 'mythic'];
describe('shared tier rims', () => {
  it('has five distinct hit-tier shapes with an eight-point Legendary star', () => {
    expect(new Set(hitTiers.map(tierShape)).size).toBe(5);
    expect(tierShape('legendary').match(/[ML]/g)).toHaveLength(16);
    expect(tierShape('ssr').match(/[MLHV]/g)).toHaveLength(8);
    expect(tierShape('mythic').match(/[ML]/g)).toHaveLength(4);
    expect(tierShape('slop')).toBe(tierShape('common'));
  });
  it.each(hitTiers)('renders the %s shape independently of colour with an upright pixel glyph', (tier) => {
    const html = renderToStaticMarkup(<TierFrame tier={tier} art="relic-oracle" size={44} glyphSize={24} />);
    expect(html).toContain(`d="${tierShape(tier)}"`);
    expect(html).toContain(`var(--tier-${tier}`);
    expect(html).toContain('width:24px;height:24px');
    expect(html).not.toContain('rotate');
  });
  it.each([0, 1, 2, 3])('uses the promoted tier on every artifact surface in age %i', (age) => {
    state.g = createState();
    state.g.age = age;
    const n = NODES.find((n) => n.age === age && n.tier === 'common')!;
    state.g.owned[n.id] = 2;
    state.g.grade[n.id] = 'legendary';
    state.g.context = [n.id];
    state.detail = { kind: 'node', id: n.id };
    for (const Component of [World, ContextPanel, Codex, DetailModal]) {
      const html = renderToStaticMarkup(<Component />);
      expect(html, Component.name).toContain('data-tier="legendary"');
      expect(html, Component.name).toContain(`d="${tierShape('legendary')}"`);
    }
  });
  it('keeps undiscovered Codex items anonymous and frames found relics in all three surfaces', () => {
    state.g = createState();
    const hidden = renderToStaticMarkup(<Codex />);
    expect(hidden).not.toContain('data-tier=');
    const relic = RELICS[0];
    state.g.relics[relic.id] = 1;
    state.detail = { kind: 'relic', id: relic.id };
    for (const Component of [World, Codex, DetailModal]) {
      const html = renderToStaticMarkup(<Component />);
      expect(html, Component.name).toContain('data-tier="mythic"');
      expect(html, Component.name).toContain(`d="${tierShape('mythic')}"`);
    }
  });
});

it('keeps opaque glyph wells clear of the full star and diamond strokes at every rendered size', () => {
  for (const tier of ['legendary', 'mythic'] as const) {
    for (const [size, requested] of [
      [32, 12],
      [40, 24],
      [44, 24],
      [48, 24],
      [112, 48],
    ] as const) {
      const html = renderToStaticMarkup(
        <TierFrame tier={tier} art="relic-rosetta" size={size} glyphSize={requested} />,
      );
      const plate = Number(html.match(/--glyph-size:(\d+)px/)![1]);
      const rimSize = Number(html.match(/--rim-size:(\d+)px/)![1]);
      expect(html).toContain(`width:${requested}px;height:${requested}px`);
      if (tier === 'mythic' && requested === 24) expect(rimSize).toBe(56);
      const coords = tierShape(tier).match(/\d+/g)!.map(Number);
      const points = Array.from({ length: coords.length / 2 }, (_, i) => [
        (coords[i * 2] * rimSize) / 100,
        (coords[i * 2 + 1] * rimSize) / 100,
      ]);
      for (let edge = 0; edge < points.length; edge++) {
        const a = points[edge],
          b = points[(edge + 1) % points.length];
        for (let step = 0; step <= 100; step++) {
          const x = a[0] + ((b[0] - a[0]) * step) / 100 - rimSize / 2;
          const y = a[1] + ((b[1] - a[1]) * step) / 100 - rimSize / 2;
          // The square expanded by 1px conservatively includes the entire 2px rim stroke.
          expect(
            Math.max(Math.abs(x), Math.abs(y)),
            `${tier}, frame ${size}, plate ${plate}`,
          ).toBeGreaterThan(plate / 2 + 1);
        }
      }
    }
  }
});

it('centres an overflowing Mythic rim around a full-size glyph without changing the tile hit area', () => {
  const html = renderToStaticMarkup(<TierFrame tier="mythic" art="relic-rosetta" size={44} glyphSize={24} />);
  expect(html).toContain('width:44px;height:44px');
  expect(html).toContain('--rim-size:56px');
  expect(html).toContain('width:24px;height:24px');
  const world = renderToStaticMarkup(
    <TierFrame tier="mythic" art="relic-rosetta" size={32} glyphSize={12} />,
  );
  expect(world).toContain('--rim-size:32px');
  expect(world).toContain('width:12px;height:12px');
});

it('contains every glyph corner within even the circular painted well', () => {
  for (const glyphSize of [12, 24, 48] as const) {
    for (const art of ['relic-rosetta', 'el:Cu:29']) {
      const html = renderToStaticMarkup(
        <TierFrame tier="mythic" art={art} size={44} glyphSize={glyphSize} />,
      );
      const plate = Number(html.match(/--glyph-size:(\d+)px/)![1]);
      const well = Number(html.match(/--glyph-well-size:(\d+)px/)![1]);
      expect(well / 2).toBeGreaterThanOrEqual((Math.SQRT2 * plate) / 2 + 1);
    }
  }
});
