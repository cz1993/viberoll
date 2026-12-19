// Idle life on the constellations (prototype buildAfx/drawArtifactFx): pulses running along edges, halos around
// Rare+ pins, sparkles and orbiting motes for SSR and Mythic, lime embers over active sets, dashed halos on mastered ones.
import { dot, ringShape, soft } from './look';
import { NODE, NODES, SETS, SET_ORDER, TIER, TV, gradeOf, type Derived, type State } from '../engine';
import { Parts } from './parts';
import { posOf } from './pos';

export interface AfxEdge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  active: boolean;
  mastered: boolean;
  ph: number;
  /** Both ends belong to an earlier age (the old quarter): drawn at 30%. */
  old: boolean;
}
export interface AfxPin {
  x: number;
  y: number;
  tv: number;
  color: string;
  ph: number;
  setActive: boolean;
  /** An earlier age's artifact: faint ring, no twinkle, orbiters or embers. */
  old: boolean;
}
export interface AfxHalo {
  x: number;
  y: number;
  rx: number;
  ry: number;
  ph: number;
}
/** The old quarter (earlier ages' artifacts) is drawn at this share of its usual strength; its mastered halos are skipped. */
export const OLD_QUARTER_ALPHA = 0.3;

export interface Afx {
  edges: AfxEdge[];
  pins: AfxPin[];
  halos: AfxHalo[];
}

/** A stable per-key phase in ms so animations do not march in lockstep. */
export function hashPh(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  return h % 5000;
}

export function buildAfx(g: State, d: Derived, hidden: Record<string, unknown>): Afx {
  const own = (id: string) => !!g.owned[id] && !hidden[id],
    isOld = (id: string) => NODE[id].age < g.age,
    edges: AfxEdge[] = [],
    pins: AfxPin[] = [],
    halos: AfxHalo[] = [],
    setOf: Record<string, string> = {};
  const sb = Object.fromEntries(d.sets.map((s) => [s.id, s]));
  for (const k of SET_ORDER) for (const p of SETS[k].pieces) if (!setOf[p]) setOf[p] = k;
  for (const k of SET_ORDER) {
    if (SETS[k].ultimate) continue;
    const pcs = SETS[k].pieces,
      st = sb[k];
    if (!st || !pcs.some(own)) continue;
    const mastered = st.mastered && pcs.every(own),
      loop = pcs.length > 2 ? pcs.length : 1;
    for (let i = 0; i < loop; i++) {
      const a = pcs[i],
        b = pcs[(i + 1) % pcs.length];
      if (own(a) && own(b)) {
        const pa = posOf(g, a),
          pb = posOf(g, b);
        edges.push({
          x1: pa[0],
          y1: pa[1],
          x2: pb[0],
          y2: pb[1],
          active: st.stage > 0,
          mastered,
          ph: hashPh(k + i),
          old: isOld(a) && isOld(b),
        });
      }
    }
    if (mastered && !pcs.every(isOld)) {
      const xs = pcs.map((p) => posOf(g, p)[0]),
        ys = pcs.map((p) => posOf(g, p)[1]);
      halos.push({
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
        rx: (Math.max(...xs) - Math.min(...xs)) / 2 + 34,
        ry: (Math.max(...ys) - Math.min(...ys)) / 2 + 26,
        ph: hashPh(k) / 800,
      });
    }
  }
  for (const n of NODES)
    if (own(n.id)) {
      const gr = gradeOf(g, n.id),
        st = setOf[n.id] && sb[setOf[n.id]],
        [x, y] = posOf(g, n.id);
      pins.push({
        x,
        y,
        tv: TV[gr],
        color: TIER[gr].color,
        ph: hashPh(n.id),
        setActive: !!(st && st.stage > 0),
        old: isOld(n.id),
      });
    }
  return { edges, pins, halos };
}

export function drawArtifactFx(ctx: CanvasRenderingContext2D, A: Afx, now: number, parts: Parts): void {
  for (const e of A.edges) {
    const col = e.mastered ? '#b9f26b' : e.active ? '#ffcf77' : '#c9bfae',
      sp = e.mastered ? 1600 : e.active ? 2200 : 3600,
      t = ((now + e.ph) % sp) / sp,
      dim = e.old ? OLD_QUARTER_ALPHA : 1;
    if (e.active || e.mastered) {
      ctx.globalAlpha = dim * ((e.mastered ? 0.32 : 0.2) + 0.14 * Math.sin(now / 350 + e.ph));
      ctx.strokeStyle = col;
      ctx.lineWidth = e.mastered ? 5 : 4;
      ctx.beginPath();
      ctx.moveTo(e.x1, e.y1);
      ctx.lineTo(e.x2, e.y2);
      ctx.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const u = t - k * 0.022;
      if (u < 0) continue;
      const x = e.x1 + (e.x2 - e.x1) * u,
        y = e.y1 + (e.y2 - e.y1) * u,
        sz = k === 0 ? 4 : 3;
      ctx.globalAlpha = dim * (1 - k / 7) * (e.active || e.mastered ? 0.95 : 0.4);
      dot(ctx, x, y, sz, k === 0 ? '#ffffff' : col);
    }
  }
  for (const p of A.pins) {
    const x = p.x,
      y = p.y - 2;
    if (p.tv >= 2) {
      const per = p.tv >= 4 ? 1300 : p.tv === 3 ? 1900 : 2800,
        t = ((now + p.ph) % per) / per,
        s = 14 + t * (p.tv >= 3 ? 22 : 12);
      ctx.globalAlpha = (p.old ? OLD_QUARTER_ALPHA : 1) * (1 - t) * (p.tv >= 3 ? 0.8 : 0.5);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ringShape(ctx, x, y, s);
    }
    if (p.old) continue;
    if (p.tv >= 3) {
      const tw = 0.5 + 0.5 * Math.sin(now / 170 + p.ph),
        L = 3 + tw * 7,
        sx = x + 14,
        sy = y - 14;
      ctx.globalAlpha = 0.5 + 0.5 * tw;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx - L), sy - 1, Math.round(L * 2), 2);
      ctx.fillRect(sx - 1, Math.round(sy - L), 2, Math.round(L * 2));
      const a = now / 650 + p.ph;
      ctx.globalAlpha = 0.9;
      soft(ctx, x + Math.cos(a) * 24, y + Math.sin(a) * 12, 7, p.color, 0.7);
      dot(ctx, x + Math.cos(a) * 24, y + Math.sin(a) * 12, 4, p.color);
    }
    if (p.tv >= 4)
      for (let k = 0; k < 3; k++) {
        const a = now / 850 + p.ph + k * 2.09;
        ctx.globalAlpha = 0.9;
        dot(ctx, x + Math.cos(a) * 32, y + Math.sin(a) * 17, 4, `hsl(${(now / 8 + k * 120) % 360},90%,72%)`);
      }
    if (p.setActive && Math.random() < 0.025)
      parts.push({
        type: 'bit',
        x: x + (Math.random() - 0.5) * 22,
        y: y + 8,
        vx: (Math.random() - 0.5) * 10,
        vy: -26 - Math.random() * 26,
        g: -12,
        s: 2,
        color: '#b9f26b',
        t0: now,
        dur: 950,
      });
  }
  for (const c of A.halos) {
    ctx.globalAlpha = 0.45 + 0.2 * Math.sin(now / 500 + c.ph);
    ctx.strokeStyle = '#b9f26b';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 7]);
    ctx.lineDashOffset = -now / 40;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (Math.random() < 0.05)
      parts.push({
        type: 'bit',
        x: c.x + (Math.random() - 0.5) * c.rx * 1.6,
        y: c.y + c.ry * 0.3,
        vx: 0,
        vy: -40 - Math.random() * 40,
        g: -20,
        s: 2,
        color: Math.random() < 0.5 ? '#b9f26b' : '#ffffff',
        t0: now,
        dur: 1100,
      });
  }
  ctx.globalAlpha = 1;
}
