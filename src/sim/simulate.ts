// Headless run: engine tick at a fixed step, the bot in between, metrics sampled every minute.
import {
  learningWindowOpen,
  AGES,
  LEGEND,
  MILESTONES,
  NODE,
  RELICS,
  SETS,
  SET_ORDER,
  TIERS,
  createState,
  derive,
  eraProgress,
  gradeOf,
  tick,
  treePoints,
  type HudFlags,
  type State,
  type Tier,
  TV,
} from '../engine';
import { applyOffline } from '../game/offline';
import { Bot, DEFAULT_BOT, type BotOptions } from './bot';

export interface Sample {
  t: number;
  compute: number;
  insight: number;
  debt: number;
  debtStage: number;
  bugs: number;
  codexN: number;
  treePoints: number;
  income: number;
  passCost: number;
  catchRate: number;
  slots: number;
  ctxSlots: number;
  mastered: number;
  prompts: number;
  chapter: number;
  age: number;
  /** Owned artifacts at Legendary grade or above (each carries its branch power). */
  legendary: number;
  /** Legendary powers live right now (a Legendary-grade item of that branch sits in context). */
  powers: number;
  /** Anachronisms found. */
  relics: number;
  /** Fine-tuning levels held by the squad (rules 14). */
  tuneLv: number;
}
/** One block of a session schedule: play this long, then stay away this long. */
export interface SessionBlock {
  playMinutes: number;
  awayHours: number;
}
/** A play session of a scheduled run. Every session after the first begins with a return from away. */
export interface SessionRecord {
  /** Wall clock and play clock at the start of the session, and its seconds of play. */
  wallAt: number;
  playAt: number;
  playSeconds: number;
  /** Seconds away before this session (0 for the first), and the seconds the offline replay applied. */
  away: number;
  awayApplied: number;
  /** The away cap cut the replay short. */
  capped: boolean;
  /** Tokens earned while away, the purse on return, and the price of one pass then. */
  tokensAway: number;
  tokensOnReturn: number;
  passCost: number;
  /** Hallucinations that spread while away. */
  spread: number;
  /** Rules 16: prompts banked by this absence, and the best tier of each banked prompt played this session. */
  banked: number;
  bankedTiers: Tier[];
  /** Seconds at Fragile or worse in the session's first ten minutes, and the seconds observed (≤ 600). */
  fragileSeconds: number;
  observedSeconds: number;
}
export interface SimResult {
  seed: number;
  hours: number;
  rules: number;
  firstNodeAt: number | null;
  /** First observed closure of rules-15 protection (purchase, prompt cap or time cap). */
  learningWindowEndAt: number | null;
  /** Tick-resolution measurements, independent of sampleEvery. */
  opening: {
    fragileSeconds: number;
    reachedFragile: boolean;
    hallucinations5: number | null;
    hallucinations10: number | null;
  };
  samples: Sample[];
  /** chapterAt[age][chapter] */
  chapterAt: (number | null)[][];
  /** omenAt[age][omenId] */
  omenAt: Record<string, number | null>[];
  /** Time the age began (index = age). */
  ageAt: (number | null)[];
  /** Wall-clock time the age began, away time included (index = age). Equals ageAt in a continuous run. */
  ageWallAt: (number | null)[];
  /** Scheduled runs only: one record per play session. */
  sessions: SessionRecord[];
  hudAt: Record<keyof HudFlags, number | null>;
  masteredAt: Record<string, number | null>;
  milestoneAt: (number | null)[];
  tierSeenAt: Record<Tier, number | null>;
  agentAt: Record<string, number>;
  keystoneAt: Record<string, number | null>;
  /** First artifact to reach Legendary grade, and the first legendary power live in context. */
  legendGradeAt: number | null;
  legendPowerAt: number | null;
  /** relicAt[relicId] */
  relicAt: Record<string, number | null>;
  totals: {
    prompts: number;
    samples: number;
    caught: number;
    leaked: number;
    stokes: number;
    reviews: number;
    fixes: number;
    /** Fine-tuning levels bought, and the tokens they cost. */
    tunes: number;
    tuneSpent: number;
    events: Record<string, number>;
  };
  finalAge: number;
  final: State;
}
export interface SimOptions {
  hours: number;
  seed: number;
  /** Rules version; defaults to a fresh game's. */
  rules?: number;
  /** End once this age begins, but retain at least the first ten minutes. */
  stopAtAge?: number;
  dt?: number;
  bot?: Partial<BotOptions>;
  sampleEvery?: number;
  /** Play in sessions: each block plays `playMinutes` of play clock, then the game is closed for `awayHours` and the
   *  offline replay runs on return. The list is cycled until `hours` of wall clock elapse (pass the list's total to
   *  play it once); an away block with no session after it is not replayed. `ageAt` and the other `*At` times are
   *  play clock; `ageWallAt` adds the time away. */
  schedule?: SessionBlock[];
}

export function simulate(o: SimOptions): SimResult {
  const dt = o.dt ?? 0.25,
    sampleEvery = o.sampleEvery ?? 60,
    bot = new Bot({ ...DEFAULT_BOT, ...o.bot });
  const fresh = createState('fresh', o.seed);
  let s: State = { ...fresh, rules: o.rules ?? fresh.rules };
  const res: SimResult = {
    seed: o.seed,
    hours: o.hours,
    rules: s.rules,
    firstNodeAt: null,
    learningWindowEndAt: null,
    opening: { fragileSeconds: 0, reachedFragile: false, hallucinations5: null, hallucinations10: null },
    samples: [],
    chapterAt: AGES.map((a, ai) => a.chapters.map((_, i) => (ai === 0 && i === 0 ? 0 : null))),
    omenAt: AGES.map((a) => Object.fromEntries(a.omens.map((x) => [x.id, null]))),
    ageAt: AGES.map((_, i) => (i === 0 ? 0 : null)),
    ageWallAt: AGES.map((_, i) => (i === 0 ? 0 : null)),
    sessions: [],
    hudAt: {
      squad: null,
      codex: null,
      log: null,
      context: null,
      harness: null,
      numbers: null,
      sampler: null,
      debt: null,
      maint: null,
      stop: null,
      auto: null,
      quant: null,
    },
    masteredAt: Object.fromEntries(SET_ORDER.map((k) => [k, null])),
    milestoneAt: MILESTONES.map(() => null),
    tierSeenAt: { slop: null, common: null, rare: null, ssr: null, legendary: null, mythic: null },
    agentAt: { ember: 0 },
    keystoneAt: { s5: null, cK: null, iK: null, sK: null, vK: null },
    legendGradeAt: null,
    legendPowerAt: null,
    relicAt: Object.fromEntries(RELICS.map((r) => [r.id, null])),
    totals: {
      prompts: 0,
      samples: 0,
      caught: 0,
      leaked: 0,
      stokes: 0,
      reviews: 0,
      fixes: 0,
      tunes: 0,
      tuneSpent: 0,
      events: {},
    },
    finalAge: 0,
    final: s,
  };
  const end = o.hours * 3600;
  let nextSample = 0,
    stokes = 0,
    reviews = 0,
    fixes = 0,
    tunes = 0,
    tuneSpent = 0;
  const events: Record<string, number> = {};
  let previousMark = 0,
    previousStage = 0,
    wall = 0,
    session: SessionRecord | null = null;
  const mark = (now: number) => {
    const d = derive(s),
      p = eraProgress(s, d);
    // Integrate the previous observed stage over elapsed play time, clipped at ten minutes.
    if (previousStage >= 2) res.opening.fragileSeconds += Math.max(0, Math.min(now, 600) - previousMark);
    if (now <= 600 && d.debtStage >= 2) res.opening.reachedFragile = true;
    previousMark = now;
    previousStage = d.debtStage;
    if (now >= 300) res.opening.hallucinations5 ??= s.quirks.length;
    if (now >= 600) res.opening.hallucinations10 ??= s.quirks.length;
    if (s.treeSpent > 0) res.firstNodeAt ??= now;
    if (s.rules >= 15 && !learningWindowOpen(s)) res.learningWindowEndAt ??= now;
    res.ageAt[s.age] ??= now;
    res.ageWallAt[s.age] ??= o.schedule ? wall : now;
    for (let i = 0; i <= s.chapterReached; i++) res.chapterAt[s.age][i] ??= now;
    for (const om of p.omens) if (om.met) res.omenAt[s.age][om.id] ??= now;
    for (const k of Object.keys(res.hudAt) as (keyof HudFlags)[]) if (d.hud[k]) res.hudAt[k] ??= now;
    for (const st of d.sets) if (st.mastered) res.masteredAt[st.id] ??= now;
    d.milestones.forEach((m, i) => {
      if (m.got) res.milestoneAt[i] ??= now;
    });
    for (const t of TIERS) if (s.seen[t]) res.tierSeenAt[t] ??= now;
    for (const a of Object.keys(s.agents)) res.agentAt[a] ??= now;
    for (const k of Object.keys(res.keystoneAt)) if ((s.tree[k] || 0) > 0) res.keystoneAt[k] ??= now;
    const legendary = Object.keys(s.owned).filter((id) => TV[gradeOf(s, id)] >= TV.legendary),
      powers = new Set(
        legendary.filter((id) => s.context.includes(id)).map((id) => LEGEND[NODE[id].branch].name),
      ).size;
    if (legendary.length) res.legendGradeAt ??= now;
    if (powers) res.legendPowerAt ??= now;
    for (const id of Object.keys(s.relics)) res.relicAt[id] ??= now;
    if (now >= nextSample) {
      nextSample += sampleEvery;
      res.samples.push({
        t: now,
        compute: s.compute,
        insight: s.insight,
        debt: s.debt,
        debtStage: d.debtStage,
        bugs: s.quirks.length,
        codexN: d.codexN,
        treePoints: treePoints(s),
        income: d.income,
        passCost: d.passCost,
        catchRate: d.catchRate,
        slots: d.slots,
        ctxSlots: d.ctxSlots,
        mastered: d.sets.filter((x) => x.mastered).length,
        prompts: s.prompts,
        chapter: s.chapterReached,
        age: s.age,
        legendary: legendary.length,
        powers,
        relics: Object.keys(s.relics).length,
        tuneLv: Object.values(s.tune).reduce((a, b) => a + b, 0),
      });
    }
  };
  // One engine tick, then one bot step.
  const step = (): void => {
    const t = tick(s, dt);
    s = t.state;
    if (t.event) events[t.event.id] = (events[t.event.id] || 0) + 1;
    const before = s.compute;
    const b = bot.step(s, dt);
    s = b.state;
    stokes += b.step.stokes;
    fixes += b.step.fixed;
    if (b.step.reviewed) reviews++;
    if (b.step.tuned) {
      tunes++;
      tuneSpent += before - b.state.compute;
    }
    if (b.step.banked) session?.bankedTiers.push(b.step.banked);
  };
  mark(0);
  if (!o.schedule) {
    for (let now = 0; now < end - 1e-9;) {
      step();
      now = s.clock;
      mark(now);
      if (o.stopAtAge != null && s.age >= o.stopAtAge && now >= 600) break;
    }
  } else {
    let play = 0;
    for (let i = 0; ; i++) {
      const block = o.schedule[i % o.schedule.length];
      const rec: SessionRecord = {
        wallAt: wall,
        playAt: play,
        playSeconds: 0,
        away: 0,
        awayApplied: 0,
        capped: false,
        tokensAway: 0,
        tokensOnReturn: s.compute,
        passCost: derive(s).passCost,
        spread: 0,
        banked: 0,
        bankedTiers: [],
        fragileSeconds: 0,
        observedSeconds: 0,
      };
      if (i > 0) {
        const away = o.schedule[(i - 1) % o.schedule.length].awayHours * 3600;
        const r = applyOffline(s, away);
        s = r.state;
        wall += away;
        Object.assign(rec, {
          wallAt: wall,
          away,
          awayApplied: r.report.seconds,
          capped: r.report.capped,
          tokensAway: r.report.tokens,
          tokensOnReturn: s.compute,
          passCost: derive(s).passCost,
          spread: r.report.spawned.length,
          banked: r.report.banked,
        });
        mark(play);
      }
      res.sessions.push(rec);
      session = rec;
      const length = block.playMinutes * 60;
      for (let t = 0; t < length - 1e-9; t += dt) {
        const stage = derive(s).debtStage;
        if (t < 600) {
          rec.observedSeconds += dt;
          if (stage >= 2) rec.fragileSeconds += dt;
        }
        step();
        play += dt;
        wall += dt;
        rec.playSeconds += dt;
        mark(play);
      }
      if (o.stopAtAge != null && s.age >= o.stopAtAge && play >= 600) break;
      if (wall + block.awayHours * 3600 >= end - 1e-9) break;
    }
  }
  res.final = s;
  res.totals = {
    prompts: s.prompts,
    samples: s.samples,
    caught: s.caught,
    leaked: s.leaked,
    stokes,
    reviews,
    fixes,
    tunes,
    tuneSpent,
    events,
  };
  res.finalAge = s.age;
  return res;
}
export const setName = (k: string): string => SETS[k as keyof typeof SETS]?.name ?? k;
