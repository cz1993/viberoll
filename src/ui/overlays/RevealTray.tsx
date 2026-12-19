import { useEffect, useRef, useState, type MouseEvent, type CSSProperties } from 'react';
import { AGENT, LABS, NODE, RELIC, SETS, TIER, TV, type SampleResult } from '../../engine';
import { sfx } from '../../audio/sfx';
import { BIG, selectPacing, useGame, type Pacing } from '../../game/store';
import { motionOff, stageEl } from '../anim';
import { alpha, fmtC, tierVar } from '../format';
import { posOf } from '../../world/pos';
import { worldFx } from '../../world/worldFx';
import { Icon } from '../Icon';
import { isolateRevealCard, revealEase, setRevealControls } from './revealControls';
import { pitchLadderStep, revealSound, revealTiming, SHAKE_PERIOD_MS, splitFlipCurve } from './revealTiming';

/* The reveal choreography, ported from the design prototype (showTray → scan → await → done → collect). */
type Phase = 'scan' | 'await' | 'done';
interface Card {
  res: SampleResult;
  idx: number;
  scanned: boolean;
  flipped: boolean;
  revealing: boolean;
  fade: boolean;
}
interface TrayView {
  cards: Card[];
  phase: Phase;
  scanIdx: number;
  passes: string;
  extraBad: number;
  extraHits: number;
  leaving: boolean;
}
const isBad = (c: { res: SampleResult }) => c.res.kind === 'caught' || c.res.kind === 'leak';
/** The prototype's pacing names: tap every card, auto-reveal then wait, or fully automatic. */
const pace = (p: Pacing): 'all' | 'hold' | 'auto' => (p === 'tap' ? 'all' : p === 'semi' ? 'hold' : 'auto');

class TraySeq {
  cards: Card[] = [];
  phase: Phase = 'scan';
  scanI = 0;
  scanIdx = -1;
  queue: number[] = [];
  busy = false;
  done = false;
  leaving = false;
  hadBig = false;
  passes = '';
  extraBad = 0;
  extraHits = 0;
  private hitIndex = 0;
  private animations = new Set<Animation>();
  private restoreColor: (() => void) | undefined;
  private timers: ReturnType<typeof setTimeout>[] = [];
  constructor(
    private readonly results: SampleResult[],
    private readonly passCount: number,
    private readonly hit: boolean,
    private readonly pacing: () => 'all' | 'hold' | 'auto',
    private readonly tray: () => HTMLElement | null,
    private readonly onChange: (v: TrayView) => void,
  ) {}
  view(): TrayView {
    return {
      cards: this.cards.map((c) => ({ ...c })),
      phase: this.phase,
      scanIdx: this.scanIdx,
      passes: this.passes,
      extraBad: this.extraBad,
      extraHits: this.extraHits,
      leaving: this.leaving,
    };
  }
  private sync(): void {
    this.onChange(this.view());
  }
  private at(ms: number, fn: () => void): void {
    this.timers.push(setTimeout(() => !this.done && fn(), ms));
  }
  dispose(): void {
    this.done = true;
    this.timers.forEach(clearTimeout);
    this.animations.forEach((animation) => animation.cancel());
    this.restoreColor?.();
  }
  private cardEls(): HTMLElement[] {
    return [...(this.tray()?.querySelectorAll<HTMLElement>('[data-card]') ?? [])];
  }
  private cardElAt(i: number): HTMLElement | null {
    return this.tray()?.querySelector(`[data-card="${i}"]`) ?? null;
  }
  private badElAt(i: number): HTMLElement | null {
    return this.tray()?.querySelector(`[data-bad="${i}"]`) ?? null;
  }

  show(): void {
    const kr: Record<string, number> = { caught: 0, leak: 1, refine: 2, discovery: 3, agent: 4 };
    const all = this.results
      .slice()
      .sort(
        (a, b) =>
          TV[a.tier] - TV[b.tier] ||
          kr[a.kind] - kr[b.kind] ||
          (a.kind === 'refine' && a.upgraded ? 1 : 0) - (b.kind === 'refine' && b.upgraded ? 1 : 0),
      );
    const bad = all.filter((x) => isBad({ res: x })),
      hits = all.filter((x) => !isBad({ res: x })),
      sb = bad.slice(-12),
      sh = hits.slice(-10);
    this.cards = [...sb, ...sh].map((res, idx) => ({
      res,
      idx,
      scanned: false,
      flipped: false,
      revealing: false,
      fade: false,
    }));
    this.phase = 'scan';
    this.scanI = 0;
    this.passes =
      this.passCount > 1 ? `${this.passCount} passes · ${this.hit ? 'target hit' : 'budget spent'}` : '';
    this.extraBad = bad.length - sb.length;
    this.extraHits = hits.length - sh.length;
    this.sync();
    this.at(0, () => {
      if (motionOff()) return;
      this.cardEls().forEach((el, i) =>
        el.animate(
          [
            { transform: 'translateY(80px) scale(.85)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          {
            duration: 380,
            delay: i * 60,
            easing: revealEase(el, '--ease-enter'),
            fill: 'backwards',
          },
        ),
      );
      this.tray()
        ?.querySelectorAll('[data-bad]')
        .forEach((el, i) =>
          el.animate(
            [
              { translate: '0 -18px', opacity: 0 },
              { translate: '0 0', opacity: 1 },
            ],
            {
              duration: 260,
              delay: i * 30,
              fill: 'backwards',
            },
          ),
        );
    });
    this.at(320 + sh.length * 60, () => this.scanNext());
  }
  private scanNext(): void {
    const i = this.scanI++,
      c = this.cards[i];
    if (!c) {
      this.afterScan();
      return;
    }
    c.scanned = true;
    const bad = isBad(c),
      slow = this.pacing() === 'all';
    if (bad) c.flipped = true;
    this.scanIdx = bad ? -1 : this.cards.filter((x) => !isBad(x)).indexOf(c);
    this.sync();
    if (bad) {
      const el = this.badElAt(i);
      if (c.res.kind === 'caught') {
        sfx('reject');
        if (el && !motionOff())
          el.animate([{ scale: '1.3' }, { scale: '1' }], {
            duration: 220,
            easing: revealEase(el, '--ease-pop'),
          });
      } else {
        sfx('leak');
        if (el && !motionOff()) {
          const p = worldFx.stagePoint(el);
          worldFx.glitch(p[0], p[1], true);
          el.animate(
            [{ translate: '0 0' }, { translate: '-3px 0' }, { translate: '3px 0' }, { translate: '0 0' }],
            {
              duration: 70,
              iterations: 3,
            },
          );
        }
      }
      if (!slow) this.at(300, () => this.fadeBad(i));
    } else {
      sfx('tick');
      this.cardElAt(i)
        ?.querySelector('[data-ver]')
        ?.animate(
          [
            { opacity: 0, translate: '0 6px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 220 },
        );
    }
    this.at(bad ? (slow ? 360 : 110) : slow ? 230 : 130, () => this.scanNext());
  }
  /** A rejected card crumbles; a leak flies to its spot in the world and becomes a bug there. */
  private fadeBad(i: number): void {
    const c = this.cards[i];
    if (!c || c.fade) return;
    c.fade = true;
    const el = this.badElAt(i);
    if (el) {
      const p = worldFx.stagePoint(el);
      if (c.res.kind === 'caught') worldFx.debris(p[0], p[1] + 12, '#6f675c', 6, true);
      else if (c.res.kind === 'leak') {
        const q = c.res.quirk,
          t = q.at;
        worldFx.spark({
          top: true,
          x0: p[0],
          y0: p[1],
          x1: t[0],
          y1: t[1],
          cx: (p[0] + t[0]) / 2,
          cy: Math.min(p[1], t[1]) - 60,
          dur: 520,
          color: '#ff8a80',
        });
        setTimeout(() => {
          useGame.setState((s) => {
            const hidden = { ...s.hidden };
            delete hidden[q.id];
            return { hidden };
          });
          worldFx.ring(t[0], t[1], '#ff8a80', 6, 40, 500);
        }, 520);
      }
    }
    this.sync();
  }
  private fastScan(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    const slow = this.pacing() === 'all';
    this.cards.forEach((c, i) => {
      c.scanned = true;
      if (isBad(c)) {
        c.flipped = true;
        if (!slow) this.fadeBad(i);
      }
    });
    this.scanI = this.cards.length;
    this.afterScan();
  }
  private afterScan(): void {
    const hits = this.cards.filter((c) => !isBad(c)),
      p = this.pacing();
    if (!hits.length) {
      this.phase = 'done';
      this.scanIdx = -1;
      this.sync();
      this.at(p === 'all' ? 1400 : 650, () => this.collect());
      return;
    }
    this.phase = 'await';
    this.scanIdx = -1;
    this.sync();
    if (p !== 'all') {
      this.queue = hits.map((c) => c.idx);
      this.at(180, () => this.pump());
    }
  }
  private pump(): void {
    if (this.busy || useGame.getState().spotlight || this.done || this.leaving) return;
    const i = this.queue.shift();
    if (i != null) this.revealCard(i);
  }
  tapCard(i: number): void {
    if (this.leaving) return;
    if (this.phase === 'scan') {
      this.fastScan();
      return;
    }
    const c = this.cards[i];
    if (!c || isBad(c) || c.flipped || c.revealing) return;
    if (!this.queue.includes(i)) this.queue.push(i);
    this.pump();
  }
  private revealAll(): void {
    this.queue = this.cards.filter((c) => !isBad(c) && !c.flipped).map((c) => c.idx);
    this.pump();
  }
  /** Space: whatever comes next. */
  advance(): void {
    if (this.phase === 'scan') this.fastScan();
    else if (this.phase === 'await') this.revealAll();
    else if (this.phase === 'done') this.collect();
  }
  /** A click on the dark background. */
  background(): void {
    if (this.phase === 'scan') this.fastScan();
    else if (this.phase === 'done') this.collect();
  }
  /** Cancelled animations never land or advance an abandoned tray. */
  private play(el: HTMLElement, frames: Keyframe[], opts: KeyframeAnimationOptions, next?: () => void): void {
    const animation = el.animate(frames, opts);
    this.animations.add(animation);
    void animation.finished.then(
      () => {
        this.animations.delete(animation);
        if (!this.done) next?.();
        animation.cancel();
      },
      () => this.animations.delete(animation),
    );
  }
  private revealCard(i: number): void {
    const c = this.cards[i];
    if (!c || c.flipped) {
      this.pump();
      return;
    }
    this.busy = true;
    c.revealing = true;
    this.sync();
    const el = this.cardElAt(i),
      res = c.res,
      big = BIG(res),
      timing = revealTiming(res.tier, res.kind),
      step = pitchLadderStep(this.hitIndex++),
      relic = res.kind === 'relic',
      upgraded = res.kind === 'refine' && !!res.upgraded,
      audioTier = res.tier === 'slop' ? 'common' : res.tier;
    if (timing.lead) {
      sfx('riser', audioTier, { step, durationMs: timing.lead });
      if (el && !motionOff()) {
        if (res.tier === 'mythic' || relic) {
          const stage = stageEl();
          if (stage)
            this.play(
              stage,
              [{ filter: 'brightness(1)' }, { filter: 'brightness(.55)' }, { filter: 'brightness(1)' }],
              { duration: timing.lead },
            );
        }
        // Sample the sine every 10 ms, including the exact end of the lead-in.
        const samples = Math.ceil(timing.lead / 10);
        this.play(
          el,
          Array.from({ length: samples + 1 }, (_, k) => {
            const wave = Math.sin((((k / samples) * timing.lead) / SHAKE_PERIOD_MS) * Math.PI * 2);
            return { translate: `${wave * timing.px}px 0`, rotate: `${wave * timing.degrees}deg` };
          }),
          { duration: timing.lead, easing: 'linear' },
        );
        const back = el.querySelector<HTMLElement>('[data-back]');
        if (timing.pulse && back)
          this.play(
            back,
            [
              { outlineColor: tierVar(res.tier), outlineOffset: '0px' },
              { outlineColor: alpha(tierVar(res.tier), 0.15), outlineOffset: '5px' },
              { outlineColor: tierVar(res.tier), outlineOffset: '0px' },
            ],
            { duration: timing.lead / 2, iterations: 2 },
          );
        if (relic) {
          this.restoreColor = isolateRevealCard(el);
          const [x, y] = worldFx.stagePoint(el);
          worldFx.upward(x, y);
        }
      }
    }
    this.at(timing.lead, () => {
      const inner = el?.querySelector<HTMLElement>('[data-inner]');
      const landed = () => {
        if (inner) inner.style.transform = 'rotateY(180deg)';
        c.flipped = true;
        c.revealing = false;
        this.sync();
        const [x, y] = el ? worldFx.stagePoint(el) : [720, 300];
        const landTier = relic
            ? 'mythic'
            : res.kind === 'refine' && res.upgraded && res.toGrade
              ? res.toGrade
              : res.tier,
          col = TIER[landTier].color;
        // The pixel effects gate themselves on reduced motion; the impact keeps its flash there (item 6).
        if (relic) {
          worldFx.portal(x, y);
          worldFx.upward(x, y);
        } else worldFx.impact(x, y, landTier);
        if (!motionOff()) {
          worldFx.ring(x, y, col, timing.ringFrom, timing.ringTo, timing.ringMs, true);
          const flash = el?.querySelector<HTMLElement>('[data-flash]');
          if (upgraded && flash)
            this.play(flash, [{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0 }], { duration: 520 });
        }
        sfx(revealSound(res), audioTier, { step });
        useGame.getState().tutHit('reveal');
        const done = () => {
          if (this.done) return;
          this.restoreColor?.();
          this.restoreColor = undefined;
          this.busy = false;
          if (this.cards.every((x) => isBad(x) || x.flipped)) {
            this.phase = 'done';
            this.sync();
            if (this.pacing() === 'auto') this.at(this.hadBig ? 700 : 1200, () => this.collect());
          }
          this.pump();
        };
        if (big) {
          this.hadBig = true;
          // Keep the original 60 ms breathing space after landing, including the hold.
          this.at(60, () => {
            this.restoreColor?.();
            this.restoreColor = undefined;
            useGame.getState().openSpotlight(res, done, this.pacing() === 'auto' ? 4000 : 0);
          });
        } else this.at(60, done);
      };
      sfx('flip');
      if (!inner || motionOff()) {
        if (inner) inner.style.transform = 'rotateY(90deg)';
        this.at(timing.hitStop, landed);
        return;
      }
      const segments = splitFlipCurve(revealEase(inner, timing.curve), timing.flip);
      this.play(
        inner,
        [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(90deg)' }],
        segments.before,
        () => {
          inner.style.transform = 'rotateY(90deg)';
          this.at(timing.hitStop, () => {
            this.play(
              inner,
              [{ transform: 'rotateY(90deg)' }, { transform: 'rotateY(180deg)' }],
              segments.after,
              landed,
            );
          });
        },
      );
    });
  }
  /** The cards fly home to where they land in the world; then the results commit. */
  collect(): void {
    if (this.leaving) return;
    if (this.phase === 'scan') {
      this.fastScan();
      return;
    }
    if (this.phase === 'await') {
      this.revealAll();
      return;
    }
    this.leaving = true;
    useGame.getState().tutHit('collect');
    const g = useGame.getState().g;
    const targetOf = (x: SampleResult): readonly [number, number] => {
      if (x.kind === 'leak') return x.quirk.at;
      if (x.kind === 'agent' || x.kind === 'caught') return [720, 392];
      return x.id ? posOf(g, x.id) : [720, 392];
    };
    let maxT = 460;
    this.cardEls().forEach((el, k) => {
      const c = this.cards[+(el.dataset.card ?? -1)];
      if (!c) return;
      const delay = k * 50,
        t = targetOf(c.res),
        p = worldFx.stagePoint(el),
        dx = t[0] - p[0],
        dy = t[1] - p[1];
      el.animate(
        [
          { transform: 'none', opacity: 1 },
          { transform: `translate(${dx * 0.55}px,${dy * 0.55 - 30}px) scale(.5)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${dx}px,${dy}px) scale(.14)`, opacity: 0 },
        ],
        { duration: 640, delay, fill: 'forwards', easing: revealEase(el, '--ease-exit') },
      );
      maxT = Math.max(maxT, delay + 640);
    });
    if (this.cards.some((c) => !isBad(c))) sfx('collect');
    this.sync();
    this.at(maxT, () => {
      this.done = true;
      useGame.getState().finishReveal();
    });
  }
}

/** The reveal tray after a manual PROMPT. Remounts per reveal so the choreography restarts cleanly. */
export function RevealTray() {
  const key = useGame((s) => (s.reveal && !s.reveal.auto ? s.reveal.key : null));
  if (!key) return null;
  return <Tray key={key} />;
}

function Tray() {
  const reveal = useGame((s) => s.reveal);
  const pacing = useGame(selectPacing);
  const p = pace(pacing);
  const pacingRef = useRef(p);
  useEffect(() => {
    pacingRef.current = p;
  }, [p]);
  const trayRef = useRef<HTMLDivElement>(null);
  const seq = useRef<TraySeq | null>(null);
  const [v, setV] = useState<TrayView | null>(null);
  const rv = reveal;
  useEffect(() => {
    if (!rv) return;
    const s = new TraySeq(
      rv.results,
      rv.passes,
      rv.hit,
      () => pacingRef.current,
      () => trayRef.current,
      setV,
    );
    seq.current = s;
    setRevealControls({ advance: () => s.advance() });
    const t = setTimeout(() => s.show(), 600);
    return () => {
      clearTimeout(t);
      s.dispose();
      setRevealControls(null);
    };
    // The tray is keyed by the reveal, so this runs once per reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!rv || !v) return null;
  const T = v,
    bad = T.cards.filter(isBad),
    hits = T.cards.filter((c) => !isBad(c)),
    nC = bad.filter((c) => c.res.kind === 'caught').length,
    nL = bad.length - nC,
    anyHit = hits.length > 0,
    trayOpacity = T.leaving ? 0 : 1;
  const onBg = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest?.('[data-card]')) return;
    seq.current?.background();
  };
  const foot = [
    T.phase === 'scan'
      ? 'VERIFYING · SPACE TO SKIP'
      : T.phase === 'await'
        ? p === 'all'
          ? 'TAP CARDS TO REVEAL · SPACE REVEALS ALL'
          : 'REVEALING…'
        : anyHit
          ? p === 'auto'
            ? 'COMMITTING…'
            : 'CLICK ANYWHERE OR SPACE TO CONTINUE'
          : 'NOTHING SURVIVED THE VERIFIER',
    T.passes,
    T.extraHits ? `+${T.extraHits} more pulls` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <>
      <div
        onClick={onBg}
        style={{
          position: 'absolute',
          inset: 0,
          background: '#0a0807e0',
          opacity: trayOpacity,
          transition: 'opacity .45s ease',
        }}
      />
      <div
        ref={trayRef}
        onClick={onBg}
        style={{
          position: 'absolute',
          left: '50%',
          top: 146,
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 10,
            letterSpacing: 2,
            color: '#8ce3bf',
            opacity: trayOpacity,
            transition: 'opacity .45s',
          }}
        >
          <Icon name="check-double" size={15} />
          VERIFIER · CATCHES {Math.round(rv.before.catchRate * 100)}% OF SLOP
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            minHeight: 60,
            opacity: trayOpacity,
            transition: 'opacity .45s',
          }}
        >
          {bad.map((c) => {
            const sc = c.scanned,
              lk = c.res.kind === 'leak';
            return (
              <div
                key={c.idx}
                data-bad={c.idx}
                title={
                  lk && c.res.kind === 'leak'
                    ? c.res.quirk.name
                    : c.res.kind === 'caught' && c.res.grounded
                      ? 'Slop · grounded by a duplicate'
                      : 'Slop · rejected'
                }
                style={{
                  width: 42,
                  height: 58,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  background: sc ? (lk ? 'var(--bad-well)' : 'var(--well)') : 'var(--card-back)',
                  boxShadow: 'inset 2px 2px 0 var(--card-rim), inset -2px -2px 0 var(--bevel-dark)',
                  color: sc && lk ? 'var(--bad)' : 'var(--text-muted)',
                  opacity: c.fade ? 0 : 1,
                  transform: c.fade
                    ? lk
                      ? 'translateY(-14px) scale(.7)'
                      : 'translateY(16px) scale(.75)'
                    : 'none',
                  transition: 'opacity .45s ease, transform .45s ease',
                }}
              >
                <Icon name={sc ? (lk ? 'bug' : 'close') : 'diamond-gem'} size={16} />
                <span className="px" style={{ fontSize: 5, lineHeight: 1 }}>
                  {sc ? (lk ? 'LEAK' : c.res.kind === 'caught' && c.res.grounded ? 'GRND' : 'SLOP') : '?'}
                </span>
              </div>
            );
          })}
          <span style={{ fontSize: 10, letterSpacing: 1, color: '#c9bfae', marginLeft: 6 }}>
            {bad.length ? `${nC + T.extraBad} rejected${nL ? ` · ${nL} leaked` : ''}` : 'no slop this time'}
          </span>
        </div>
        <div
          style={{
            position: 'relative',
            display: 'flex',
            gap: 12,
            padding: '8px 0',
            minHeight: anyHit ? 244 : 0,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: T.scanIdx >= 0 ? `${((T.scanIdx + 0.5) / Math.max(1, hits.length)) * 100}%` : '0%',
              width: 3,
              background: '#8ce3bf',
              boxShadow: '0 0 12px #8ce3bf, 0 0 30px #8ce3bf88',
              opacity: T.scanIdx >= 0 ? 1 : 0,
              transition: 'left .18s linear, opacity .2s',
            }}
          />
          {hits.map((c) => (
            <TrayCard key={c.idx} c={c} phase={T.phase} onTap={() => seq.current?.tapCard(c.idx)} />
          ))}
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            minHeight: 66,
            opacity: trayOpacity,
            transition: 'opacity .45s',
          }}
        >
          {T.phase === 'done' && !T.leaving && anyHit && (
            <button
              data-tut="collect"
              className="gold-btn"
              onClick={(e) => {
                e.stopPropagation();
                seq.current?.collect();
              }}
            >
              COLLECT
            </button>
          )}
          <span style={{ fontSize: 10, letterSpacing: 1.5, color: '#c9bfae', textShadow: '0 2px #000' }}>
            {foot}
          </span>
        </div>
      </div>
    </>
  );
}

/** One card: an age-specific back with a "?" (verified stamp once scanned), a coloured face once flipped (prototype cardView). */
function TrayCard({ c, phase, onTap }: { c: Card; phase: Phase; onTap: () => void }) {
  const res = c.res,
    bad = isBad(c),
    n = res.kind !== 'caught' && res.kind !== 'leak' && res.kind !== 'agent' && res.id ? NODE[res.id] : null;
  const hint = c.scanned && !bad ? tierVar(res.tier) : 'var(--text-muted)';
  const tapme = phase === 'await' && !bad && !c.flipped && !c.revealing;
  let color = tierVar(res.tier),
    glow = '#0000',
    label = '',
    title = '',
    sub = '',
    subColor = 'var(--text-sec)',
    upText = '',
    art: string | null = 'x',
    av: { color: string; icon: string; size: string } | null = null;
  if (res.kind === 'relic') {
    const rl = RELIC[res.id],
      col = tierVar('mythic');
    color = col;
    glow = alpha(col, 0.53);
    label = 'MYTHIC · NOT FROM HERE';
    title = rl?.name ?? 'Anachronism';
    sub = `+${fmtC(res.insight)} insight`;
    subColor = col;
    art = rl?.art ?? 'sparkles';
  } else if (res.kind === 'agent') {
    const a = AGENT[res.agentId],
      col = tierVar(a.tier);
    color = col;
    glow = alpha(col, 0.4);
    label = `${TIER[a.tier].label.toUpperCase()} · NEW MODEL`;
    title = a.name;
    sub = `bench ${a.bench}`;
    subColor = col;
    art = null;
    av = { color: LABS[a.lab].color, icon: LABS[a.lab].icon, size: a.size };
  } else if (res.kind === 'refine') {
    const gc = tierVar(res.upgraded && res.toGrade ? res.toGrade : res.tier);
    color = gc;
    glow = alpha(gc, 0.33);
    label = `${TIER[res.tier].label.toUpperCase()} · ${res.upgraded ? 'UPGRADE' : res.grounded ? 'GROUNDING' : 'COPY'}`;
    title = n ? n.name : 'Insight burst';
    sub = res.grounded
      ? '+1 grounding · swallows a leak'
      : n && (res.toLv ?? 0) > (res.fromLv ?? 0)
        ? `Lv ${res.fromLv} → ${res.toLv}`
        : `+${fmtC(res.insight)} insight`;
    subColor = gc;
    upText =
      res.upgraded && res.toGrade
        ? `${TIER[res.fromGrade ?? res.tier].label.toUpperCase()} → ${TIER[res.toGrade].label.toUpperCase()}`
        : '';
    art = n ? n.art : 'sparkles';
  } else if (res.kind === 'discovery' && n) {
    const col = tierVar(res.tier);
    color = col;
    glow = alpha(col, 0.4);
    label = `${TIER[res.tier].label.toUpperCase()} · ${res.attuned ? 'ATTUNED' : 'NEW'}`;
    title = n.name;
    sub = `+${fmtC(res.insight)} insight`;
    subColor = col;
    art = n.art;
  }
  const setIcon = n && n.set && !bad ? SETS[n.set]?.icon : null;
  return (
    <div
      data-card={c.idx}
      data-tapme={tapme ? '1' : '0'}
      className={tapme ? 'tap-bob' : undefined}
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      style={
        {
          width: 120,
          height: 228,
          perspective: 800,
          cursor: tapme ? 'pointer' : 'default',
          '--reveal-tier': hint,
          '--reveal-glow': glow,
        } as CSSProperties
      }
    >
      <div
        data-inner="1"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformStyle: 'preserve-3d',
          transform: c.flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        <div
          className={`face reveal-material${res.kind === 'relic' ? ' relic-rim' : ''}`}
          data-back="1"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
          }}
        >
          <span className="px" style={{ fontSize: 28, color: hint }}>
            ?
          </span>
          <span
            data-ver="1"
            style={{
              display: c.scanned && !bad ? 'flex' : 'none',
              alignItems: 'center',
              gap: 4,
              fontSize: 9,
              letterSpacing: 1,
              color: 'var(--good)',
            }}
          >
            <Icon name="check" size={11} />
            VERIFIED
          </span>
          {tapme && (
            <span
              className="px"
              style={{ position: 'absolute', bottom: 12, fontSize: 8, color: 'var(--gold)' }}
            >
              TAP
            </span>
          )}
        </div>
        <div
          className={`face reveal-material${res.kind === 'relic' ? ' relic-rim' : ''}`}
          style={{
            transform: 'rotateY(180deg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '12px 8px 10px',
            gap: 7,
            textAlign: 'center',
            color,
          }}
        >
          <span
            style={{
              fontSize: 8,
              letterSpacing: 0.3,
              color: 'var(--on-tier)',
              background: tierVar(res.tier),
              padding: '2px 3px',
            }}
          >
            {label}
          </span>
          <span
            style={{ width: 58, height: 58, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {av ? (
              <span
                style={{
                  width: 54,
                  height: 54,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  color: 'var(--text)',
                  background: 'var(--well)',
                  border: `2px solid ${av.color}`,
                }}
              >
                <Icon name={av.icon} size={26} />
                <small style={{ fontSize: 7, fontWeight: 700, lineHeight: 1 }}>{av.size}</small>
              </span>
            ) : (
              art && <Icon name={art} size={40} />
            )}
          </span>
          <span style={{ fontSize: 11, lineHeight: 1.35, color: 'var(--text)', minHeight: 30 }}>{title}</span>
          <span style={{ fontSize: 10, color: subColor }}>{sub}</span>
          {upText && (
            <span
              className="px"
              style={{
                padding: '3px 4px',
                fontSize: 6,
                lineHeight: 1.4,
                color: 'var(--on-tier)',
                background: color,
                whiteSpace: 'nowrap',
              }}
            >
              {upText}
            </span>
          )}
          <span style={{ fontSize: 8, letterSpacing: 0.5, color: 'var(--text-muted)', marginTop: 'auto' }}>
            {res.memberName ? `by ${res.memberName}` : ''}
          </span>
          {setIcon && (
            <span style={{ position: 'absolute', top: 26, right: 9, width: 12, height: 12 }}>
              <Icon name={setIcon} size={12} color="var(--lime)" />
            </span>
          )}
          <span
            data-flash="1"
            style={{
              position: 'absolute',
              inset: 0,
              background: '#ffffff',
              opacity: 0,
              pointerEvents: 'none',
            }}
          />
        </div>
      </div>
    </div>
  );
}
