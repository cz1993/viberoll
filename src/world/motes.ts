// Squad motes: one glowing square per deployed model, orbiting the fire; the maintainers fly to a bug and hammer it.
// Pure update + draw, ported from the prototype's updateMotes/drawMotes. The caller turns hits into bits and sound.
import type { Quirk } from '../engine';
import { dot, look, soft } from './look';
import type { Pt } from './parts';

export interface Mote {
  x: number;
  y: number;
  trail: Pt[];
  hitAt: number;
  color: string;
  fix: Quirk | null;
  /** A walk to a site and back along its path (villagers, 2026-10-23). */
  walk: { to: Pt; t0: number; dur: number } | null;
}
export interface MoteInputs {
  now: number;
  dt: number;
  members: { id: string; color: string }[];
  review: { t0: number; dur: number } | null;
  clock: number;
  quirks: readonly Quirk[];
  hidden: Record<string, unknown>;
  maint: number;
  maintUnlocked: boolean;
  /** Path ends the villagers may walk to (sites with a path to the hearth). */
  sites?: Pt[];
}
export interface MoteHit {
  memberId: string;
  quirk: Quirk;
  color: string;
}

/** Steps every mote toward its orbit slot or its bug; returns the hammer hits landed this frame. */
export function updateMotes(motes: Record<string, Mote>, inp: MoteInputs): MoteHit[] {
  const { now, dt, members, review: rv, clock, quirks, hidden } = inp,
    n = members.length,
    ids = members.map((m) => m.id);
  for (const k of Object.keys(motes)) if (!ids.includes(k)) delete motes[k];
  const rvi = rv
    ? Math.max(0, Math.min(quirks.length - 1, Math.floor(((clock - rv.t0) / rv.dur) * quirks.length)))
    : -1;
  const bug = rv ? quirks[rvi] : quirks.find((q) => !hidden[q.id]);
  const nFix =
    rv && bug
      ? n
      : bug && inp.maintUnlocked && inp.maint > 0
        ? Math.min(n, Math.max(1, Math.round((inp.maint / 0.8) * n)))
        : 0;
  const hits: MoteHit[] = [];
  members.forEach((mem, i) => {
    let m = motes[mem.id];
    if (!m)
      m = motes[mem.id] = { x: 720, y: 400, trail: [], hitAt: 0, color: mem.color, fix: null, walk: null };
    m.color = mem.color;
    m.fix = i >= n - nFix ? (bug ?? null) : null;
    let tx: number, ty: number, k: number;
    if (m.fix) {
      const j = n - 1 - i;
      tx = m.fix.at[0] + (j % 2 ? 18 : -18);
      ty = m.fix.at[1] - 16 + Math.sin(now / 260 + i) * 3;
      k = 1 - Math.exp(-dt * 3);
    } else if (m.walk || (inp.sites?.length && Math.random() < dt * 0.06)) {
      // Walk out along the path, linger, walk back: a villager going about the island.
      if (!m.walk) {
        const sites = inp.sites!;
        m.walk = {
          to: sites[Math.floor(Math.random() * sites.length)],
          t0: now,
          dur: 7000 + Math.random() * 3000,
        };
      }
      const w = m.walk,
        u = (now - w.t0) / w.dur,
        hearth: Pt = [720, 418],
        cxp = (w.to[0] + hearth[0]) / 2 + 20,
        cyp = (w.to[1] + hearth[1]) / 2 + 20;
      const along = (e: number): Pt => {
        const v = 1 - e;
        return [
          v * v * hearth[0] + 2 * v * e * cxp + e * e * w.to[0],
          v * v * hearth[1] + 2 * v * e * cyp + e * e * w.to[1],
        ];
      };
      const e = u < 0.4 ? u / 0.4 : u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
      const [px, py] = along(Math.max(0, Math.min(1, e)));
      tx = px + (u >= 0.4 && u < 0.6 ? Math.sin(now / 300 + i) * 6 : 0);
      ty = py - 6;
      k = 1 - Math.exp(-dt * 6);
      if (u >= 1) m.walk = null;
    } else {
      const a = now / 1700 + (i * Math.PI * 2) / n;
      tx = 720 + Math.cos(a) * 82;
      ty = 404 + Math.sin(a) * 30;
      k = 1 - Math.exp(-dt * 5);
    }
    m.x += (tx - m.x) * k;
    m.y += (ty - m.y) * k;
    m.trail.push([m.x, m.y]);
    if (m.trail.length > 6) m.trail.shift();
    if (m.fix && Math.hypot(tx - m.x, ty - m.y) < 6 && now - m.hitAt > 420) {
      m.hitAt = now;
      hits.push({ memberId: mem.id, quirk: m.fix, color: m.color });
    }
  });
  return hits;
}

export function drawMotes(ctx: CanvasRenderingContext2D, motes: Record<string, Mote>): void {
  const paint = look() === 'paint';
  for (const m of Object.values(motes)) {
    if (!paint)
      m.trail.forEach(([x, y], k) => {
        ctx.globalAlpha = ((k + 1) / m.trail.length) * 0.35;
        dot(ctx, x, y, 4, m.color);
      });
    if (paint) {
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y + 5, 5, 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#000';
      ctx.fill();
      ctx.globalAlpha = 1;
      soft(ctx, m.x, m.y, 12, m.color, 0.5);
    } else {
      ctx.globalAlpha = 0.2;
      dot(ctx, m.x, m.y, 14, m.color);
    }
    ctx.globalAlpha = 1;
    dot(ctx, m.x, m.y, paint ? 7 : 6, m.color);
    dot(ctx, m.x - (paint ? 1 : 0), m.y - (paint ? 1.5 : 0), paint ? 3 : 2, '#ffffff');
  }
}
