// The game store: engine state plus everything the HUD needs that is not derived from it.
import { create } from 'zustand';
import {
  AGENT,
  AGES,
  BRANCHES,
  META,
  NODES,
  RELIC,
  TNODE,
  TV,
  nodesOfAge,
  crossAge as eCrossAge,
  DEFAULT_SEED,
  EVENT,
  LABS,
  NODE,
  SETS,
  TIER,
  assignSquad as eAssign,
  chooseAffix as eChooseAffix,
  cutFacet as eCutFacet,
  FACET_LEVELS,
  SET_AFFIXES,
  FACETS,
  benchAgent as eBench,
  fineTune as eFineTune,
  buyNode as eBuy,
  createState,
  derive,
  eraProgress,
  prompt as ePrompt,
  refactor as eRefactor,
  resolveChoice as eResolve,
  setAuto as eSetAuto,
  setBudget as eSetBudget,
  setMaint as eSetMaint,
  setQuant as eSetQuant,
  setTarget as eSetTarget,
  rewire as eRewire,
  startReview as eStartReview,
  stoke as eStoke,
  tick as eTick,
  toggleContext as eToggle,
  type Derived,
  type HudFlags,
  type EventOutcome,
  type HitTier,
  type SetId,
  type Preset,
  type PromptOutcome,
  type QuantId,
  type SampleResult,
  type State,
  type Target,
  type Tier,
  FINE_TUNE_BENCH,
  FINE_TUNE_CAP,
  FINE_TUNE_SKILL,
} from '../engine';
import {
  CHOICE_LINES,
  DEBT_STAGE_LINES,
  DEFAULT_WISH,
  EVENT_LINES,
  GUIDE,
  HUD_UNLOCK_LINES,
  NEW_TIER_LINES,
  RELIC_LINE,
  TUTORIAL,
  TUT_STOKES_NEEDED,
  BEATS,
  type Beat,
  type BeatId,
} from './copy';
import { beatActive, nextBeat } from './beats';
import { duePiece, pushSay, shownHud, slotFree } from './lessons';
import type { Banner, EventCard, LogEntry, Reward, Say, Toast } from './feed';
import { setSoundEnabled, sfx } from '../audio/sfx';
import { tierRamp } from '../world/pixelfx';
import { worldFx } from '../world/worldFx';
import { clusterOf, pullDestination } from '../world/pos';
import { celebrateSet } from '../world/celebrate';
import { animateAll, animateSel, motionOff, shakeStage, stageEl } from '../ui/anim';
import { fmtC } from '../ui/format';
import { repeatsOnly, repeatSummary } from './pulls';
import { applyOffline, type OfflineReport } from './offline';
import { browserStorage, clearSave, loadSave, writeSave, type SaveStorage } from './save';

export type Phase = 'story' | 'boot' | 'waking' | 'play';
export type Panel = 'codex' | 'harness' | 'road' | 'debt' | 'squad' | null;
export type Detail =
  | { kind: 'node'; id: string }
  | { kind: 'agent'; id: string }
  | { kind: 'quirk'; id: string }
  | { kind: 'relic'; id: string }
  | null;
export interface Reveal {
  key: string;
  results: SampleResult[];
  passes: number;
  hit: boolean;
  target: Target;
  /** Derived state before the prompt (odds shown on the cards). */
  before: Derived;
  /** An auto-prompt: no tray; the results commit by themselves after a beat. */
  auto: boolean;
}
export interface Spotlight {
  key: string;
  res: SampleResult;
  /** Closes by itself after this many ms (0 = waits for a click). */
  autoMs: number;
}
export interface ActStatus {
  text: string;
  until: number;
}
export interface Chip {
  key: string;
  text: string;
  color: string;
  until: number;
}
const TIER_COLOR = (t: Tier) => TIER[t].color;
/** Spotlight-worthy (prototype isBig): a Rare+ model, or an SSR+ artifact result, or an upgrade to SSR+. */
export const BIG = (x: SampleResult): boolean =>
  x.kind === 'relic' ||
  (x.kind === 'agent' && TV[x.tier] >= 2) ||
  (x.kind !== 'caught' &&
    x.kind !== 'leak' &&
    (TV[x.tier] >= 3 || (x.kind === 'refine' && !!x.upgraded && !!x.toGrade && TV[x.toGrade] >= 3)));

export interface GameStore {
  g: State;
  phase: Phase;
  typed: string;
  demo: number;
  sound: boolean;
  /** Reduced motion: true/false from the player's toggle, null = follow the OS. */
  reduceMotion: boolean | null;
  skipRepeats: boolean;
  /** Engine clock in ms-equivalent wall time for UI timers (advances with ticks). */
  now: number;
  hudSeen: string[];
  tutorialStep: number;
  tutorialDone: boolean;
  tutStokes: number;
  /** Onboarding beats finished (acted on, dismissed, or the moment passed). */
  beatsDone: string[];
  /** The onboarding beat the lesson queue has released; shown until it is done. */
  beatShown: BeatId | null;
  /** Store clock (ms) at which each lesson started: a HUD piece released or a beat shown. Not saved. */
  lessonAt: number[];
  /** Set once the feedback loop has paid out: reveals become fully automatic. */
  pityPaid: boolean;
  /** The boot screen is fading out (waking). */
  bootFade: boolean;
  /** Last failed prompt: the token count flashes red for a second. */
  nudgeAt: number;
  hidden: Record<string, 1>;
  reveal: Reveal | null;
  spotlight: Spotlight | null;
  log: LogEntry[];
  toasts: Toast[];
  eventCard: EventCard | null;
  banner: Banner | null;
  rewards: Reward[];
  says: Say[];
  act: Record<string, ActStatus>;
  chips: Record<string, Chip>;
  offline: OfflineReport | null;
  panel: Panel;
  detail: Detail;
  treeSel: string | null;
  /** The rewire button was clicked once; the next click within a few seconds confirms. */
  rewireArmed: boolean;
  codexFocus: string | null;
  once: Record<string, 1>;
  serial: number;
  autoAcc: number;
  stokeAcc: number;
  saveAcc: number;
  brokeAt: number;
  storage: SaveStorage | null;

  // lifecycle
  boot(storage?: SaveStorage | null): void;
  newGame(preset?: Preset, seed?: number): void;
  save(): void;
  reset(): void;
  // story and boot screen
  endStory(): void;
  replayStory(): void;
  setWish(text: string): void;
  submitBoot(): void;
  // play
  tickBy(dtSeconds: number): void;
  doPrompt(auto?: boolean, seedPrompt?: string): PromptOutcome | null;
  /** The tray (or the auto-prompt beat) is done: results commit to the world. */
  finishReveal(): void;
  openSpotlight(res: SampleResult, onClose?: () => void, autoMs?: number): void;
  closeSpotlight(): void;
  stoke(): void;
  toggleContext(id: string, swapOut?: string): void;
  assignSquad(id: string, slot: number): void;
  benchAgent(id: string): void;
  /** Spend tokens on a fielded model's next fine-tuning level (rules 14). */
  fineTune(id: string): void;
  buyNode(id: string): void;
  crossAge(): void;
  rewire(): void;
  cutFacet(id: string, slot: number, choice: number): void;
  chooseAffix(setId: SetId, choice: number): void;
  refactor(id: string): void;
  startReview(): void;
  setQuant(q: QuantId): void;
  setAuto(on: boolean): void;
  setTarget(t: Target): void;
  setBudget(b: number): void;
  setMaint(m: number): void;
  resolveChoice(yes: boolean): void;
  // ui
  openPanel(p: Panel, focus?: string | null): void;
  closeAll(): void;
  openDetail(d: Detail): void;
  selectTree(id: string | null): void;
  toggleSound(): void;
  toggleMotion(): void;
  toggleSkipRepeats(): void;
  skipRepeatReveal(): void;
  setDemo(x: number): void;
  /** Queue a bubble line; a lesson goes ahead of waiting chatter and is never dropped. */
  say(who: string, text: string, lesson?: boolean): void;
  nextSay(): void;
  toast(title: string, sub: string, color?: string): void;
  dismissReward(): void;
  skipTutorial(): void;
  tutHit(id: 'reveal' | 'collect' | 'prompt' | 'stoke' | 'harness'): void;
  /** Finish an onboarding beat (the player did it, dismissed it, or the moment passed). */
  beatDone(id: BeatId): void;
}

type NoKey<T> = T extends unknown ? Omit<T, 'key'> : never;
const randomSeed = () => (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;

export const useGame = create<GameStore>((set, get) => {
  const key = (p: string) => `${p}${++get().serial}`;
  const pushLog = (e: NoKey<LogEntry>) => {
    const entry = { ...e, key: key('l') } as LogEntry;
    set((s) => ({ log: [entry, ...s.log].slice(0, 6) }));
  };
  const once = (k: string): boolean => {
    if (get().once[k]) return false;
    set((s) => ({ once: { ...s.once, [k]: 1 } }));
    return true;
  };
  const sayG = (text: string) => get().say(GUIDE, text, true);
  let spotClose: (() => void) | null = null;
  let lastH5 = -1e9;
  let chipT: ReturnType<typeof setTimeout> | undefined;

  /** The squad reacts to a prompt: a chip over each model for its best result, moods, a high five for two hits. */
  const reactCrew = (r: PromptOutcome) => {
    const now = get().now;
    const rank = (x: SampleResult) =>
      x.kind === 'leak'
        ? -1
        : x.kind === 'caught'
          ? 0
          : 1 + TV[x.tier] + (x.kind === 'agent' ? 0.5 : 0) + (x.kind === 'refine' && x.upgraded ? 0.3 : 0);
    const best: Record<string, SampleResult> = {};
    for (const x of r.results) {
      const m = x.member ?? '',
        b = best[m];
      if (!b || rank(x) > rank(b)) best[m] = x;
    }
    const chips: Record<string, Chip> = {},
      act = { ...get().act },
      hitters: string[] = [];
    for (const [mid, x] of Object.entries(best)) {
      let text: string,
        color = TIER[x.tier].color,
        mood = 'cheering';
      if (x.kind === 'caught') {
        text = 'SLOP';
        color = '#8a8278';
        mood = 'sulking';
      } else if (x.kind === 'leak') {
        text = 'LEAK!';
        color = '#ff8a80';
        mood = 'oh no';
      } else if (x.kind === 'agent') text = 'NEW MODEL';
      else if (x.kind === 'refine') {
        if (x.upgraded && x.toGrade) {
          text = `${TIER[x.toGrade].label.toUpperCase()}↑`;
          color = TIER[x.toGrade].color;
        } else text = (x.toLv ?? 0) > (x.fromLv ?? 0) ? `LV ${x.toLv}` : 'COPY';
      } else text = `${TIER[x.tier].label.toUpperCase()}!`;
      if (mood === 'cheering') hitters.push(mid);
      chips[mid] = { key: key('k'), text, color, until: now + 2800 };
      act[mid] = { text: mood, until: now + 2600 };
    }
    let h5: string[] | null = null;
    if (hitters.length >= 2 && now - lastH5 > 8000) {
      lastH5 = now;
      h5 = hitters.slice(0, 2);
      for (const id of h5) act[id] = { text: 'high five!', until: now + 2600 };
    }
    set({ chips, act });
    clearTimeout(chipT);
    chipT = setTimeout(() => set({ chips: {} }), 2900);
    if (h5)
      setTimeout(() => {
        const [a, b] = h5!.map((id) => stageEl()?.querySelector(`[data-tile="${id}"]`) ?? null);
        if (!a || !b || motionOff()) return;
        const pa = worldFx.stagePoint(a),
          pb = worldFx.stagePoint(b),
          dir = pb[0] > pa[0] ? 1 : -1;
        a.animate([{ translate: '0 0' }, { translate: `${dir * 10}px -8px` }, { translate: '0 0' }], {
          duration: 380,
          delay: 320,
        });
        b.animate([{ translate: '0 0' }, { translate: `${-dir * 10}px -8px` }, { translate: '0 0' }], {
          duration: 380,
          delay: 320,
        });
        setTimeout(() => {
          worldFx.burst((pa[0] + pb[0]) / 2, pa[1] - 34, '#ffcf77', 18, true);
          sfx('high5');
        }, 500);
        if (once('h5'))
          setTimeout(
            () => sayG('Two hits in one prompt, so they high-fived. We just invented teamwork.'),
            900,
          );
      }, 0);
  };
  /** The models that were hammering a bug cheer when it is fixed. */
  const cheerFixers = () => {
    const now = get().now,
      act = { ...get().act };
    for (const [id, m] of Object.entries(worldFx.motes))
      if (m.fix) act[id] = { text: 'fixed it!', until: now + 1800 };
    set({ act });
  };
  /** A prompt failed: the button shakes, the count flashes red, Ember explains once in a while. */
  const nudge = () => {
    animateSel(
      '[data-tut="prompt"]',
      [
        { translate: '0 0' },
        { translate: '-6px 0' },
        { translate: '6px 0' },
        { translate: '-3px 0' },
        { translate: '0 0' },
      ],
      { duration: 300 },
    );
    sfx('error');
    const now = get().now;
    set({ nudgeAt: now });
    if (now - get().brokeAt > 12000) {
      set({ brokeAt: now });
      sayG('Out of tokens. Stoke the fire to charge the laptop, or prompt with cheaper models.');
    }
  };
  /** New set stages, masteries, meta-sets and codex milestones between two derived states (prototype detectRewards). */
  const detectRewards = (b: Derived, a: Derived, g: State) => {
    const out: Reward[] = [];
    a.sets.forEach((st, i) => {
      const p = b.sets[i],
        S = SETS[st.id];
      if (!p) return;
      if (st.stage > p.stage) {
        const th = S.stages[st.stage - 1];
        out.push({
          key: key('rw'),
          kind: 'stage',
          setId: st.id,
          eyebrow: `SET BONUS · ${th}/${st.size} ${st.rule === 'owned' ? 'FOUND' : 'IN CONTEXT'}`,
          title: S.name,
          text: S.text[th],
          color: '#b9f26b',
          full: th === st.size,
          pieces: [...S.pieces],
          until: 0,
        });
      }
      if (st.mastered && !p.mastered) {
        const cc = clusterOf(st.id, g.age);
        worldFx.landmark(st.id);
        setTimeout(() => {
          worldFx.ring(cc[0], cc[1], '#b9f26b', 10, 90, 900);
          worldFx.burst(cc[0], cc[1], '#b9f26b', 30);
        }, 500);
        out.push({
          key: key('rw'),
          kind: 'mastered',
          setId: st.id,
          eyebrow: S.ultimate ? 'ULTIMATE SET COMPLETE' : 'CONSTELLATION COMPLETE · SET MASTERED',
          title: S.name,
          text: S.ultimate
            ? 'Every wonder of this age, found. +5% insight forever.'
            : 'All pieces found. +5% insight forever, and a landmark rises in the world.',
          color: '#b9f26b',
          full: true,
          pieces: [...S.pieces],
          until: 0,
        });
      }
    });
    a.metas.forEach((m, i) => {
      if (m.full && !b.metas[i]?.full)
        out.push({
          key: key('rw'),
          kind: 'meta',
          eyebrow: 'META-SET COMPLETE',
          title: META[m.id].name,
          text: META[m.id].text,
          color: '#b9f26b',
          full: true,
          pieces: [],
          until: 0,
        });
    });
    a.milestones.forEach((m, i) => {
      if (m.got && !b.milestones[i]?.got)
        out.push({
          key: key('rw'),
          kind: 'milestone',
          eyebrow: `CODEX ${Math.round(m.pct * 100)}% · ${a.codexN}/${nodesOfAge(g.age).length} FOUND`,
          title: 'Codex reward',
          text: m.text,
          color: '#ffcf77',
          full: m.pct >= 1,
          pieces: [],
          until: 0,
        });
    });
    const cel: Record<string, 'stage' | 'mastery'> = {};
    for (const x of out)
      if (x.setId && (x.kind === 'stage' || x.kind === 'mastered'))
        cel[x.setId] = cel[x.setId] === 'mastery' || x.kind === 'mastered' ? 'mastery' : 'stage';
    Object.entries(cel).forEach(([k, v], i) => setTimeout(() => celebrateSet(k, v, get().g), i * 1100));
    if (!out.length) return;
    set((st) => ({ rewards: [...st.rewards, ...out] }));
    if (out.some((x) => x.kind === 'stage') && once('set'))
      sayG('Pieces of the same constellation hum together. Keep them in context and the set wakes up.');
    if (out.some((x) => x.kind === 'mastered') && once('mastery'))
      sayG('A whole constellation, complete. Every one we finish makes us smarter, forever.');
    if (out.some((x) => x.kind === 'milestone') && once('ms'))
      sayG('The Codex rewards us for every tenth of the world we find. Collect them all.');
  };
  /** A random event lands: card, sound, a burst or a jolt, bugs and fixes marked in the world (prototype onEvent). */
  const onEvent = (ev: EventOutcome, now: number) => {
    const def = EVENT[ev.id];
    if (!def) return;
    if (def.choice) {
      sfx('rumble');
      const line = CHOICE_LINES[def.id] ?? CHOICE_LINES.shipIt;
      get().say(line.who, line.text);
      return;
    }
    const color = def.good ? '#8ce3bf' : '#ff8a80';
    set({
      eventCard: {
        key: key('e'),
        id: def.id,
        kicker: def.good ? 'LUCKY BREAK' : 'BAD LUCK',
        title: def.name.toUpperCase(),
        sub: def.text + (ev.amount ? ` +${fmtC(ev.amount)} tokens.` : ''),
        color,
        until: now + 4200,
      },
    });
    pushLog({ type: 'event', ev, name: def.name, color });
    if (def.good) {
      sfx('levelup');
      worldFx.burst(720, 110, color, 28, true);
    } else {
      sfx('error');
      shakeStage(5, 2, 240);
    }
    for (const q of ev.bugs ?? []) {
      worldFx.glitch(q.at[0], q.at[1]);
      worldFx.ring(q.at[0], q.at[1], '#ff8a80', 6, 40, 500);
    }
    for (const at of ev.fixed ?? []) {
      worldFx.ring(at[0], at[1], '#8ce3bf', 8, 48, 520);
      worldFx.repaired(at[0], at[1]);
    }
    if (ev.amount) worldFx.floatText(720, 150, `+${fmtC(ev.amount)}`, '#ffcf77', true);
    if (once('ev' + ev.id) && EVENT_LINES[ev.id]) get().say(GUIDE, EVENT_LINES[ev.id]);
  };

  /** Everything that happens when results commit to the world: log, lines, unlocks, set and chapter changes. */
  const commitResults = (r: PromptOutcome, before: Derived) => {
    const s = get(),
      g = s.g,
      d = derive(g);
    for (const x of [...r.results].reverse()) pushLog({ type: 'result', res: x });
    // Each result lands in the world: the pin pops in, a ring and a float, a hole in the fog (prototype finishSeq).
    type Land = {
      at: readonly [number, number];
      color: string;
      text: string;
      pop: string | null;
      hole?: string;
      glitch?: boolean;
      big?: boolean;
      /** A pin that pops: its pickup burst's tier. */
      tier?: Tier;
    };
    const lands: Land[] = [];
    for (const x of r.results) {
      if (x.kind === 'discovery')
        lands.push({
          at: pullDestination(g, x),
          color: TIER[x.tier].color,
          text: `+${fmtC(x.insight)}`,
          pop: `[data-pin="${x.id}"] [data-pin-inner]`,
          hole: x.id,
          tier: x.tier,
        });
      else if (x.kind === 'leak')
        lands.push({
          at: pullDestination(g, x),
          color: '#ff8a80',
          text: `+${x.quirk.e} debt`,
          pop: `[data-quirk="${x.quirk.id}"] [data-quirk-inner]`,
          glitch: true,
        });
      else if (x.kind === 'relic')
        lands.push({
          at: pullDestination(g, x),
          color: TIER.mythic.color,
          text: `+${fmtC(x.insight)}`,
          pop: `[data-relic="${x.id}"] [data-pin-inner]`,
          big: true,
          tier: 'mythic',
        });
      else if (x.kind === 'refine')
        lands.push({
          at: pullDestination(g, x),
          color: TIER[x.upgraded && x.toGrade ? x.toGrade : x.tier].color,
          tier: x.upgraded && x.toGrade ? x.toGrade : x.tier,
          text:
            x.upgraded && x.toGrade
              ? `${TIER[x.toGrade].label.toUpperCase()}!`
              : (x.toLv ?? 0) > (x.fromLv ?? 0)
                ? `LV ${x.toLv}`
                : `+${fmtC(x.insight)}`,
          pop: x.id ? `[data-pin="${x.id}"] [data-pin-inner]` : null,
          big: !!x.upgraded,
        });
    }
    setTimeout(
      () =>
        lands.slice(0, 16).forEach((l, i) => {
          if (l.pop)
            animateSel(
              l.pop,
              [
                { transform: 'scale(0)', opacity: 0 },
                { transform: l.big ? 'scale(1.8)' : 'scale(1.4)', opacity: 1, offset: 0.6 },
                { transform: 'scale(1)', opacity: 1 },
              ],
              {
                duration: l.big ? 700 : 480,
                delay: i * 70,
                easing: 'cubic-bezier(.2,.8,.2,1.3)',
                fill: 'backwards',
              },
            );
          setTimeout(() => {
            worldFx.ring(l.at[0], l.at[1], l.color, 10, l.big ? 90 : 56, l.big ? 820 : 620);
            worldFx.floatText(l.at[0], l.at[1] - 22, l.text, l.color);
            if (l.glitch) worldFx.glitch(l.at[0], l.at[1]);
            if (l.hole) worldFx.addHole(l.hole, performance.now());
            if (l.tier) worldFx.collect(l.at[0], l.at[1], tierRamp(l.tier));
          }, i * 70);
        }),
      0,
    );
    if (r.results.some((x) => x.forced) && !s.pityPaid) {
      set({ pityPaid: true });
      setTimeout(
        () =>
          sayG(
            'That was the feedback loop paying out: a guaranteed breakthrough. From here on I’ll run the reviews for you.',
          ),
        1500,
      );
    }
    reactCrew(r);
    // Ember's commentary.
    const rg = r.results.find((x) => x.kind === 'leak' && x.regression);
    if (rg && once('regress'))
      sayG('Nobody hallucinated that one. The world just got big. Complexity hallucinates on its own.');
    const atd = r.results.find((x) => x.kind === 'discovery' && x.attuned);
    if (atd && atd.kind === 'discovery')
      sayG(`Attuned. ${NODE[atd.id].name} came out of the noise exactly as planned. That’s engineering.`);
    if (d.attuning.length && once('attuneStart'))
      sayG('All the pieces are in context. Every sample now attunes us to it. At 100% it’s ours.');
    if (r.results.some((x) => x.kind === 'discovery' && x.scripted))
      sayG(`You asked for “${g.seedPrompt}”. You got a rock. Welcome to sampling.`);
    else {
      for (const x of r.results)
        if (x.newTier && NEW_TIER_LINES[x.tier as keyof typeof NEW_TIER_LINES])
          sayG(NEW_TIER_LINES[x.tier as keyof typeof NEW_TIER_LINES]);
      for (const x of r.results)
        if (x.kind === 'relic')
          get().say(GUIDE, RELIC[x.id] ? `“${RELIC[x.id].name}.” ${RELIC_LINE}` : RELIC_LINE);
      for (const x of r.results)
        if (x.kind === 'agent') {
          const a = AGENT[x.agentId];
          get().say(
            a.name,
            `${a.line} (${LABS[a.lab].name} · bench ${a.bench} · ${x.deployed ? 'joined the squad' : 'waiting on the bench'})`,
          );
        }
      const up = r.results.find((x) => x.kind === 'refine' && x.upgraded);
      if (up && up.kind === 'refine' && up.id && once('up'))
        sayG(
          `That copy was ${TIER[up.tier].label}, so ${NODE[up.id].name} became ${TIER[up.toGrade!].label}. Look at it shine.`,
        );
      for (const x of r.results) {
        if (x.kind !== 'refine' || !x.id) continue;
        const opened = FACET_LEVELS.filter((L) => (x.fromLv ?? 0) < L && (x.toLv ?? 0) >= L);
        if (opened.length) {
          get().toast(
            `${NODE[x.id].name} reached Lv ${opened[opened.length - 1]}`,
            'A facet can be cut. Open the artifact to choose.',
            '#ffcf77',
          );
          if (once('facet'))
            sayG('Copies leave room to cut a facet into the stone. Pick well: a facet never heals.');
        }
      }
      const lv = r.results.find((x) => x.kind === 'refine' && !x.upgraded && (x.toLv ?? 0) > (x.fromLv ?? 0));
      if (lv && lv.kind === 'refine' && lv.id && once('lv'))
        sayG(
          `Another ${NODE[lv.id].name}. Copies stack: it’s Lv ${lv.toLv} now. A rarer copy would upgrade it.`,
        );
      if ((r.passes ?? 1) > 1 && once('passes'))
        sayG(
          r.hit
            ? `${r.passes} passes until it landed. Persistence, with a budget.`
            : `${r.passes} passes and nothing good. The budget ran dry. That’s the gamble.`,
        );
    }
    // HUD pieces unlock in the engine now; the lesson queue (releaseLessons) shows each one and says its line.
    if (d.sets.some((x) => x.owned >= 2) && s.hudSeen.includes('context') && once('sets'))
      sayG(HUD_UNLOCK_LINES.sets);
    // Sets, meta-sets, milestones, then the chapter banner and the omens.
    detectRewards(before, d, g);
    if (g.chapterReached > 0 && once(`chapter:${g.chapterReached}`)) {
      const ch = g.chapterReached,
        C = AGES[g.age].chapters[ch];
      setTimeout(() => {
        set({
          banner: {
            key: key('b'),
            eyebrow: 'A NEW CHAPTER · THE WORLD DENOISES',
            title: C.name,
            sub: 'Something new stirs at the edge of the noise.',
            until: get().now + 4200,
          },
        });
        worldFx.chapterReveal(110 + (ch - 1) * 18, 110 + ch * 18);
        sfx('drum');
        setTimeout(() => sayG(`“${C.name}”. I’d tell you what comes next, but nobody knows.`), 1200);
      }, 800);
    }
    const ep = eraProgress(g, d);
    for (const o of ep.omens)
      if (o.met && once(`omen:${o.id}`)) {
        sfx('fanfare', 'ssr');
        worldFx.burst(720, 60, '#cf99ff', 40, true);
        get().toast(`OMEN FULFILLED · ${ep.met}/${ep.omens.length}`, o.done, '#cf99ff');
        sayG(
          ep.open
            ? `Every omen is fulfilled. Can you feel it? ${g.age === 0 ? 'The age of stone' : 'This age'} is ending.`
            : 'An omen. The world is changing. Tap the chapter plaque to see the road ahead.',
        );
      }
  };

  const checkDebtStage = (prevStage: number) => {
    const d = derive(get().g),
      st = d.debtStage;
    if (st > prevStage && once(`st${st}`)) {
      sayG(DEBT_STAGE_LINES[st]);
      if (st >= 3) shakeStage(6, 3, 260);
    }
    if (st === 0 && prevStage > 0 && once('clean')) sayG('Clean again. I can think.');
  };

  /** What the guide says as a HUD piece grinds into place (the numbers and debt lines read the world as it is now). */
  const hudLine = (k: string): string | undefined => {
    const g = get().g;
    if (k === 'numbers')
      return `Tally marks! Turns out we have ${Math.floor(g.compute)} tokens. I’d have guessed “some”.`;
    if (k === 'debt')
      return `Uh-oh. That one slipped past the verifier. Now everyone believes “${g.quirks[g.quirks.length - 1]?.name ?? 'something silly'}”. Slide the squad toward MAINTAIN and we’ll fix it.`;
    return HUD_UNLOCK_LINES[k];
  };
  /**
   * The lesson queue: release one due HUD piece, or show the next onboarding beat, when a slot is free and no line
   * is waiting in the bubble (so the piece and its line arrive together).
   */
  const releaseLessons = (d: Derived) => {
    let s = get();
    if (s.phase !== 'play') return;
    const shown = shownHud(d, s.hudSeen);
    // A held beat whose moment passed (the pull took the breakthrough, points came back) is done, even if the
    // bubble never rendered it; otherwise it would hold the slot for every later beat.
    if (s.beatShown && !beatActive(s.g, { ...d, hud: shown }, s.beatShown)) {
      get().beatDone(s.beatShown);
      s = get();
    }
    if (s.spotlight || (s.reveal && !s.reveal.auto) || s.says.length > 1) return;
    const piece = duePiece(d, s.hudSeen);
    const beat =
      !piece && s.tutorialDone && !s.beatShown ? nextBeat(s.g, { ...d, hud: shown }, s.beatsDone) : null;
    if (!piece && !beat) return;
    if (!slotFree(s.lessonAt, s.now)) return;
    const lessonAt = [...s.lessonAt.filter((t) => s.now - t < 60_000), s.now];
    if (piece) {
      set({ hudSeen: [...s.hudSeen, piece], lessonAt });
      const line = hudLine(piece);
      if (line) sayG(line);
    } else if (beat) set({ beatShown: beat.id, lessonAt });
  };

  return {
    g: createState('fresh', DEFAULT_SEED),
    phase: 'boot',
    typed: '',
    demo: 1,
    sound: true,
    reduceMotion: null,
    skipRepeats: false,
    now: 0,
    hudSeen: [],
    tutorialStep: 0,
    tutorialDone: false,
    tutStokes: 0,
    beatsDone: [],
    beatShown: null,
    lessonAt: [],
    pityPaid: false,
    bootFade: false,
    nudgeAt: -1e9,
    hidden: {},
    reveal: null,
    spotlight: null,
    log: [],
    toasts: [],
    eventCard: null,
    banner: null,
    rewards: [],
    says: [],
    act: {},
    chips: {},
    offline: null,
    panel: null,
    detail: null,
    treeSel: null,
    rewireArmed: false,
    codexFocus: null,
    once: {},
    serial: 0,
    autoAcc: 0,
    stokeAcc: 0,
    saveAcc: 0,
    brokeAt: -1e9,
    storage: null,

    boot(storage = browserStorage()) {
      worldFx.reset();
      const file = loadSave(storage);
      if (!file) {
        set({ storage, g: createState('fresh', randomSeed()), phase: 'boot', skipRepeats: false });
        return;
      }
      const away = (Date.now() - file.savedAt) / 1000;
      const { state, report } =
        file.phase === 'play' ? applyOffline(file.g, away) : { state: file.g, report: null };
      const d = derive(state);
      setSoundEnabled(file.sound);
      set({
        storage,
        g: state,
        phase: file.phase,
        hudSeen: file.hudSeen,
        sound: file.sound,
        reduceMotion: file.reduceMotion ?? null,
        skipRepeats: file.skipRepeats ?? false,
        tutorialDone: file.tutorialDone,
        // A saved prompt has already landed. Its transient tray is never replayed.
        tutorialStep: file.tutorialDone
          ? TUTORIAL.length
          : state.prompts > 0
            ? Math.max(2, Math.min(TUTORIAL.length - 1, file.tutorialStep ?? 0))
            : 0,
        tutStokes: file.tutStokes ?? 0,
        reveal: null,
        hidden: {},
        beatsDone: file.beatsDone ?? [],
        beatShown: null,
        lessonAt: [],
        offline: report && report.seconds >= 60 ? report : null,
        once: {
          [`chapter:${state.chapterReached}`]: 1,
          ...Object.fromEntries(
            Object.keys(d.hud)
              .filter((k) => d.hud[k as keyof typeof d.hud])
              .map((k) => [k, 1]),
          ),
        },
      });
      if (report && report.seconds >= 60) {
        const h = Math.floor(report.seconds / 3600),
          m = Math.round((report.seconds % 3600) / 60);
        pushLog({ type: 'offline', seconds: report.seconds, tokens: report.tokens });
        get().toast(
          'While you were away',
          `${h ? `${h}h ` : ''}${m}m · ${report.tokens >= 0 ? '+' : ''}${Math.round(report.tokens)} tokens${report.spawned.length ? ` · ${report.spawned.length} hallucinations spread` : ''}${report.repaired.length ? ` · ${report.repaired.length} fixed` : ''}${report.tokenSeconds < report.seconds ? ` · tokens capped at ${report.tokenSeconds / 3600}h` : ''}${report.banked ? ` · ${report.banked} prompts banked` : ''}`,
          '#ffcf77',
        );
      }
    },
    newGame(preset = 'fresh', seed = randomSeed()) {
      worldFx.reset();
      const g = createState(preset, seed),
        d = derive(g);
      set({
        g,
        phase: preset === 'fresh' ? 'boot' : 'play',
        typed: '',
        bootFade: false,
        hidden: {},
        reveal: null,
        spotlight: null,
        log: [],
        toasts: [],
        eventCard: null,
        banner: null,
        rewards: [],
        says: [],
        act: {},
        chips: {},
        offline: null,
        panel: null,
        detail: null,
        treeSel: null,
        once: { 'chapter:0': 1 },
        tutorialStep: preset === 'fresh' ? 0 : TUTORIAL.length,
        tutorialDone: preset !== 'fresh',
        tutStokes: 0,
        beatsDone: [],
        beatShown: null,
        lessonAt: [],
        pityPaid: false,
        hudSeen: Object.keys(d.hud).filter((k) => d.hud[k as keyof typeof d.hud]),
      });
      if (preset === 'sandbox')
        setTimeout(
          () =>
            sayG(
              'Welcome back. Charcoal and the torch hum together: that’s a set. Two pieces in context wake it.',
            ),
          600,
        );
      get().save();
    },
    save() {
      const s = get();
      writeSave(s.storage, {
        v: 1,
        savedAt: Date.now(),
        g: s.g,
        phase: s.phase === 'waking' ? 'boot' : s.phase,
        hudSeen: s.hudSeen,
        hudReleased: true,
        sound: s.sound,
        reduceMotion: s.reduceMotion,
        skipRepeats: s.skipRepeats,
        tutorialDone: s.tutorialDone,
        tutorialStep: s.tutorialStep,
        tutStokes: s.tutStokes,
        beatsDone: s.beatsDone,
      });
      set({ saveAcc: 0 });
    },
    reset() {
      clearSave(get().storage);
      get().newGame('fresh');
    },

    endStory() {
      if (get().phase === 'story') set({ phase: 'boot' });
    },
    replayStory() {
      set({ phase: 'story' });
    },
    setWish(text) {
      if (get().phase !== 'boot') return;
      set({ typed: text.slice(0, 30) });
      sfx('type');
    },
    submitBoot() {
      if (get().phase !== 'boot') return;
      const text = (get().typed.trim() || DEFAULT_WISH).slice(0, 30);
      sfx('press');
      set({ phase: 'waking', typed: text, bootFade: false });
      setTimeout(() => {
        if (get().phase !== 'waking') return;
        set({ bootFade: true });
        worldFx.boil(1600);
      }, 450);
      setTimeout(() => {
        if (get().phase !== 'waking') return;
        set({ phase: 'play' });
        get().doPrompt(false, text);
        get().save();
      }, 1500);
    },

    tickBy(dtSeconds) {
      const s = get();
      if (s.phase !== 'play') return;
      const dt = Math.min(2, dtSeconds) * s.demo,
        prevStage = derive(s.g).debtStage;
      const t = eTick(s.g, dt);
      const now = s.now + dt * 1000;
      const inspected = s.detail;
      const repaired = inspected?.kind === 'quirk' && !t.state.quirks.some((q) => q.id === inspected.id);
      set({ g: t.state, now, detail: repaired ? null : inspected });
      if (t.reviewDone) {
        const rd = t.reviewDone;
        rd.at.forEach((a, i) => setTimeout(() => worldFx.ring(a[0], a[1], '#8ce3bf', 8, 50, 560), i * 60));
        worldFx.reviewed();
        sfx('fanfare', 'ssr');
        pushLog({ type: 'review', n: rd.n });
        sayG(`Review done. ${rd.n} hallucination${rd.n > 1 ? 's' : ''} gone, debt at zero. Back to work.`);
        get().toast('Code review complete', `${rd.n} hallucinations fixed · debt cleared`, '#8ce3bf');
      }
      if (t.spawned?.length) {
        for (const q of t.spawned) {
          pushLog({ type: 'spread', quirk: q });
          worldFx.glitch(q.at[0], q.at[1]);
          worldFx.ring(q.at[0], q.at[1], '#ff8a80', 6, 40, 500);
        }
        sfx('leak');
        if (once('spread'))
          sayG(
            `“${t.spawned[0].parent}” turned into “${t.spawned[0].name}”. Hallucinations breed hallucinations.`,
          );
      }
      if (t.repaired) {
        const q = t.repaired;
        worldFx.ring(q.at[0], q.at[1], '#8ce3bf', 8, 48, 520);
        worldFx.repaired(q.at[0], q.at[1]);
        sfx('repair');
        cheerFixers();
        pushLog({ type: 'repair', quirk: q });
        if (once('repair')) sayG(`Fixed. Nobody believes “${q.name}” anymore. Mostly.`);
      }
      if (t.event) onEvent(t.event, now);
      checkDebtStage(prevStage);
      // Timers.
      const st = get();
      if (st.eventCard && st.eventCard.until <= now) set({ eventCard: null });
      if (st.banner && st.banner.until <= now) set({ banner: null });
      if (st.toasts.some((x) => x.until <= now)) set({ toasts: st.toasts.filter((x) => x.until > now) });
      const d = derive(st.g);
      releaseLessons(d);
      // Auto-prompt.
      if (d.autoStoke > 0) {
        const acc = st.stokeAcc + dt;
        if (acc >= 1) {
          set({ stokeAcc: 0 });
          worldFx.stokeFx(d.stokeValue, st.hudSeen.includes('numbers'), true);
          sfx('crackle');
        } else set({ stokeAcc: acc });
      }
      if (st.g.auto && d.autoUnlocked && !st.reveal && !st.spotlight) {
        const acc = st.autoAcc + dt;
        if (acc >= d.autoInterval && st.g.compute >= d.passCost) {
          set({ autoAcc: 0 });
          get().doPrompt(true);
        } else set({ autoAcc: acc });
      }
      // Autosave every 5 s of play.
      const sa = get().saveAcc + dt;
      if (sa >= 5) get().save();
      else set({ saveAcc: sa });
    },

    doPrompt(auto = false, seedPrompt?: string) {
      const s = get();
      if (s.phase !== 'play' || s.reveal || s.spotlight) return null;
      const before = derive(s.g),
        r = ePrompt(s.g, seedPrompt ?? null, !auto);
      if (r.error) {
        if (!auto) {
          if (r.error === 'review')
            get().toast(
              'Code review in progress',
              'Everything is paused until the review finishes.',
              '#8ce3bf',
            );
          else nudge();
        }
        return null;
      }
      // Finds stay hidden in the world until the tray commits them.
      const hidden = { ...s.hidden };
      for (const x of r.results) {
        if (x.kind === 'discovery') hidden[x.id] = 1;
        if (x.kind === 'leak') hidden[x.quirk.id] = 1;
      }
      const act = { ...s.act };
      for (const m of before.members) act[m.id] = { text: 'sampling', until: s.now + 1200 };
      set({
        g: r.state,
        hidden,
        act,
        panel: auto ? s.panel : null,
        detail: auto ? s.detail : null,
        reveal: {
          key: key('r'),
          results: r.results,
          passes: r.passes ?? 1,
          hit: !!r.hit,
          target: r.target ?? 'any',
          before,
          auto,
        },
      });
      if (!auto) {
        animateSel(
          '[data-tut="prompt"]',
          [{ translate: '0 0' }, { translate: '0 4px' }, { translate: '0 0' }],
          {
            duration: 170,
          },
        );
        sfx('press');
        get().tutHit('prompt');
      }
      if (s.skipRepeats && s.tutorialDone && repeatsOnly(r.results)) {
        get().skipRepeatReveal();
        return r;
      }
      worldFx.castFx(r.results, r.passes ?? 1);
      sfx('whoosh');
      worldFx.boil(900);
      if (auto)
        setTimeout(() => {
          if (!get().reveal?.auto) return;
          const big = r.results.find(BIG);
          if (big) get().openSpotlight(big, () => get().finishReveal(), 3600);
          else get().finishReveal();
        }, 720);
      return r;
    },
    skipRepeatReveal() {
      const { reveal: rv, toasts: earlier } = get();
      if (!rv || !repeatsOnly(rv.results)) return;
      get().finishReveal();
      if (!rv.auto) {
        const passes = rv.passes > 1 ? ' · ' + rv.passes + ' passes' : '';
        const target = rv.target === 'any' ? '' : rv.hit ? ' · target hit' : ' · target missed';
        // Only the latest notice is visible. Keep this pull's facet and omen news in it.
        const lines = [repeatSummary(rv.results)];
        for (const t of get().toasts) {
          if (!earlier.includes(t)) lines.push(t.title + ' · ' + t.sub);
        }
        get().toast('No new finds' + passes + target, lines.join('\n'), '#a7edda');
      }
    },
    finishReveal() {
      const s = get(),
        rv = s.reveal;
      if (!rv) return;
      const hidden = { ...s.hidden };
      for (const x of rv.results) {
        if (x.kind === 'discovery') delete hidden[x.id];
        if (x.kind === 'leak') delete hidden[x.quirk.id];
      }
      spotClose = null;
      set({ reveal: null, spotlight: null, hidden });
      commitResults(
        { state: s.g, results: rv.results, passes: rv.passes, hit: rv.hit, target: rv.target },
        rv.before,
      );
      if (!rv.auto) get().save();
    },
    openSpotlight(res, onClose, autoMs = 0) {
      spotClose = onClose ?? null;
      set({ spotlight: { key: key('sp'), res, autoMs } });
    },
    closeSpotlight() {
      if (!get().spotlight) return;
      set({ spotlight: null });
      const f = spotClose;
      spotClose = null;
      f?.();
    },
    stoke() {
      const s = get();
      if (s.phase !== 'play' || (s.reveal && !s.reveal.auto) || s.g.review) return;
      const d0 = derive(s.g);
      set({ g: eStoke(s.g) });
      worldFx.stokeFx(d0.stokeValue, get().hudSeen.includes('numbers'), false);
      sfx('stoke');
      get().tutHit('stoke');
    },
    toggleContext(id, swapOut) {
      const g = get().g,
        r = eToggle(g, id, swapOut);
      if (r.error === 'full') {
        get().openDetail({ kind: 'node', id });
        return;
      }
      if (r.error === 'legacy') {
        get().toast(
          'A legacy artifact',
          'Things from an earlier age no longer sit in context. They pay a small bonus from the old quarter.',
          '#c9bfae',
        );
        return;
      }
      if (r.error) return;
      if (r.state.context.length > g.context.length) get().beatDone('context');
      const before = derive(g),
        after = derive(r.state);
      set({ g: r.state, detail: swapOut ? null : get().detail });
      sfx('grind');
      const unlocked =
        r.state.context.includes(id) &&
        NODES.find(
          (x) => x.ctx.includes(id) && !r.state.owned[x.id] && after.frontier[x.tier as HitTier]?.includes(x),
        );
      if (unlocked)
        sayG(
          `${unlocked.ctx.map((c) => NODE[c].name).join(' + ')}… all in context. Attuning has begun: every sample adds charge.`,
        );
      detectRewards(before, after, r.state);
    },
    assignSquad(id, slot) {
      const before = derive(get().g),
        r = eAssign(get().g, id, slot);
      if (r.error) return;
      const a = AGENT[id],
        after = derive(r.state);
      set({
        g: r.state,
        detail: null,
        act: { ...get().act, [id]: { text: 'reporting in', until: get().now + 2200 } },
      });
      sfx('swap');
      const idx = after.members.findIndex((m) => m.id === id);
      setTimeout(
        () =>
          animateAll(
            `[data-edslot="${idx}"],[data-tile="${id}"]`,
            [{ scale: '.82' }, { scale: '1.1' }, { scale: '1' }],
            {
              duration: 340,
              easing: 'cubic-bezier(.2,.8,.2,1.3)',
            },
          ),
        0,
      );
      if (before.members.map((m) => m.id).join() !== after.members.map((m) => m.id).join())
        get().toast(
          r.out ? `${a.name} in · ${AGENT[r.out].name} to the bench` : `${a.name} deployed`,
          a.skillText,
          TIER_COLOR(a.tier),
        );
      if (r.dropped?.length)
        get().toast(
          'Context window shrank',
          `${r.dropped.map((x) => NODE[x].name).join(', ')} left context.`,
          '#ff8a80',
        );
    },
    benchAgent(id) {
      const r = eBench(get().g, id);
      if (r.error) {
        get().toast('Someone has to work', 'Keep at least one named model deployed.', '#ff8a80');
        return;
      }
      set({ g: r.state, detail: null });
      sfx('flip');
    },
    fineTune(id) {
      const r = eFineTune(get().g, id);
      if (r.error === 'cost') {
        get().toast(
          'Not enough tokens',
          `Fine-tuning ${AGENT[id].short} costs ${fmtC(r.cost)}. Stoke the fire.`,
          '#ff8a80',
        );
        return;
      }
      if (r.error) return;
      set({ g: r.state });
      sfx('buy');
      get().toast(
        `${AGENT[id].name} · fine-tuned ${r.level}/${FINE_TUNE_CAP}`,
        `−${fmtC(r.cost)} tokens · skill +${Math.round(FINE_TUNE_SKILL * 100)}% · benchmark +${Math.round(FINE_TUNE_BENCH * 100)}%`,
        '#8ce3bf',
      );
      if (once('tune')) sayG('Trained on our own mistakes. It knows the fire now.');
    },
    buyNode(id) {
      const r = eBuy(get().g, id);
      if (r.error === 'cost') {
        sfx('error');
        get().toast('Not enough tokens', 'The fire is still working on it.', '#ff8a80');
        return;
      }
      if (r.error === 'budget') {
        sfx('error');
        get().toast(
          'No points left',
          'Chapters, mastered sets and the next age add more. Rewire to spend differently.',
          '#ff8a80',
        );
        return;
      }
      if (r.error) return;
      set({ g: r.state });
      const n = TNODE[id],
        c = (BRANCHES as Record<string, { color: string } | undefined>)[n.br ?? '']?.color ?? '#d6c3a3';
      sfx(n.type === 'keystone' ? 'fanfare' : n.type === 'notable' ? 'levelup' : 'buy', 'ssr');
      setTimeout(() => {
        const el = stageEl()?.querySelector(`[data-tnode="${id}"]`);
        if (!el || motionOff()) return;
        el.animate(
          [
            { scale: '1.5', filter: 'brightness(2)' },
            { scale: '1', filter: 'brightness(1)' },
          ],
          {
            duration: 460,
            easing: 'cubic-bezier(.2,.8,.2,1.3)',
          },
        );
        const p = worldFx.stagePoint(el);
        worldFx.ring(p[0], p[1], c, 10, n.type === 'keystone' ? 90 : 46, 600, true);
        if (n.type === 'keystone') worldFx.burst(p[0], p[1], c, 40, true);
      }, 0);
      get().toast(
        `${n.type === 'keystone' ? 'Keystone' : 'Learned'} · ${n.name}${n.max > 1 ? ` ${r.rank}/${n.max}` : ''}`,
        n.text,
        '#8ce3bf',
      );
      get().tutHit('harness');
    },
    crossAge() {
      const r = eCrossAge(get().g);
      if (r.error || !r.crossing) return;
      const to = AGES[r.crossing.to];
      get().beatDone('crossing');
      set({
        g: r.state,
        panel: null,
        detail: null,
        once: { ...get().once, 'chapter:0': 1 },
        banner: {
          key: key('b'),
          eyebrow: 'A NEW AGE',
          title: to.name.toUpperCase(),
          sub: 'The noise settles. The fire is a furnace now.',
          until: get().now + 5200,
        },
      });
      sfx('fanfare', 'mythic');
      worldFx.flash('#f5efe0', 600);
      worldFx.crossing(r.crossing.to);
      worldFx.chapterReveal(110 + 4 * 18, 110);
      get().toast(
        'A new age',
        `${r.crossing.retired.length} models retired into legacy · insight carried`,
        '#ffcf77',
      );
      if (to.arrival) sayG(to.arrival);
      get().save();
    },
    rewire() {
      const s = get();
      if (!s.rewireArmed) {
        set({ rewireArmed: true });
        setTimeout(() => set({ rewireArmed: false }), 3500);
        return;
      }
      const r = eRewire(s.g);
      set({ rewireArmed: false });
      if (r.error === 'review') {
        get().toast('Code review in progress', 'Rewire once it is clean.', '#8ce3bf');
        return;
      }
      if (r.error) return;
      set({ g: r.state, treeSel: 'core' });
      sfx('swap');
      get().toast('Rewired', `${r.points} points forgotten · ${Math.round(r.refund)} tokens back`, '#ffcf77');
      sayG('New habits. Same fire. Let’s see what we build this time.');
    },
    cutFacet(id, slot, choice) {
      const r = eCutFacet(get().g, id, slot, choice);
      if (r.error) return;
      set({ g: r.state });
      get().beatDone('facet');
      const opt = FACETS[NODE[id].branch][slot][choice];
      sfx('buy');
      get().toast(
        `${NODE[id].name} · ${opt.name}`,
        `Cut into the stone: ${opt.text}`,
        TIER[NODE[id].tier].color,
      );
    },
    chooseAffix(setId, choice) {
      const r = eChooseAffix(get().g, setId, choice);
      if (r.error) return;
      set({
        g: r.state,
        rewards: get().rewards.filter((x) => !(x.kind === 'mastered' && x.setId === setId)),
      });
      get().beatDone('affix');
      const opt = SET_AFFIXES[setId][choice];
      sfx('setOn');
      get().toast(`${SETS[setId].name} · ${opt.name}`, opt.text, '#b9f26b');
    },
    refactor(id) {
      const r = eRefactor(get().g, id);
      if (r.error) {
        get().toast('Not enough tokens', 'Old hallucinations cost more. Stoke the fire.', '#ff8a80');
        return;
      }
      const q = get().g.quirks.find((x) => x.id === id);
      set({ g: r.state, detail: null });
      sfx('repair');
      if (q) {
        pushLog({ type: 'repair', quirk: q });
        worldFx.ring(q.at[0], q.at[1], '#8ce3bf', 8, 48, 520);
        worldFx.repaired(q.at[0], q.at[1]);
      }
    },
    startReview() {
      const r = eStartReview(get().g);
      if (r.error === 'cost') {
        get().toast('Not enough tokens', 'A review costs twice the one-by-one price.', '#ff8a80');
        return;
      }
      if (r.error) return;
      set({ g: r.state, panel: null, detail: null });
      sfx('drum');
      sayG('Architecture and code review. Everybody stop. Nobody prompts until it’s clean.');
    },
    setQuant(q) {
      set({ g: eSetQuant(get().g, q) });
    },
    setAuto(on) {
      set({ g: eSetAuto(get().g, on) });
    },
    setTarget(t) {
      set({ g: eSetTarget(get().g, t) });
    },
    setBudget(b) {
      set({ g: eSetBudget(get().g, b) });
    },
    setMaint(m) {
      set({ g: eSetMaint(get().g, m) });
    },
    resolveChoice(yes) {
      const r = eResolve(get().g, yes);
      set({ g: r.state });
      if (r.result) {
        const x = r.result;
        pushLog({ type: 'choice', out: x });
        if (x.id === 'deal' && yes) {
          if (x.win) {
            sfx('fanfare', 'ssr');
            worldFx.burst(720, 300, '#ffde86', 50, true);
            get().say('???', `You won ${fmtC(x.bet ?? 0)} tokens. Your verifier kept you honest this time.`);
          } else {
            sfx('rumble');
            shakeStage(8, 3, 300);
            get().say('???', `Lost ${fmtC(x.bet ?? 0)} tokens. Still rolling dice, I see.`);
          }
        } else if (x.id === 'shipIt' && yes) {
          sfx('collect');
          for (const q of x.bugs ?? []) {
            worldFx.glitch(q.at[0], q.at[1]);
            worldFx.ring(q.at[0], q.at[1], '#ff8a80', 6, 40, 500);
          }
          sayG(
            `Shipped. +${fmtC(x.gain ?? 0)} tokens… and ${(x.bugs ?? []).length} new hallucinations. Classic.`,
          );
        } else if (x.id === 'deal' || x.id === 'shipIt') {
          sfx('flip');
          sayG(
            x.id === 'deal'
              ? 'Good call. We engineer, we don’t gamble. Mostly.'
              : 'Sleep on it. The hallucinations can wait for someone else.',
          );
        }
        if (r.result.id === 'audit')
          get().toast(
            yes ? 'Clean bill' : r.result.bugs?.length ? 'The audit found things' : 'The audit found nothing',
            yes
              ? `−${r.result.paid} tokens. It smiles. Too widely.`
              : r.result.bugs?.length
                ? `${r.result.bugs.length} hallucinations. “Just a formality.”`
                : 'It left disappointed.',
            yes || !r.result.bugs?.length ? '#8ce3bf' : '#ff8a80',
          );
        if (r.result.id === 'benchmark' && yes) {
          const a = r.result.boosted ? AGENT[r.result.boosted] : null;
          get().toast(
            r.result.win ? `${a?.name ?? 'Your model'} placed!` : 'Did not place',
            r.result.win
              ? `Skill +25% for good (now +${Math.round((r.result.boost ?? 0) * 100)}%) · −${r.result.paid} tokens`
              : `−${r.result.paid} tokens. Benchmarks are rigged anyway.`,
            r.result.win ? '#8ce3bf' : '#ff8a80',
          );
          if (r.result.win && a) get().say(a.name, 'Told you I was bigger.');
        }
      }
    },

    openPanel(p, focus = null) {
      set({ panel: p, detail: null, codexFocus: focus });
      if (p === 'harness') {
        get().tutHit('harness');
        get().beatDone('budget');
      }
    },
    closeAll() {
      set({ panel: null, detail: null });
    },
    openDetail(d) {
      set({ detail: d });
    },
    selectTree(id) {
      set({ treeSel: id });
    },
    toggleSound() {
      const on = !get().sound;
      setSoundEnabled(on);
      set({ sound: on });
      if (on) sfx('blip');
      get().save();
    },
    toggleSkipRepeats() {
      set({ skipRepeats: !get().skipRepeats });
      get().save();
    },
    toggleMotion() {
      const cur =
        get().reduceMotion ??
        (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
      set({ reduceMotion: !cur });
      get().save();
    },
    setDemo(x) {
      set({ demo: x });
    },
    say(who, text, lesson) {
      set((s) => ({ says: pushSay(s.says, { key: key('s'), who, text, lesson }) }));
    },
    nextSay() {
      set((s) => ({ says: s.says.slice(1) }));
    },
    toast(title, sub, color = '#ffcf77') {
      set((s) => ({
        toasts: [...s.toasts.slice(-2), { key: key('t'), title, sub, color, until: s.now + 3600 }],
      }));
    },
    dismissReward() {
      set((s) => ({ rewards: s.rewards.slice(1) }));
    },
    skipTutorial() {
      set({ tutorialDone: true, tutorialStep: TUTORIAL.length });
      get().save();
    },
    tutHit(id) {
      const s = get();
      if (s.tutorialDone) return;
      const step = TUTORIAL[s.tutorialStep];
      if (!step || step.id !== id) return;
      if (id === 'stoke') {
        const n = s.tutStokes + 1;
        set({ tutStokes: n });
        if (n < TUT_STOKES_NEEDED) return;
      }
      const next = s.tutorialStep + 1;
      set({ tutorialStep: next, tutorialDone: next >= TUTORIAL.length });
    },
    beatDone(id) {
      const s = get();
      if (s.beatsDone.includes(id)) return;
      set({ beatsDone: [...s.beatsDone, id], beatShown: s.beatShown === id ? null : s.beatShown });
    },
  };
});

/** derive() memoised per engine-state object, so one tick costs one derive however many components read it. */
const cache = new WeakMap<State, Derived>();
export function derivedOf(g: State): Derived {
  let d = cache.get(g);
  if (!d) {
    d = derive(g);
    cache.set(g, d);
  }
  return d;
}
export const selectDerived = (s: GameStore) => derivedOf(s.g);
/** Reveal pacing: tap every card during the tutorial, semi-auto after it, fully automatic after the first pity payout. */
export type Pacing = 'tap' | 'semi' | 'auto';
/** The HUD as the player sees it: engine flags masked by what the lesson queue has released (one object per state). */
let hudMemo: { d: Derived; seen: readonly string[]; hud: HudFlags } | null = null;
export const selectHud = (s: GameStore): HudFlags => {
  const d = derivedOf(s.g);
  if (!hudMemo || hudMemo.d !== d || hudMemo.seen !== s.hudSeen)
    hudMemo = { d, seen: s.hudSeen, hud: shownHud(d, s.hudSeen) };
  return hudMemo.hud;
};
/**
 * The onboarding beat on screen: the one the lesson queue released, while its moment lasts. The queue only releases
 * beats once the five-step tutorial is done and the game is in play.
 */
export const selectBeat = (s: GameStore): Beat | null =>
  s.beatShown && s.phase === 'play' && beatActive(s.g, { ...derivedOf(s.g), hud: selectHud(s) }, s.beatShown)
    ? (BEATS.find((b) => b.id === s.beatShown) ?? null)
    : null;
export const selectPacing = (s: GameStore): Pacing =>
  !s.tutorialDone && s.tutorialStep < 3 ? 'tap' : s.pityPaid ? 'auto' : 'semi';
