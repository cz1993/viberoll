// Landmarks: a small animated pixel scene rises where a constellation is mastered (prototype drawLandmark).
// Sets from later ages share a generic cairn until they get their own art.
type Ctx = CanvasRenderingContext2D;

export const LANDMARK_RISE_MS = 1000;
/** 0 → 1 over a second from the moment the set was mastered (eased out). */
export const landmarkEase = (landAt: number, now: number): number => {
  const k = Math.min(1, Math.max(0, (now - landAt) / LANDMARK_RISE_MS));
  return 1 - Math.pow(1 - k, 3);
};

export function drawLandmark(ctx: Ctx, id: string, x: number, y: number, now: number, k: number): void {
  const S = 3 * k,
    t = now / 1000,
    R = (dx: number, dy: number, w: number, h: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(
        Math.round(x + dx * S),
        Math.round(y + dy * S),
        Math.max(1, Math.round(w * S)),
        Math.max(1, Math.round(h * S)),
      );
    };
  ctx.globalAlpha = 0.9;
  switch (id) {
    case 'pair':
      R(-5, 1, 4, 3, '#8a8278');
      R(1, 0, 4, 4, '#6d655b');
      if (Math.sin(t * 9) > 0.3) {
        R(-1, -2, 1, 1, '#fff0ad');
        R(0, -3, 1, 1, '#ffcf77');
      }
      if (Math.sin(t * 7 + 1) > 0.5) R(1, -2, 1, 1, '#ffcf77');
      break;
    case 'hearth':
      R(-6, 3, 12, 2, '#4a2e18');
      for (let i = 0; i < 5; i++) {
        const hh = Math.max(1, Math.round(5 - Math.abs(i - 2) * 1.5 + Math.sin(t * 9 + i * 1.7) * 1.2));
        for (let j = 0; j < hh; j++)
          R(-5 + i * 2.2, 2 - j, 2, 1, j / hh < 0.4 ? '#ffcf77' : j / hh < 0.75 ? '#ff9a4a' : '#ff5a1f');
      }
      break;
    case 'firebearers':
      for (let i = 0; i < 3; i++) {
        const ox = -5 + i * 5,
          f = Math.sin(t * 10 + i * 2) > 0;
        R(ox, -1, 1, 6, '#6b4424');
        R(ox - 0.5, -3, 2, 2, f ? '#ffcf77' : '#ff9a4a');
        R(ox, f ? -5 : -4, 1, 1, '#ff5a1f');
      }
      break;
    case 'kit':
      for (let i = 0; i < 3; i++) {
        const ox = -4 + i * 4;
        R(ox, -4, 1, 9, '#8a5a33');
        R(ox - 0.5, -6, 2, 2, '#c9bfae');
      }
      R(-6, 4, 12, 1, '#4a2e18');
      R(-4 + (((t * 3) | 0) % 3) * 4, -6, 1, 1, '#ffffff');
      break;
    case 'gather':
      for (let i = 0; i < 6; i++) {
        const sw = Math.sin(t * 2 + i) * 0.6;
        R(-6 + i * 2.2 + sw, -2 + (i % 2), 1, 5 - (i % 2), i % 3 ? '#7fbf5a' : '#a6d86a');
      }
      break;
    case 'farm':
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 5; i++) {
          const sw = Math.sin(t * 2.4 + i + r) * 0.6;
          R(-6 + i * 3 + sw, -3 + r * 4, 1, 3, '#b6c85a');
          R(-6 + i * 3 + sw, -4 + r * 4, 1, 1, '#ffd36b');
        }
      break;
    case 'painters': {
      R(-7, -4, 14, 8, '#4a443d');
      const cs = ['#c8643c', '#ffcf77', '#8bcaff', '#ff86c1'];
      for (let i = 0; i < 3; i++)
        if (Math.sin(t * 2 + i * 2.1) > -0.2) {
          const c = cs[(i + (t | 0)) % 4];
          R(-5 + i * 4, -2, 2, 3, c);
          R(-5 + i * 4, -3, 1, 1, c);
        }
      break;
    }
    case 'rhythm': {
      R(-3, -1, 6, 4, '#8a5a33');
      R(-3, -2, 6, 1, '#e9e1d3');
      const p = (t * 1.5) % 1,
        rr = (4 + p * 10) * S;
      ctx.globalAlpha = 0.7 * (1 - p);
      ctx.strokeStyle = '#cf99ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(x - rr), Math.round(y - rr * 0.6), Math.round(rr * 2), Math.round(rr * 1.2));
      break;
    }
    case 'words':
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.6 + i / 3) % 1;
        ctx.globalAlpha = (1 - p) * 0.9;
        R(-5 + i * 4, 3 - p * 9, 2, 1, '#f3ead9');
        R(-5 + i * 4, 4 - p * 9, 1, 1, '#f3ead9');
      }
      break;
    case 'tales':
      R(-4, 3, 8, 1, '#6b4424');
      R(-1, 1, 2, 2, Math.sin(t * 8) > 0 ? '#ff9a4a' : '#ffcf77');
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.5 + i / 3) % 1;
        ctx.globalAlpha = 1 - p;
        R(-2 + Math.sin(i * 2 + t) * 3, -p * 10, 1, 1, '#ffde86');
      }
      break;
    case 'tribe':
      for (let i = 0; i < 2; i++) {
        const ox = -5 + i * 7;
        R(ox, 0, 4, 3, '#8a6a3c');
        R(ox + 0.5, -1, 3, 1, '#b08a4c');
        R(ox + 1, -2, 2, 1, '#b08a4c');
      }
      for (let i = 0; i < 2; i++) {
        const p = (t * 0.4 + i * 0.5) % 1;
        ctx.globalAlpha = (1 - p) * 0.6;
        R(-3 + p * 2, -3 - p * 7, 2, 2, '#c9bfae');
      }
      break;
    case 'reckon':
      R(-6, -4, 12, 1, '#6b4424');
      R(-6, 3, 12, 1, '#6b4424');
      R(-6, -4, 1, 8, '#6b4424');
      R(5, -4, 1, 8, '#6b4424');
      for (let r = 0; r < 3; r++) {
        R(-5, -2 + r * 2, 10, 0.34, '#8a8278');
        const bx = Math.round((Math.sin(t * 1.2 + r * 1.3) + 1) * 3);
        for (let b = 0; b < 3; b++)
          R(-5 + ((bx + b * 2) % 9), -2.5 + r * 2, 1, 1, r === 1 ? '#ffcf77' : '#e9e1d3');
      }
      break;
    case 'ore':
      R(-4, -2, 8, 6, '#5a5047');
      R(-2, -4, 4, 2, '#6d655b');
      R(-1, 0, 2, 2, Math.sin(t * 6) > 0 ? '#ff9a4a' : '#ffcf77');
      R(-0.5, 4 + ((t * 0.8) % 1) * 3, 1, 1, '#ffcf77');
      break;
    case 'wonders': {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI + (i * Math.PI) / 4;
        R(Math.cos(a) * 30 - 1, -30 + Math.sin(a) * 6, 2, 6, '#8a8278');
      }
      const cs = ['#8ce3bf', '#8bcaff', '#cf99ff', '#ff86c1'];
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 40; i++)
        R(-40 + i * 2, -40 + Math.sin(t * 1.5 + i * 0.3) * 3, 2, 2, cs[(i + ((t * 2) | 0)) % 4]);
      break;
    }
    default:
      // A later-age set: a lit cairn until it has art of its own.
      R(-4, 1, 8, 3, '#6d655b');
      R(-2, -2, 4, 3, '#8a8278');
      R(-1, -4, 2, 2, '#c9bfae');
      if (Math.sin(t * 6) > 0) R(-0.5, -6, 1, 1, '#fff0ad');
      break;
  }
  ctx.globalAlpha = 1;
}
