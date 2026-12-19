import { describe, expect, it, vi } from 'vitest';
import { createState, derive } from '../../engine';
import { buildAfx, hashPh } from '../artifactFx';
import { clusterHoleRadius, fireClearing, fogAlpha, holeRadiusAt, HOLE_GROW_MS } from '../fog';
import { landmarkEase } from '../landmarks';
import { updateMotes, type Mote } from '../motes';
import { Parts } from '../parts';

/** A 2D context stub that records the calls the particle drawer makes. */
function ctxStub() {
  const calls: string[] = [];
  const rec =
    (name: string) =>
    (..._a: unknown[]) => {
      void _a;
      calls.push(name);
    };
  const ctx = {
    calls,
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    fillRect: rec('fillRect'),
    strokeRect: rec('strokeRect'),
    fillText: rec('fillText'),
    save: rec('save'),
    restore: rec('restore'),
    beginPath: rec('beginPath'),
    rect: rec('rect'),
    clip: rec('clip'),
    moveTo: rec('moveTo'),
    lineTo: rec('lineTo'),
    closePath: rec('closePath'),
    fill: rec('fill'),
    createLinearGradient: () => ({ addColorStop: rec('stop') }),
  };
  return ctx as unknown as CanvasRenderingContext2D & { calls: string[] };
}

describe('particles', () => {
  it('a burst makes n bits that fall under gravity and die after their lifetime', () => {
    const P = new Parts();
    P.burst(100, 100, '#fff', 12, false, 0);
    expect(P.list).toHaveLength(12);
    const fx = ctxStub();
    P.draw(fx, null, 500);
    expect(fx.calls.filter((c) => c === 'fillRect')).toHaveLength(12);
    P.draw(fx, null, 5000);
    expect(P.list).toHaveLength(0);
  });
  it('a spark leaves a landing ring when it arrives, unless quiet', () => {
    const P = new Parts();
    P.spark({ x0: 0, y0: 0, x1: 100, y1: 100, cx: 50, cy: 0, t0: 0, dur: 100, color: '#fff' });
    P.spark({ x0: 0, y0: 0, x1: 100, y1: 100, cx: 50, cy: 0, t0: 0, dur: 100, color: '#fff', quiet: true });
    P.draw(ctxStub(), null, 50);
    expect(P.list).toHaveLength(2);
    P.draw(ctxStub(), null, 150);
    expect(P.list.map((p) => p.type)).toEqual(['ring']);
  });
  it('top parts draw on the top canvas and are kept while it is missing', () => {
    const P = new Parts();
    P.floatText(10, 10, '+3', '#fff', true, 0);
    const fx = ctxStub(),
      top = ctxStub();
    P.draw(fx, null, 100);
    expect(P.list).toHaveLength(1);
    expect(fx.calls).toHaveLength(0);
    P.draw(fx, top, 200);
    expect(top.calls.filter((c) => c === 'fillText')).toHaveLength(2);
  });
});

describe('fog geometry', () => {
  it('is nearly solid before the first find and thins with the chapter', () => {
    expect(fogAlpha(true, 0.87, false)).toBe(0.95);
    // Stone-age static sits at 0.48 + fog × 0.35; the painted mist is thinner (0.40 + fog × 0.35).
    expect(fogAlpha(false, 0.87, false)).toBeCloseTo(0.48 + 0.87 * 0.35);
    expect(fogAlpha(false, 0.2, true)).toBeCloseTo(0.48 + 0.2 * 0.35 + 0.04);
    expect(fogAlpha(false, 0.87, false, true)).toBeCloseTo(0.4 + 0.87 * 0.35);
  });
  it('the clearing around the fire grows by chapter and animates through a reveal', () => {
    expect(fireClearing(true, 0, null, 0)).toBe(40);
    expect(fireClearing(false, 2, null, 0)).toBe(146);
    const mid = fireClearing(false, 2, { from: 128, to: 146, t0: 0 }, 900);
    expect(mid).toBeGreaterThan(128);
    expect(mid).toBeLessThan(146);
    expect(fireClearing(false, 2, { from: 128, to: 146, t0: 0 }, 5000)).toBe(146);
  });
  it('holes grow in over 1.1 s and constellation holes scale with set size', () => {
    const h = { x: 0, y: 0, r: 52, t0: 0 };
    expect(holeRadiusAt(h, 0)).toBe(0);
    expect(holeRadiusAt(h, HOLE_GROW_MS)).toBe(52);
    expect(holeRadiusAt(h, HOLE_GROW_MS / 2)).toBeGreaterThan(26);
    expect([clusterHoleRadius(3), clusterHoleRadius(4), clusterHoleRadius(6)]).toEqual([74, 86, 96]);
    expect(landmarkEase(0, 1000)).toBe(1);
    expect(landmarkEase(1000, 0)).toBe(0);
  });
});

describe('motes', () => {
  const quirk = { id: 'q1', name: 'x', fam: 'offby' as never, w: 1, e: 1, at: [560, 342] as const, born: 0 };
  it('orbit the fire when there is nothing to fix, and keep a six-point trail', () => {
    const motes: Record<string, Mote> = {};
    for (let i = 0; i < 60; i++)
      updateMotes(motes, {
        now: i * 16,
        dt: 0.016,
        members: [{ id: 'ember', color: '#f00' }],
        review: null,
        clock: 0,
        quirks: [],
        hidden: {},
        maint: 0,
        maintUnlocked: false,
      });
    const m = motes.ember;
    expect(Math.hypot(m.x - 720, m.y - 404)).toBeGreaterThan(20);
    expect(m.trail).toHaveLength(6);
    expect(m.fix).toBeNull();
  });
  it('with sites to visit, an idle mote walks a path out to a site, lingers and comes back', () => {
    const motes: Record<string, Mote> = {};
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0); // always start a walk, always the first site
    let farthest = 0;
    for (let i = 0; i < 1200; i++) {
      const t = i * 16;
      updateMotes(motes, {
        now: t,
        dt: 0.016,
        members: [{ id: 'ember', color: '#f00' }],
        review: null,
        clock: 0,
        quirks: [],
        hidden: {},
        maint: 0,
        maintUnlocked: false,
        sites: [[400, 160]],
      });
      farthest = Math.max(farthest, Math.hypot(motes.ember.x - 720, motes.ember.y - 418));
    }
    rnd.mockRestore();
    // A 7 s walk (random 0) reaches the site around 2.8 s in and is home by 7 s.
    expect(farthest).toBeGreaterThan(300);
    expect(motes.ember.walk === null || motes.ember.walk.t0 > 7000).toBe(true);
  });
  it('the maintainers fly to the oldest visible bug and hammer it every 420 ms', () => {
    const motes: Record<string, Mote> = {};
    let hits = 0;
    for (let i = 0; i < 400; i++)
      hits += updateMotes(motes, {
        now: i * 16,
        dt: 0.016,
        members: [
          { id: 'a', color: '#f00' },
          { id: 'b', color: '#0f0' },
        ],
        review: null,
        clock: 0,
        quirks: [quirk],
        hidden: {},
        maint: 0.4,
        maintUnlocked: true,
      }).length;
    expect(motes.b.fix).toBe(quirk);
    expect(motes.a.fix).toBeNull();
    expect(hits).toBeGreaterThan(3);
    expect(Math.abs(motes.b.x - 560)).toBeLessThan(30);
  });
  it('during a review every mote works the bug under review', () => {
    const motes: Record<string, Mote> = {};
    updateMotes(motes, {
      now: 0,
      dt: 0.016,
      members: [
        { id: 'a', color: '#f00' },
        { id: 'b', color: '#0f0' },
      ],
      review: { t0: 0, dur: 10 },
      clock: 1,
      quirks: [quirk],
      hidden: {},
      maint: 0,
      maintUnlocked: true,
    });
    expect(motes.a.fix).toBe(quirk);
    expect(motes.b.fix).toBe(quirk);
  });
});

describe('artifact fx', () => {
  it('builds pulsing edges for found pairs and pins for every visible artifact', () => {
    const g = createState('sandbox', 1),
      d = derive(g);
    const A = buildAfx(g, d, {});
    expect(A.pins.length).toBe(Object.keys(g.owned).length);
    expect(A.edges.length).toBeGreaterThan(0);
    const hiddenAll = Object.fromEntries(Object.keys(g.owned).map((k) => [k, 1]));
    expect(buildAfx(g, d, hiddenAll).pins).toHaveLength(0);
    expect(hashPh('stone')).toBe(hashPh('stone'));
    expect(hashPh('stone')).toBeLessThan(5000);
  });
  it('marks earlier ages’ artifacts as the old quarter and skips their mastered halos', () => {
    const g = createState('sandbox', 1),
      d0 = derive(g);
    expect(buildAfx(g, d0, {}).pins.some((p) => p.old)).toBe(false);
    const later = { ...g, age: 1 },
      A = buildAfx(later, derive(later), {});
    expect(A.pins.length).toBeGreaterThan(0);
    expect(A.pins.every((p) => p.old)).toBe(true);
    expect(A.edges.every((e) => e.old)).toBe(true);
    expect(A.halos).toHaveLength(0);
  });
});
