// Original 24px sprites. These drawing commands run only when baking the inventory sheet.
export const SIDE = 24;
export const palette: Readonly<Record<string, string>> = {
  k: '#17142f',
  v: '#523587',
  V: '#9474e8',
  P: '#d9b1ff',
  m: '#732445',
  R: '#cc3844',
  F: '#fb5b34',
  o: '#ff9235',
  g: '#ffc448',
  y: '#fff28c',
  w: '#fffce3',
  d: '#643039',
  t: '#aa5438',
  h: '#e99251',
  c: '#ffdaa2',
  n: '#303256',
  a: '#5e73a2',
  b: '#a1b7d8',
  i: '#dbf6ff',
  B: '#355cd9',
  S: '#59acfa',
  C: '#5befe9',
  T: '#19626e',
  G: '#27a474',
  L: '#afdf58',
  M: '#82f8b4',
  p: '#ff79b0',
};

export interface Brush {
  p(x: number, y: number, ink: string): void;
  r(x: number, y: number, w: number, h: number, ink: string): void;
  l(x1: number, y1: number, x2: number, y2: number, ink: string, width?: number): void;
  e(x: number, y: number, rx: number, ry: number, ink: string): void;
  f(coords: readonly number[], ink: string): void;
  s(x: number, y: number, rows: readonly string[]): void;
}
export type Draw = (brush: Brush) => void;

export function paint(draw: Draw) {
  const pixels = new Array<string>(SIDE * SIDE).fill('');
  const p: Brush['p'] = (x, y, ink) => {
    if (ink === '.') return;
    const color = palette[ink] ?? ink;
    if (!/^#[a-f0-9]{6}$/i.test(color)) throw Error('Invalid ink ' + ink);
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < SIDE && y >= 0 && y < SIDE) pixels[y * SIDE + x] = color;
  };
  const r: Brush['r'] = (x, y, w, h, ink) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, ink);
  };
  const l: Brush['l'] = (x1, y1, x2, y2, ink, width = 1) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i++)
      r(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps, width, width, ink);
  };
  const e: Brush['e'] = (x, y, rx, ry, ink) => {
    for (let j = -ry; j <= ry; j++)
      for (let i = -rx; i <= rx; i++) {
        if ((i / (rx + 0.25)) ** 2 + (j / (ry + 0.25)) ** 2 <= 1) p(x + i, y + j, ink);
      }
  };
  const f: Brush['f'] = (coords, ink) => {
    // Scanline fill with inclusive edges so narrow diagonal details have no gaps.
    for (let y = 0; y < SIDE; y++) {
      const crossings: number[] = [];
      for (let i = 0; i < coords.length; i += 2) {
        const j = (i + 2) % coords.length,
          x1 = coords[i],
          y1 = coords[i + 1],
          x2 = coords[j],
          y2 = coords[j + 1];
        if (y1 > y !== y2 > y) crossings.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2)
        for (let x = Math.ceil(crossings[i]); x <= crossings[i + 1]; x++) p(x, y, ink);
    }
    for (let i = 0; i < coords.length; i += 2) {
      const j = (i + 2) % coords.length;
      l(coords[i], coords[i + 1], coords[j], coords[j + 1], ink);
    }
  };
  const s: Brush['s'] = (x, y, rows) =>
    rows.forEach((row, j) => [...row].forEach((ink, i) => p(x + i, y + j, ink)));
  draw({ p, r, l, e, f, s });
  return pixels.map((ink, i) => {
    const x = i % SIDE;
    const edge =
      (x > 0 && pixels[i - 1]) || (x < SIDE - 1 && pixels[i + 1]) || pixels[i - SIDE] || pixels[i + SIDE];
    return ink || (edge ? palette.k : '');
  });
}
