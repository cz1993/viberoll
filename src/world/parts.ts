// Particles, ported 1:1 from the design prototype: one list, each part timed in wall-clock ms, drawn on the
// `fx` canvas (above the world, below the HUD) or, when `top` is set, on the `top` canvas above everything.
import { dot, look, ringShape, soft } from './look';

export type Pt = [number, number];
interface Base {
  t0: number;
  dur: number;
  top?: boolean;
}
export interface Spark extends Base {
  type: 'spark';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  color: string;
  trail: Pt[];
  /** No landing ring at the end. */
  quiet?: boolean;
}
export interface Ring extends Base {
  type: 'ring';
  x: number;
  y: number;
  color: string;
  r0: number;
  r1: number;
}
export interface Bit extends Base {
  type: 'bit';
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  s: number;
  color: string;
}
export interface TextPart extends Base {
  type: 'text';
  x: number;
  y: number;
  text: string;
  color: string;
}
export interface Flash extends Base {
  type: 'flash';
  color: string;
}
export interface Sheen extends Base {
  type: 'sheen';
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Part = Spark | Ring | Bit | TextPart | Flash | Sheen;
type Ctx = CanvasRenderingContext2D;

export class Parts {
  list: Part[] = [];
  push(p: Part): void {
    this.list.push(p);
  }
  ring(
    x: number,
    y: number,
    color: string,
    r0: number,
    r1: number,
    dur: number,
    top = false,
    now = performance.now(),
  ): void {
    this.push({ type: 'ring', x, y, color, r0, r1, t0: now, dur, top });
  }
  floatText(x: number, y: number, text: string, color: string, top = false, now = performance.now()): void {
    this.push({ type: 'text', x, y, text, color, t0: now, dur: 1100, top });
  }
  burst(x: number, y: number, color: string, n: number, top = false, now = performance.now()): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 120 + Math.random() * 380;
      this.push({
        type: 'bit',
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: 140,
        s: Math.random() < 0.3 ? 5 : 3,
        color: Math.random() < 0.3 ? '#ffffff' : color,
        t0: now,
        dur: 700 + Math.random() * 600,
        top,
      });
    }
  }
  debris(x: number, y: number, color: string, n: number, top = false, now = performance.now()): void {
    for (let i = 0; i < n; i++)
      this.push({
        type: 'bit',
        x: x + (Math.random() - 0.5) * 80,
        y: y + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 60,
        vy: 20 + Math.random() * 60,
        g: 380,
        s: 3 + ((Math.random() * 3) | 0),
        color,
        t0: now,
        dur: 600 + Math.random() * 300,
        top,
      });
  }
  /** Stone dust from the bottom edge of a HUD slab grinding into place (x0, bottom y, width, in stage px). */
  dust(x0: number, y: number, w: number, now = performance.now()): void {
    for (let i = 0; i < 22; i++)
      this.push({
        type: 'bit',
        top: true,
        x: x0 + Math.random() * w,
        y: y - 4,
        vx: (Math.random() - 0.5) * 120,
        vy: -40 - Math.random() * 90,
        g: 260,
        s: 2 + ((Math.random() * 3) | 0),
        color: Math.random() < 0.5 ? '#5a5047' : '#c9bfae',
        t0: now,
        dur: 500 + Math.random() * 400,
      });
  }
  spark(o: Omit<Spark, 'type' | 'trail'>): void {
    this.push({ type: 'spark', trail: [], ...o });
  }
  flash(color: string, dur = 420, now = performance.now()): void {
    this.push({ type: 'flash', top: true, color, t0: now, dur });
  }
  sheen(x: number, y: number, w: number, h: number, delay: number, now = performance.now()): void {
    this.push({ type: 'sheen', top: true, x, y, w, h, t0: now + delay, dur: 760 });
  }

  /** Draws every live part and prunes the dead ones. Parts whose canvas is missing are kept but not drawn. */
  draw(fx: Ctx | null, top: Ctx | null, now: number): void {
    const list = this.list;
    this.list = [];
    const keep: Part[] = [];
    for (const p of list) {
      const t = (now - p.t0) / p.dur,
        ctx = p.top ? top : fx;
      if (t < 0) {
        keep.push(p);
        continue;
      }
      if (t >= 1) {
        if (p.type === 'spark' && !p.quiet) this.ring(p.x1, p.y1, p.color, 2, 16, 320, p.top, now);
        continue;
      }
      keep.push(p);
      if (!ctx) continue;
      switch (p.type) {
        case 'spark': {
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
            u = 1 - e,
            x = u * u * p.x0 + 2 * u * e * p.cx + e * e * p.x1,
            y = u * u * p.y0 + 2 * u * e * p.cy + e * e * p.y1;
          p.trail.push([x, y]);
          if (p.trail.length > 8) p.trail.shift();
          p.trail.forEach(([tx, ty], k) => {
            ctx.globalAlpha = ((k + 1) / p.trail.length) * 0.55;
            dot(ctx, tx, ty, 3, p.color);
          });
          ctx.globalAlpha = 1;
          soft(ctx, x, y, 10, p.color, 0.6);
          dot(ctx, x, y, 5, '#fff8dc');
          break;
        }
        case 'ring': {
          const s = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - t, 3));
          ctx.globalAlpha = 1 - t;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ringShape(ctx, p.x, p.y, s);
          ctx.globalAlpha = 1;
          break;
        }
        case 'bit': {
          const s = (now - p.t0) / 1000,
            x = p.x + p.vx * s,
            y = p.y + p.vy * s + p.g * s * s;
          ctx.globalAlpha = 1 - t;
          dot(ctx, x + p.s / 2, y + p.s / 2, p.s, p.color);
          ctx.globalAlpha = 1;
          break;
        }
        case 'text': {
          const y = p.y - t * 34;
          ctx.globalAlpha = t < 0.12 ? t / 0.12 : 1 - Math.max(0, (t - 0.6) / 0.4);
          ctx.font = look() === 'pixel' ? '10px "Press Start 2P"' : 'bold 13px Cinzel, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0d0b0a';
          ctx.fillText(p.text, p.x + 1, y + 2);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, y);
          ctx.globalAlpha = 1;
          break;
        }
        case 'flash':
          ctx.globalAlpha = (1 - t) * 0.28;
          ctx.fillStyle = p.color;
          ctx.fillRect(0, 0, 1440, 900);
          ctx.globalAlpha = 1;
          break;
        case 'sheen': {
          const bx = p.x - 120 + (p.w + 240) * t;
          ctx.save();
          ctx.beginPath();
          ctx.rect(p.x, p.y, p.w, p.h);
          ctx.clip();
          ctx.globalAlpha = 0.4 * Math.sin(Math.PI * t);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(bx, p.y);
          ctx.lineTo(bx + 60, p.y);
          ctx.lineTo(bx + 20, p.y + p.h);
          ctx.lineTo(bx - 40, p.y + p.h);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.globalAlpha = 1;
          break;
        }
      }
    }
    this.list = keep.concat(this.list);
  }
}
