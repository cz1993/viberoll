// One signature building per set: the thing you see at the site's centre once its first bonus stage is reached
// (and, small, from the first piece). Composed from the kit primitives so both looks draw it.
import type { SetId } from '../engine';
import { Brush, banner, boat, fieldRows, hut, smoke, stone, tower, tree, wallSeg } from './kits';

export type Sig = (b: Brush, x: number, y: number, lit: boolean, now: number, accent: string) => void;

const P = (b: Brush) => b.pal;
const glowIf = (b: Brush, lit: boolean, x: number, y: number, r: number, now: number, color?: string) => {
  if (lit) b.glow(x, y, r, color ?? b.pal.window, now, true);
};
/** A dome on a drum. */
const dome = (b: Brush, x: number, y: number, w: number, h: number, color: string) => {
  b.shadow(x, y + 2, w * 0.7, 6);
  b.rect(x - w / 2, y - h, w, h, P(b).wall, true);
  b.ellipse(x, y - h, w / 2, w / 3, color);
};
/** A tall pointed spire. */
const spire = (b: Brush, x: number, y: number, w: number, h: number, color: string) => {
  b.rect(x - w / 2, y - h * 0.55, w, h * 0.55, P(b).wall, true);
  b.poly(
    [
      [x - w / 2 - 2, y - h * 0.55],
      [x, y - h],
      [x + w / 2 + 2, y - h * 0.55],
    ],
    color,
    true,
  );
};
const columns = (b: Brush, x: number, y: number, w: number, h: number) => {
  b.shadow(x, y + 2, w * 0.7, 6);
  b.rect(x - w / 2, y - 4, w, 4, P(b).stoneDark);
  for (let i = 0; i <= 4; i++) b.rect(x - w / 2 + 2 + (i * (w - 8)) / 4, y - h, 4, h - 4, P(b).monument);
  b.poly(
    [
      [x - w / 2 - 2, y - h],
      [x, y - h - 10],
      [x + w / 2 + 2, y - h],
    ],
    P(b).stone,
    true,
  );
};
const chimney = (b: Brush, x: number, y: number, h: number, lit: boolean, now: number) => {
  b.rect(x - 4, y - h, 8, h, P(b).stoneDark, true);
  if (lit) smoke(b, x, y - h - 4, now);
};
const cabinet = (
  b: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  lit: boolean,
  now: number,
  lights = 4,
) => {
  b.shadow(x, y + 2, w * 0.7, 5);
  b.rect(x - w / 2, y - h, w, h, P(b).wallDark, true);
  for (let i = 0; i < lights; i++) {
    const yy = y - h + 6 + (i * (h - 12)) / Math.max(1, lights - 1);
    if (lit) b.glow(x, yy, 3, i % 2 ? P(b).window : accentOf(b), now, i % 3 === 0);
    else b.rect(x - 2, yy - 2, 4, 4, P(b).stoneDark);
  }
};
const accentOf = (b: Brush) => b.pal.flame;
const mast = (b: Brush, x: number, y: number, h: number, lit: boolean, now: number) => {
  b.rect(x - 1, y - h, 2, h, P(b).stone);
  b.rect(x - 8, y - h + 6, 16, 2, P(b).stone);
  b.rect(x - 5, y - h + 14, 10, 2, P(b).stone);
  glowIf(b, lit, x, y - h - 2, 3, now, '#ff5a5a');
};
const dish = (b: Brush, x: number, y: number, r: number, lit: boolean, now: number) => {
  b.rect(x - 2, y - r, 4, r, P(b).stone);
  b.ellipse(x, y - r - 4, r, r * 0.45, P(b).monument);
  b.ellipse(x, y - r - 6, r * 0.8, r * 0.3, P(b).wallDark);
  glowIf(b, lit, x, y - r - 12, 3, now);
};
const web = (b: Brush, x: number, y: number, r: number, lit: boolean, now: number, accent: string) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + now / 4000;
    pts.push([x + Math.cos(a) * r, y - r * 0.9 + Math.sin(a) * r * 0.5]);
  }
  const c = b.ctx;
  c.strokeStyle = lit ? accent : P(b).stone;
  c.lineWidth = 1.5;
  c.globalAlpha *= 0.8;
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      c.beginPath();
      c.moveTo(pts[i][0], pts[i][1]);
      c.lineTo(pts[j][0], pts[j][1]);
      c.stroke();
    }
  c.globalAlpha /= 0.8;
  for (const [px, py] of pts) b.glow(px, py, 3, lit ? accent : P(b).monument, now, false);
};

export const SIGNATURE: Record<SetId, Sig> = {
  // ---- Stone age ----
  firebearers: (b, x, y, lit, now) => {
    for (let i = -1; i <= 1; i++) {
      b.rect(x + i * 12 - 1, y - 22, 2, 22, P(b).woodDark);
      glowIf(b, true, x + i * 12, y - 24, lit ? 5 : 3, now, P(b).fire);
    }
  },
  painters: (b, x, y, lit, now, accent) => {
    stone(b, x, y, 44, 26);
    for (let i = 0; i < 5; i++)
      b.rect(x - 16 + i * 8, y - 18 + (i % 2) * 4, 4, 4, i % 2 ? accent : P(b).roof);
    glowIf(b, lit, x - 14, y - 6, 4, now);
  },
  rhythm: (b, x, y, lit, now) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      stone(b, x + Math.cos(a) * 16, y + Math.sin(a) * 7, 8, 8 + (i % 2) * 4);
    }
    b.ellipse(x, y - 4, 10, 5, P(b).woodDark);
    glowIf(b, lit, x, y - 6, 4, now, P(b).fire);
  },
  words: (b, x, y, lit, now, accent) => {
    stone(b, x, y, 12, 30);
    for (let i = 0; i < 4; i++) b.rect(x - 3, y - 26 + i * 6, 6, 2, lit ? accent : P(b).stoneDark);
    glowIf(b, lit, x, y - 34, 3, now, accent);
  },
  tales: (b, x, y, lit, now) => {
    hut(b, x, y, 30, 16, lit, now);
    b.ellipse(x, y + 12, 8, 3, P(b).woodDark);
    glowIf(b, lit, x, y + 10, 4, now, P(b).fire);
  },
  farm: (b, x, y, lit) => {
    fieldRows(b, x, y, 50, 22, 4, lit);
    b.rect(x - 4, y - 26, 8, 14, P(b).wood, true);
    b.poly(
      [
        [x - 8, y - 26],
        [x, y - 34],
        [x + 8, y - 26],
      ],
      P(b).roof,
    );
  },
  tribe: (b, x, y, lit, now, accent) => {
    wallSeg(b, x - 30, y + 10, x + 30, y + 10, 10);
    b.rect(x - 2, y - 36, 4, 46, P(b).woodDark);
    b.rect(x - 7, y - 30, 14, 6, P(b).roof);
    b.rect(x - 5, y - 22, 10, 5, accent);
    glowIf(b, lit, x, y - 40, 4, now, accent);
  },
  reckon: (b, x, y, lit, now, accent) => {
    for (let i = 0; i < 7; i++) stone(b, x - 24 + i * 8, y, 4, 10 + ((i * 5) % 11));
    glowIf(b, lit, x, y - 28, 3, now, accent);
  },
  ore: (b, x, y, lit, now) => {
    dome(b, x, y, 26, 14, P(b).roofDark);
    chimney(b, x + 10, y - 10, 16, lit, now);
    glowIf(b, lit, x, y - 6, 5, now, P(b).fire);
  },
  wonders: (b, x, y, lit, now, accent) => {
    tower(b, x, y, 22, 50, lit, now);
    banner(b, x + 3, y - 50, accent);
  },
  pair: (b, x, y, lit, now) => {
    stone(b, x - 10, y, 14, 12);
    stone(b, x + 10, y, 14, 16);
    glowIf(b, lit, x, y - 20, 3, now);
  },
  hearth: (b, x, y, lit, now) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.rect(x + Math.cos(a) * 16 - 2, y + Math.sin(a) * 7 - 2, 4, 4, P(b).stone);
    }
    glowIf(b, true, x, y - 6, lit ? 7 : 4, now, P(b).fire);
  },
  kit: (b, x, y, lit, now) => {
    b.rect(x - 16, y - 2, 32, 4, P(b).wood);
    for (let i = 0; i < 3; i++) b.rect(x - 12 + i * 10, y - 12, 2, 10, P(b).woodDark);
    b.poly(
      [
        [x - 16, y - 12],
        [x, y - 22],
        [x + 16, y - 12],
      ],
      P(b).wallDark,
      true,
    );
    glowIf(b, lit, x, y - 6, 3, now);
  },
  gather: (b, x, y) => {
    tree(b, x - 14, y + 2, 22);
    tree(b, x + 12, y - 2, 26);
    b.rect(x - 4, y, 8, 4, P(b).crop);
  },
  // ---- Brass & Paper ----
  scribes: (b, x, y, lit, now, accent) => {
    hut(b, x, y, 34, 20, lit, now, P(b).wallDark);
    b.rect(x - 10, y - 30, 20, 4, P(b).monument);
    b.rect(x - 8, y - 34, 16, 4, accent);
  },
  forge: (b, x, y, lit, now) => {
    hut(b, x, y, 36, 20, lit, now, P(b).stoneDark);
    chimney(b, x + 12, y - 16, 20, lit, now);
    glowIf(b, lit, x - 8, y - 6, 6, now, P(b).fire);
  },
  harvest: (b, x, y, lit, now) => {
    tower(b, x, y, 16, 30, lit, now);
    const a = now / 900;
    const c = b.ctx;
    c.strokeStyle = P(b).monument;
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const t = a + (i * Math.PI) / 2;
      c.beginPath();
      c.moveTo(x, y - 30);
      c.lineTo(x + Math.cos(t) * 20, y - 30 + Math.sin(t) * 20);
      c.stroke();
    }
  },
  navigators: (b, x, y, lit, now) => {
    tower(b, x, y, 12, 40, true, now);
    b.ellipse(x, y - 42, 7, 4, lit ? P(b).window : P(b).stone);
    boat(b, x - 20, y + 10, 10, lit, now);
  },
  lawgivers: (b, x, y) => columns(b, x, y, 40, 24),
  geometers: (b, x, y, lit, now, accent) => {
    stone(b, x, y, 36, 6);
    b.poly(
      [
        [x - 14, y - 6],
        [x, y - 30],
        [x + 14, y - 6],
      ],
      P(b).stone,
      true,
    );
    glowIf(b, lit, x, y - 30, 3, now, accent);
  },
  stagecraft: (b, x, y, lit, now, accent) => {
    b.shadow(x, y, 22, 6);
    b.rect(x - 22, y - 6, 44, 6, P(b).wood, true);
    b.rect(x - 22, y - 30, 4, 24, P(b).woodDark);
    b.rect(x + 18, y - 30, 4, 24, P(b).woodDark);
    b.rect(x - 22, y - 32, 44, 4, accent);
    glowIf(b, lit, x, y - 14, 5, now);
  },
  glassworks: (b, x, y, lit, now) => {
    dome(b, x, y, 28, 16, lit ? P(b).window : P(b).monument);
    chimney(b, x - 12, y - 12, 14, lit, now);
  },
  engines: (b, x, y, lit, now) => {
    b.shadow(x, y, 24, 6);
    b.rect(x - 22, y - 18, 44, 18, P(b).wallDark, true);
    chimney(b, x - 14, y - 18, 22, lit, now);
    const a = now / 500,
      c = b.ctx;
    c.strokeStyle = P(b).stone;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x + 8, y - 10, 9, 0, Math.PI * 2);
    c.stroke();
    b.rect(x + 8 + Math.cos(a) * 6 - 2, y - 10 + Math.sin(a) * 6 - 2, 4, 4, P(b).monument);
  },
  merchants: (b, x, y, lit, now, accent) => {
    columns(b, x, y, 30, 18);
    banner(b, x + 18, y, accent);
    glowIf(b, lit, x, y - 8, 4, now);
  },
  wonders1: (b, x, y, lit, now, accent) => {
    spire(b, x, y, 18, 58, accent);
    glowIf(b, lit, x, y - 30, 4, now);
  },
  // ---- Terminal age ----
  coders: (b, x, y, lit, now) => cabinet(b, x, y, 26, 34, lit, now, 5),
  logic: (b, x, y, lit, now, accent) => {
    stone(b, x - 10, y, 8, 22);
    stone(b, x + 10, y, 8, 22);
    b.rect(x - 14, y - 26, 28, 4, P(b).stone);
    glowIf(b, lit, x, y - 12, 4, now, accent);
  },
  silicon: (b, x, y, lit, _now, accent) => {
    b.shadow(x, y, 22, 6);
    b.rect(x - 20, y - 20, 40, 20, P(b).wallDark, true);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++)
        b.rect(x - 16 + i * 9, y - 16 + j * 8, 5, 5, lit && (i + j) % 2 ? accent : P(b).stone);
  },
  power: (b, x, y, lit, now) => mast(b, x, y, 44, lit, now),
  storage: (b, x, y, lit, now) => {
    cabinet(b, x, y, 22, 30, lit, now, 2);
    b.ellipse(x, y - 22, 8, 8, P(b).stone);
    b.ellipse(x, y - 22, 3, 3, P(b).wallDark);
  },
  pixels: (b, x, y, lit, now, accent) => {
    cabinet(b, x, y, 18, 30, false, now, 0);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        b.rect(
          x - 6 + i * 4,
          y - 26 + j * 4,
          3,
          3,
          lit && (i * j + Math.floor(now / 300)) % 2 ? accent : P(b).window,
        );
  },
  terminals: (b, x, y, lit, now) => {
    b.shadow(x, y, 24, 6);
    b.rect(x - 22, y - 14, 44, 14, P(b).wallDark, true);
    for (let i = 0; i < 3; i++) glowIf(b, lit, x - 14 + i * 14, y - 8, 5, now);
  },
  scene: (b, x, y, lit, now, accent) => {
    hut(b, x, y, 30, 16, lit, now, P(b).wallDark);
    mast(b, x + 18, y - 16, 20, lit, now);
    banner(b, x - 14, y - 16, accent);
  },
  canteen: (b, x, y, lit, now, accent) => {
    hut(b, x, y, 26, 14, lit, now, accent);
    if (lit) smoke(b, x, y - 24, now);
  },
  wonders2: (b, x, y, lit, now, accent) => {
    tower(b, x, y, 20, 44, lit, now);
    dish(b, x, y - 44, 12, lit, now);
    glowIf(b, lit, x, y - 60, 3, now, accent);
  },
  // ---- Glass age ----
  browsers: (b, x, y, lit, now, accent) => web(b, x, y, 20, lit, now, accent),
  mobile: (b, x, y, lit, now) => {
    b.shadow(x, y, 10, 4);
    b.rect(x - 8, y - 30, 16, 30, P(b).wallDark, true);
    if (lit) b.glow(x, y - 16, 10, P(b).window, now, false);
    else b.rect(x - 5, y - 26, 10, 20, P(b).stone);
  },
  cloud: (b, x, y, lit, now) => {
    cabinet(b, x - 12, y, 12, 28, lit, now, 4);
    cabinet(b, x, y, 12, 32, lit, now, 5);
    cabinet(b, x + 12, y, 12, 26, lit, now, 4);
  },
  social: (b, x, y, lit, now, accent) => {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      b.glow(x + Math.cos(a) * 16, y - 10 + Math.sin(a) * 8, 5, lit ? accent : P(b).stone, now, false);
    }
    b.glow(x, y - 10, 6, P(b).window, now, lit);
  },
  data: (b, x, y, lit, now, accent) => {
    for (let i = 0; i < 3; i++) b.ellipse(x, y - 6 - i * 9, 14, 5, i % 2 ? P(b).stone : P(b).wallDark);
    glowIf(b, lit, x + 10, y - 24, 3, now, accent);
  },
  learning: (b, x, y, lit, now, accent) => web(b, x, y, 16, lit, now, accent),
  makers: (b, x, y, lit, now) => {
    b.shadow(x, y, 20, 6);
    b.rect(x - 18, y - 6, 36, 6, P(b).stone, true);
    const h = 10 + Math.sin(now / 400) * 3;
    b.rect(x - 2, y - 6 - h, 4, h, P(b).stoneDark);
    b.rect(x - 10, y - 8 - h, 20, 3, P(b).monument);
    glowIf(b, lit, x, y - 12, 3, now);
  },
  security: (b, x, y, lit, now, accent) => {
    wallSeg(b, x - 24, y + 6, x + 24, y + 6, 12);
    b.poly(
      [
        [x - 10, y - 26],
        [x + 10, y - 26],
        [x + 10, y - 10],
        [x, y - 2],
        [x - 10, y - 10],
      ],
      lit ? accent : P(b).stone,
      true,
    );
    glowIf(b, lit, x, y - 16, 3, now);
  },
  wonders3: (b, x, y, lit, now, accent) => {
    spire(b, x, y, 16, 64, lit ? P(b).window : P(b).monument);
    glowIf(b, lit, x, y - 66, 4, now, accent);
  },
};
