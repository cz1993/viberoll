// The world's animation layer: four plain canvases (fog and landmarks inside the world, fx above it, top above the
// HUD) driven by one requestAnimationFrame loop, mirroring the prototype's loop(). Everything that moves goes
// through this singleton: particles, pixel art effects, the fire, squad motes, fog holes and landmarks. The store and
// the HUD call its emitters; it reads the game state itself each frame.
import * as starFall from 'pixelfx/fx/arcane/star-fall';
import * as campfire from 'pixelfx/fx/fire/campfire';
import * as heal from 'pixelfx/fx/holy/heal-aoe';
import * as sunburst from 'pixelfx/fx/holy/sunburst';
import * as critHit from 'pixelfx/fx/impacts/crit-hit';
import * as hitSpark from 'pixelfx/fx/impacts/hit-spark';
import * as collectBurst from 'pixelfx/fx/pickups/collect-burst';
import * as glitchFx from 'pixelfx/fx/scifi/glitch';
import * as dissolveBurn from 'pixelfx/fx/spawn/dissolve-burn';
import * as spawnPortal from 'pixelfx/fx/spawn/spawn-portal';
import * as burnAway from 'pixelfx/fx/transitions/burn-away';
import * as crtOff from 'pixelfx/fx/transitions/crt-off';
import * as diamondWipe from 'pixelfx/fx/transitions/diamond-wipe';
import * as confettiFx from 'pixelfx/fx/ui/confetti';
import * as fallingLeaves from 'pixelfx/fx/weather/falling-leaves';
import * as fireflies from 'pixelfx/fx/weather/fireflies';
import { hex, type FxModule } from 'pixelfx';
import {
  AGES,
  LABS,
  SETS,
  TV,
  gradeOf,
  type Derived,
  type SampleResult,
  type State,
  type Tier,
} from '../engine';
import { sfx } from '../audio/sfx';
import { derivedOf, useGame } from '../game/store';
import { motionOff } from '../ui/anim';
import { buildAfx, drawArtifactFx, type Afx } from './artifactFx';
import { FIRE_X, FIRE_Y, drawFirePainted } from './fire';
import { PALETTES } from './kits';
import { GROUND_REFRESH_MS, drawGround } from './ground';
import { buildScene, lookOf } from './scene';
import { setLook } from './look';
import {
  FOG_H,
  FOG_REFRESH_MS,
  FOG_W,
  HOLE_GROW_MS,
  HOLE_R,
  REVEAL_ANIM_MS,
  drawFog,
  makeNoiseTiles,
  type Hole,
  type RevealAnim,
} from './fog';
import { drawLandmark, landmarkEase } from './landmarks';
import { drawMotes, updateMotes, type Mote } from './motes';
import { Parts, type Pt, type Spark } from './parts';
import { PixelFx, RAMPS, SCREEN_H, STAGE_H, tierRamp, type Handle, type LoopOpts } from './pixelfx';
import { clusterOf, posOf } from './pos';

export type Layer = 'ground' | 'fog' | 'land' | 'fx' | 'top';
type Ctx = CanvasRenderingContext2D;

/** Stage px of a hallucination marker (World.tsx draws it 24 × 24). */
const MARKER = 24;
const CONFETTI_COLORS = ['#b9f26b', '#ffcf77', '#8bcaff', '#cf99ff', '#ff86c1', '#ffffff'];
/** Ambience, at most one loop per age: the front layer of a 320 × 180 weather scene stretched over the stage, its
 *  ground strip pushed below the bottom edge. The Terminal has none (its scanlines are the ambience); the Glass Age's
 *  shooting stars paint a whole night sky over the island, so it has none either. */
const WEATHER_Y = ((SCREEN_H + 14) * STAGE_H) / SCREEN_H;
const AMBIENCE: ((LoopOpts & { fx: FxModule }) | null)[] = [
  { fx: fireflies, on: 'screen', layer: 'front', x: 720, y: WEATHER_Y, palette: RAMPS.lime },
  {
    fx: fallingLeaves,
    on: 'screen',
    layer: 'front',
    x: 720,
    y: WEATHER_Y,
    palette: RAMPS.brass,
    reds: RAMPS.brassRed,
    golds: RAMPS.brassGold,
  },
  null,
  null,
];
/** A crossing's screen transition, by destination age, in that age's light. */
const CROSSINGS: ({ fx: FxModule; palette: string[] } | null)[] = [
  null,
  { fx: burnAway, palette: RAMPS.brass },
  { fx: crtOff, palette: RAMPS.terminal },
  { fx: diamondWipe, palette: RAMPS.glass },
];
/** A pixelfx actor shaped like a hallucination marker, `n` frame px square: the red-rimmed tile, or its outline only. */
function markerActor(n: number, body: boolean) {
  const data = new Uint8Array(n * n).fill(1),
    pixels = new Uint32Array(n * n);
  if (body) {
    const rim = hex('#ff8a80'),
      fill = hex('#2a1216');
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) pixels[y * n + x] = x && y && x < n - 1 && y < n - 1 ? fill : rim;
  }
  return {
    mask: { w: n, h: n, data },
    pixels,
    x: -n / 2,
    y: -n,
    w: n,
    h: n,
    head: [0, -n],
    chest: [0, -n / 2],
  };
}

export class WorldFx {
  readonly parts = new Parts();
  /** Pixel art effects at 2 px pixels in every look. */
  readonly pfx = new PixelFx(2, motionOff);
  private readonly marker = markerActor(MARKER / 2, true);
  private readonly ghost = markerActor(MARKER / 2, false);
  private fire: Handle | null = null;
  private loopsAge = -1;
  motes: Record<string, Mote> = {};
  holes: Record<string, Hole> = {};
  /** When each mastered set's landmark started rising. */
  landAt: Record<string, number> = {};
  stokeAt = -1e9;
  boilUntil = 0;
  revealAnim: RevealAnim | null = null;
  private cv: Partial<Record<Layer, HTMLCanvasElement>> = {};
  private ctxs: Partial<Record<Layer, Ctx>> = {};
  private tiles: HTMLCanvasElement[] | null = null;
  private fogFrame = 0;
  private fogLast = 0;
  private afx: Afx | null = null;
  private afxG: State | null = null;
  private afxH: unknown = null;
  private lastHammer = 0;
  private raf = 0;
  private lastFrame = 0;
  private users = 0;
  private holesAge = -1;
  private holesPrimed = false;

  attach(layer: Layer, el: HTMLCanvasElement | null): void {
    if (el) this.cv[layer] = el;
    else delete this.cv[layer];
    delete this.ctxs[layer];
  }
  acquire(): void {
    if (this.users++ === 0 && typeof requestAnimationFrame === 'function') {
      this.lastFrame = 0;
      this.raf = requestAnimationFrame(this.loop);
    }
  }
  release(): void {
    if (--this.users === 0) cancelAnimationFrame(this.raf);
  }
  /** Forgets everything animated (new game, loaded save). */
  reset(): void {
    this.parts.list = [];
    this.pfx.reset();
    this.fire = null;
    this.motes = {};
    this.holes = {};
    this.landAt = {};
    this.revealAnim = null;
    this.boilUntil = 0;
    this.holesPrimed = false;
    this.afxG = null;
  }
  private ctx(layer: Layer): Ctx | null {
    const c = this.cv[layer];
    if (!c) return null;
    return (this.ctxs[layer] ??= c.getContext('2d') ?? undefined) ?? null;
  }

  // ---- geometry helpers --------------------------------------------------------------------------------
  /** An element's centre in stage pixels (the stage is a scaled 1440×900 artboard). */
  stagePoint(el: Element): Pt {
    const st = typeof document === 'undefined' ? null : document.querySelector('.stage');
    if (!st) return [720, 450];
    const s = st.getBoundingClientRect(),
      r = el.getBoundingClientRect(),
      k = s.width / 1440 || 1;
    return [(r.left + r.width / 2 - s.left) / k, (r.top + r.height / 2 - s.top) / k];
  }
  stageRect(el: Element): { x: number; y: number; w: number; h: number } {
    const st = typeof document === 'undefined' ? null : document.querySelector('.stage');
    const s = st?.getBoundingClientRect() ?? { left: 0, top: 0, width: 1440 },
      r = el.getBoundingClientRect(),
      k = s.width / 1440 || 1;
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  }
  motePos(memberId: string | undefined): Pt {
    const m = memberId ? this.motes[memberId] : null;
    return m ? [m.x, m.y] : [720, 392];
  }

  // ---- emitters (prototype names) -----------------------------------------------------------------------
  ring(x: number, y: number, color: string, r0: number, r1: number, dur: number, top = false): void {
    this.parts.ring(x, y, color, r0, r1, dur, top);
  }
  floatText(x: number, y: number, text: string, color: string, top = false): void {
    this.parts.floatText(x, y, text, color, top);
  }
  /** A hallucination's signal breaks up: the marker tears and splits red and cyan (over a card, its outline only). */
  glitch(x: number, y: number, top = false): void {
    const n = MARKER / this.pfx.scale;
    this.pfx.spawn(glitchFx, {
      x,
      y,
      lift: n / 2,
      on: top ? 'top' : 'world',
      actor: top ? this.ghost : this.marker,
      skip: 0.28,
      life: 0.3,
    });
  }
  burst(x: number, y: number, color: string, n: number, top = false): void {
    this.parts.burst(x, y, color, n, top);
  }
  /** Anachronism stars fall toward the sky: pixelfx's star fall turned over, rising from the point. */
  upward(x: number, y: number): void {
    this.pfx.spawn(starFall, { x, y: y - 160, on: 'top', angle: Math.PI, palette: RAMPS.mythic });
  }
  /** An anachronism lands: a violet rift opens under the card. */
  portal(x: number, y: number): void {
    this.pfx.spawn(spawnPortal, { x, y, lift: 20, on: 'top', palette: RAMPS.mythic });
  }
  /** A revealed card lands: a hit spark for Common and Rare, a critical hit for Epic and up, in the tier's ramp. The
   *  one effect that plays under reduced motion, cut to its flash (report item 6). */
  impact(x: number, y: number, tier: Tier): void {
    const crit = TV[tier] >= TV.ssr;
    this.pfx.spawn(crit ? critHit : hitSpark, {
      x,
      y,
      on: 'top',
      lift: crit ? 26 : 20,
      palette: tierRamp(tier),
      impact: true,
    });
  }
  /** A pin pops or a set piece wakes: a pickup burst centred on it. */
  collect(x: number, y: number, palette: readonly string[]): void {
    this.pfx.spawn(collectBurst, { x, y, lift: 30, palette });
  }
  /** A hallucination is repaired: its marker burns away from the bottom up in red. */
  repaired(x: number, y: number): void {
    this.pfx.spawn(dissolveBurn, {
      x,
      y,
      lift: MARKER / this.pfx.scale / 2,
      actor: this.marker,
      palette: RAMPS.bad,
    });
  }
  /** A review finished: one healing ring rolls out over the island. */
  reviewed(): void {
    this.pfx.spawn(heal, { x: 720, y: 440, palette: RAMPS.good });
  }
  /** A set mastered: a sunburst at its centre and confetti poppers either side. */
  mastery(x: number, y: number): void {
    this.pfx.spawn(sunburst, { x, y, life: 1.4, palette: RAMPS.lime });
    this.pfx.spawn(confettiFx, { x, y, lift: 36, palette: CONFETTI_COLORS });
  }
  /** A new age: the destination's screen transition over the world. */
  crossing(age: number): void {
    const c = CROSSINGS[age];
    if (c) this.pfx.spawn(c.fx, { x: 0, y: 0, on: 'screen', palette: c.palette });
  }
  debris(x: number, y: number, color: string, n: number, top = false): void {
    this.parts.debris(x, y, color, n, top);
  }
  spark(o: Omit<Spark, 'type' | 'trail' | 't0'> & { t0?: number }): void {
    this.parts.spark({ t0: performance.now(), ...o });
  }
  flash(color: string, dur?: number): void {
    if (!motionOff()) this.parts.flash(color, dur);
  }
  /** Stone dust along the bottom edge of a slab that just ground into place. */
  dust(el: Element | null): void {
    if (!el) return;
    const r = this.stageRect(el);
    this.parts.dust(r.x, r.y + r.h, r.w);
  }
  /** Two sheens across a card (prototype nextReward). */
  sheen(el: Element | null): void {
    if (!el) return;
    const r = this.stageRect(el);
    for (const dl of [420, 1500]) this.parts.sheen(r.x, r.y, r.w, r.h, dl);
  }
  /** The fire boils the fog for a while (a prompt was cast). */
  boil(ms: number): void {
    this.boilUntil = performance.now() + ms;
  }
  /** The clearing around the fire grows to the next chapter's size. */
  chapterReveal(from: number, to: number): void {
    this.revealAnim = { from, to, t0: performance.now() };
  }
  /** A hole in the fog where an artifact landed; `t0` in the past makes it appear fully grown. */
  addHole(id: string, t0: number): void {
    if (this.holes[id]) return;
    const g = useGame.getState().g;
    if (!g.owned[id]) return;
    const [x, y] = posOf(g, id);
    this.holes[id] = { x, y, r: HOLE_R[gradeOf(g, id)] ?? 52, t0 };
  }
  /** A set was mastered: its landmark rises at `t`. */
  landmark(setId: string, t = performance.now() + 500): void {
    this.landAt[setId] = t;
  }
  /** Campfire embers and the +tokens float (prototype stokeFx). */
  stokeFx(value: number, numbers: boolean, auto: boolean): void {
    const now = performance.now();
    this.stokeAt = now;
    for (let i = 0; i < (auto ? 5 : 10); i++)
      this.parts.push({
        type: 'bit',
        x: 720 + (Math.random() - 0.5) * 20,
        y: 392,
        vx: (Math.random() - 0.5) * 80,
        vy: -90 - Math.random() * 130,
        g: 110,
        s: 2 + ((Math.random() * 3) | 0),
        color: Math.random() < 0.4 ? '#ffcf77' : '#ff9a4a',
        t0: now,
        dur: 450 + Math.random() * 400,
      });
    this.floatText(720 + (Math.random() - 0.5) * 24, 344, numbers ? `+${Math.round(value)}` : '+', '#ffcf77');
  }
  /** Sparks fly from each model's mote out into the noise; extra passes arc between the squad tiles (prototype castFx). */
  castFx(results: readonly SampleResult[], passes: number): void {
    if (motionOff()) return;
    const now = performance.now(),
      n = Math.min(18, results.length);
    for (let i = 0; i < n; i++) {
      const res = results[i],
        m = res.member ? this.motes[res.member] : null,
        x0 = m ? m.x : 720,
        y0 = m ? m.y : 392;
      const ang = Math.random() * Math.PI * 2,
        rr = 250 + Math.random() * 110,
        x1 = 720 + Math.cos(ang) * rr * 1.6,
        y1 = 392 + Math.sin(ang) * rr * 0.7;
      this.parts.spark({
        x0,
        y0,
        x1,
        y1,
        cx: (x0 + x1) / 2 + (Math.random() - 0.5) * 160,
        cy: Math.min(y0, y1) - 80 - Math.random() * 100,
        t0: now + i * 45,
        dur: 540 + Math.random() * 200,
        color: m ? m.color : '#ffcf77',
      });
    }
    const tiles = typeof document === 'undefined' ? [] : [...document.querySelectorAll('.stage [data-tile]')];
    if (passes > 1 && tiles.length > 1)
      for (let i = 0; i < Math.min(6, passes - 1); i++) {
        const a = this.stagePoint(tiles[i % tiles.length]),
          b = this.stagePoint(tiles[(i + 1) % tiles.length]);
        this.parts.spark({
          top: true,
          quiet: true,
          x0: a[0],
          y0: a[1] - 24,
          x1: b[0],
          y1: b[1] - 24,
          cx: (a[0] + b[0]) / 2,
          cy: a[1] - 70,
          t0: now + i * 120,
          dur: 280,
          color: '#ffcf77',
        });
      }
    tiles.forEach((el, i) =>
      el.animate([{ translate: '0 0' }, { translate: '0 -6px' }, { translate: '0 0' }], {
        duration: 360,
        delay: i * 70,
      }),
    );
  }

  // ---- the frame loop ----------------------------------------------------------------------------------
  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const still = motionOff();
    if (still && now - this.lastFrame < 150) return;
    const dt = Math.min(0.05, (now - (this.lastFrame || now)) / 1000);
    this.lastFrame = now;
    const fx = this.ctx('fx'),
      top = this.ctx('top');
    fx?.clearRect(0, 0, 1440, 900);
    top?.clearRect(0, 0, 1440, 900);
    const s = useGame.getState(),
      playing = s.phase === 'play' || s.phase === 'waking';
    if (playing) {
      const g = s.g,
        d = derivedOf(g);
      setLook(lookOf(g.age));
      this.syncHoles(g, s.hidden, now);
      if (fx) {
        if (g.age > 0)
          drawFirePainted(
            fx,
            still ? 0 : now,
            still ? -1e6 : this.stokeAt,
            PALETTES[Math.min(PALETTES.length - 1, g.age)],
          );
        if (!still && s.phase === 'play') {
          if (this.afxG !== g || this.afxH !== s.hidden) {
            this.afxG = g;
            this.afxH = s.hidden;
            this.afx = buildAfx(g, d, s.hidden);
          }
          if (this.afx) drawArtifactFx(fx, this.afx, now, this.parts);
        }
      }
      this.syncLoops(g.age, now);
      this.pfx.update(dt);
      this.pfx.draw(fx, top);
      if (!still) {
        this.stepMotes(g, d, s.hidden, now, dt);
        if (fx) drawMotes(fx, this.motes);
      }
    }
    if (still) this.parts.list.length = 0;
    else this.parts.draw(fx, top, now);
    if (playing) {
      this.drawGroundFrame(s.g, derivedOf(s.g), s.hidden, now);
      this.drawFogFrame(s.g, derivedOf(s.g), s.hidden, now);
      this.drawLandmarks(s.g, derivedOf(s.g), s.hidden, now);
    }
  };

  /** The stone age's campfire (a stoke raises its light for 600 ms) and the age's ambience. */
  private syncLoops(age: number, now: number): void {
    if (age !== this.loopsAge) {
      this.loopsAge = age;
      this.pfx.end('fire');
      this.pfx.end('ambience');
      this.fire = null;
    }
    if (age === 0 && !this.pfx.has('fire'))
      this.fire = this.pfx.loop('fire', campfire, {
        x: FIRE_X,
        y: FIRE_Y + 12,
        height: 16,
        palette: RAMPS.fire,
        wood: RAMPS.wood,
        still: true,
      });
    const amb = AMBIENCE[age];
    if (amb && !this.pfx.has('ambience')) {
      const { fx, ...opts } = amb;
      this.pfx.loop('ambience', fx, opts);
    }
    if (this.fire) this.fire.options.light = 1 + 0.6 * Math.max(0, 1 - (now - this.stokeAt) / 600);
  }

  private stepMotes(g: State, d: Derived, hidden: Record<string, unknown>, now: number, dt: number): void {
    const hits = updateMotes(this.motes, {
      now,
      dt,
      members: d.members.map((m) => ({
        id: m.id,
        color: m.agent.id === 'apprentice' ? '#b3a897' : LABS[m.agent.lab].color,
      })),
      review: g.review,
      clock: g.clock,
      quirks: g.quirks,
      hidden,
      maint: g.maint,
      maintUnlocked: d.hud.maint,
      sites: this.lastScene?.paths.map((p) => p[0]) ?? [],
    });
    for (const h of hits) {
      for (let k = 0; k < 3; k++)
        this.parts.push({
          type: 'bit',
          x: h.quirk.at[0] + (Math.random() - 0.5) * 8,
          y: h.quirk.at[1],
          vx: (Math.random() - 0.5) * 80,
          vy: -40 - Math.random() * 50,
          g: 260,
          s: 2,
          color: Math.random() < 0.5 ? h.color : '#8ce3bf',
          t0: now,
          dur: 360,
        });
      if (now - this.lastHammer > 280) {
        this.lastHammer = now;
        sfx('hammer');
      }
      if (typeof document === 'undefined') continue;
      document
        .querySelector(`.stage [data-quirk="${h.quirk.id}"] [data-quirk-inner]`)
        ?.animate([{ translate: '0 0' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: 140 });
    }
  }

  /** Holes follow ownership: artifacts already known when the world appears are fully clear; new ones grow in. */
  private syncHoles(g: State, hidden: Record<string, unknown>, now: number): void {
    if (this.holesAge !== g.age) {
      this.holes = {};
      this.holesAge = g.age;
      this.holesPrimed = false;
    }
    for (const id of Object.keys(g.owned)) {
      if (hidden[id] || this.holes[id]) continue;
      const [x, y] = posOf(g, id);
      this.holes[id] = { x, y, r: HOLE_R[gradeOf(g, id)] ?? 52, t0: this.holesPrimed ? now : -1e6 };
    }
    for (const id of Object.keys(this.holes)) if (!g.owned[id]) delete this.holes[id];
    this.holesPrimed = true;
  }

  private lastScene: ReturnType<typeof buildScene> | null = null;
  private groundLast = -1e9;
  private scratch: HTMLCanvasElement | null = null;
  private drawGroundFrame(g: State, d: Derived, hidden: Record<string, unknown>, now: number): void {
    const ctx = this.ctx('ground');
    if (!ctx || now - this.groundLast < GROUND_REFRESH_MS) return;
    this.groundLast = now;
    if (!this.scratch) {
      this.scratch = document.createElement('canvas');
      this.scratch.width = 360;
      this.scratch.height = 225;
    }
    const accent =
      (typeof getComputedStyle === 'function' && this.cv.ground
        ? getComputedStyle(this.cv.ground).getPropertyValue('--gold').trim()
        : '') || '#ffcf77';
    this.lastScene = buildScene(g, d, hidden);
    drawGround(ctx, this.scratch, this.lastScene, motionOff() ? 0 : now, accent);
  }
  private drawFogFrame(g: State, d: Derived, hidden: Record<string, unknown>, now: number): void {
    const ctx = this.ctx('fog');
    if (!ctx) return;
    if (!this.tiles) this.tiles = makeNoiseTiles();
    const still = motionOff();
    const boiling = !still && now < this.boilUntil,
      ra = still ? null : this.revealAnim,
      revealing = !!ra && now - ra.t0 < REVEAL_ANIM_MS,
      growing = revealing || Object.values(this.holes).some((h) => now - h.t0 < HOLE_GROW_MS);
    if (!boiling && !growing && now - this.fogLast < FOG_REFRESH_MS) return;
    this.fogLast = now;
    this.fogFrame = still ? 0 : (this.fogFrame + 1) % 4;
    const fresh = !Object.keys(g.owned).length;
    const clusters = d.sets
      .filter((st) => !SETS[st.id].ultimate && SETS[st.id].pieces.some((p) => g.owned[p] && !hidden[p]))
      .map((st) => ({ at: clusterOf(st.id, g.age), size: st.size }));
    const holes = Object.entries(this.holes)
      .filter(([id]) => !hidden[id])
      .map(([, h]) => h);
    drawFog(ctx, this.tiles, this.fogFrame, {
      now: still ? now + HOLE_GROW_MS : now,
      fresh,
      chapter: g.chapterReached,
      fogLevel: AGES[g.age]?.chapters[g.chapterReached]?.fog ?? 0.87,
      boiling,
      revealAnim: ra,
      clusters,
      holes,
      quirks: g.quirks.filter((q) => !hidden[q.id]),
      mist: g.age > 0,
    });
  }

  private drawLandmarks(g: State, d: Derived, hidden: Record<string, unknown>, now: number): void {
    const ctx = this.ctx('land');
    if (!ctx) return;
    ctx.clearRect(0, 0, 1440, 900);
    for (const st of d.sets) {
      const S = SETS[st.id];
      if (!st.mastered || S.pieces.some((p) => hidden[p])) continue;
      if (this.landAt[st.id] == null) this.landAt[st.id] = now - 1e6;
      const still = motionOff();
      const e = still ? 1 : landmarkEase(this.landAt[st.id], now);
      if (e <= 0) continue;
      const at = S.ultimate ? ([720, 404] as Pt) : clusterOf(st.id, g.age);
      drawLandmark(ctx, st.id, at[0], at[1] + (S.ultimate ? 0 : 4), still ? 0 : now, e);
    }
  }
}

export const worldFx = new WorldFx();
export { FOG_W, FOG_H };
