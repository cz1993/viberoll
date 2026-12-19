// derive(state): everything the UI shows and every number the actions use. Never stored.
import {
  AGENT,
  AGENT_BOOST_CAP,
  APPRENTICE,
  BUG_FAMILIES,
  BUG_FAMILY_IDS,
  FACETS,
  FACET_LEVELS,
  SET_AFFIXES,
  CONTEXT_TITHE,
  DUOS,
  INFERENCE_DISCOUNT,
  KEYSTONES,
  CONTEXT_SAMPLES_MAX,
  CONTEXT_SAMPLES_PER,
  CTX_CAP_14,
  CTX_SCALE_14,
  FINE_TUNE_SKILL,
  LEGEND,
  LEGENDARY_BASE_14,
  MAX_PASSES_CONTENT,
  MYTHIC_BASE_14,
  RELIC,
  TV,
  SWARM_SAMPLES,
  VERIFIER_BONUS,
  HEAT_FLOOR,
  HEAT_STEP,
  INCOME_BASE_14,
  CATCH_BASE_14,
  DEBT_STAGES,
  EVENT,
  HIT_TIERS,
  MASTERY_FX,
  META,
  META_ORDER,
  MILESTONES,
  NODE,
  NODES,
  NOMULT,
  nodesOfAge,
  QUANT,
  SETS,
  SET_ORDER,
  TIER,
  TIERS,
  TNODE,
  scaleFx,
  type Agent,
  type Fx,
  type FxKey,
  type HitTier,
  type Node,
  type QuantId,
  type Tier,
} from './content';
import { eligible, gradeOf, itemMult, tierOf } from './rules';
import type { Derived, Dist, Hint, Member, State } from './types';

/** Each model that retired at an age's end adds this much insight, forever. */
export const LEGACY_INSIGHT_PER_MODEL = 0.05;
/** Each artifact from an earlier age adds this much insight and token income, forever (v14 carry-over rule). */
export const LEGACY_INSIGHT_PER_ARTIFACT = 0.01;
export const LEGACY_INCOME_PER_ARTIFACT = 0.01;
/** Under v14 rules auto-prompt never fires faster than this (seconds), however many speed bonuses stack. */
export const AUTO_INTERVAL_FLOOR = 0.75;

const num = (fx: Fx, k: FxKey): number => (typeof fx[k] === 'number' ? (fx[k] as number) : 0);

export function derive(s: State): Derived {
  const fx: Fx = {};
  const bag = fx as Record<string, number | boolean | undefined>;
  const add = (o: Fx | undefined, k = 1) => {
    for (const [key, v] of Object.entries(o || {}) as [FxKey, number | boolean][]) {
      if (typeof v === 'number') bag[key] = ((bag[key] as number) || 0) + (NOMULT.has(key) ? v : v * k);
      else bag[key] = bag[key] || v;
    }
  };
  for (const [id, rk] of Object.entries(s.tree)) {
    const nd = TNODE[id];
    if (nd && rk > 0) add(scaleFx(nd.fx, rk));
  }
  for (const ev of s.events) if (ev.until > s.clock && EVENT[ev.id]?.fx) add(EVENT[ev.id].fx);
  if (s.legacy.models.length) add({ insightPct: LEGACY_INSIGHT_PER_MODEL * s.legacy.models.length });
  // Artifacts of earlier ages are legacy: they no longer sit in context, each pays a small permanent bonus instead.
  const legacyArtifacts = s.age > 0 ? NODES.filter((x) => x.age < s.age && s.owned[x.id]).length : 0;
  if (legacyArtifacts)
    add({
      insightPct: LEGACY_INSIGHT_PER_ARTIFACT * legacyArtifacts,
      incomePct: LEGACY_INCOME_PER_ARTIFACT * legacyArtifacts,
    });
  // Anachronisms are always on (rules 14).
  for (const id of Object.keys(s.relics || {})) if (s.rules >= 14 && RELIC[id]) add(RELIC[id].fx);
  // A Legendary-grade basic artifact brings its branch's power (rules 14), once per branch however many are in
  // context: a feature, not a percentage (P1, 2026-10-22).
  const powersOn = new Set<string>();
  for (const id of s.context)
    if (s.owned[id]) {
      add(NODE[id].fx, itemMult(s, id));
      const br = NODE[id].branch;
      if (s.rules >= 14 && TV[gradeOf(s, id)] >= TV.legendary && !powersOn.has(br)) {
        powersOn.add(br);
        add(LEGEND[br].fx);
      }
      const cuts = s.facets[id];
      if (cuts)
        cuts.forEach((choice, slot) => {
          const opt = FACETS[NODE[id].branch][slot]?.[choice];
          if (opt && s.owned[id] >= FACET_LEVELS[slot]) add(opt.fx);
        });
    }

  const sets = SET_ORDER.map((k) => {
    const S = SETS[k],
      owned = S.pieces.filter((p) => s.owned[p]).length,
      rule = S.rule || (fx.setsOwned ? 'owned' : s.setRule);
    const count =
      rule === 'owned' ? owned : S.pieces.filter((p) => s.owned[p] && s.context.includes(p)).length;
    // Earlier ages' stage bonuses go dormant with their artifacts; mastery and affixes are forever.
    if (S.age >= s.age || fx.legacySetsLive) for (const x of S.stages) if (count >= x) add(S.fx[x]);
    const mastered = owned === S.pieces.length;
    if (mastered) {
      add(MASTERY_FX);
      const ax = s.affixes[k];
      if (ax != null) add(SET_AFFIXES[k][ax].fx);
    }
    return {
      id: k,
      count,
      owned,
      size: S.pieces.length,
      stage: S.stages.filter((x) => count >= x).length,
      mastered,
      rule,
      age: S.age,
    };
  });
  const mset = new Set(sets.filter((x) => x.mastered).map((x) => x.id));
  const metas = META_ORDER.map((k) => {
    const M = META[k],
      done = M.sets.filter((x) => mset.has(x)).length,
      full = done === M.sets.length;
    if (full) add(M.fx);
    return {
      id: k,
      done,
      total: M.sets.length,
      full,
      found: M.sets.some((x) => SETS[x].pieces.some((p) => s.owned[p])),
    };
  });
  const ageNodes = nodesOfAge(s.age),
    codexN = ageNodes.filter((x) => s.owned[x.id]).length,
    codexPct = codexN / ageNodes.length;
  const milestones = MILESTONES.map((m, i) => {
    const need = Math.ceil(m.pct * ageNodes.length),
      got = codexN >= need;
    if (got) add(m.fx);
    return { i, ...m, got, need };
  });
  const fam: Partial<Record<string, number>> = {};
  for (const q of s.quirks) fam[q.fam] = (fam[q.fam] || 0) + 1;
  const bugSets = BUG_FAMILY_IDS.map((k) => {
    const c = fam[k] || 0,
      top = c >= 3 ? 3 : c >= 2 ? 2 : 0;
    if (top) add(BUG_FAMILIES[k].fx[top]);
    return { id: k, count: c, stage: top };
  });

  // Rules-14 keystone edges and the duos that cancel their prices.
  const v14 = s.rules >= 14,
    has = (id: string) => v14 && (s.tree[id] || 0) > 0,
    kC = has(KEYSTONES.context),
    kI = has(KEYSTONES.inference),
    kS = has(KEYSTONES.swarm),
    kV = has(KEYSTONES.verifier),
    duos = {
      batch: DUOS[0].keys.every(has),
      prior: DUOS[1].keys.every(has),
    };
  const ks = {
    samplesPer:
      (kS ? SWARM_SAMPLES : 1) +
      (kC ? Math.min(CONTEXT_SAMPLES_MAX, Math.floor(s.context.length / CONTEXT_SAMPLES_PER)) : 0),
    // Each duo cancels one price: Batch Inference lifts the pass cap, Prior Check waives the tithe.
    passCap: kI && !duos.batch ? 1 : MAX_PASSES_CONTENT,
    catchCost: 0,
    insightTithe: kC && !duos.prior ? CONTEXT_TITHE : 0,
    leakMult: kS ? 2 : 1,
    duos,
  };
  const unlocked: Record<QuantId, boolean> = { FP16: true, INT8: !!fx.int8, INT4: !!fx.int4 };
  const quant: QuantId = unlocked[s.quant] ? s.quant : 'FP16';
  const tilt = Math.min(0.6, num(fx, 'tilt') * (kC ? 2 : 1)),
    luck = num(fx, 'luck'),
    jackpot = num(fx, 'jackpot');
  const shield = 1 - Math.min(0.9, num(fx, 'debtShield'));
  const debtSlop = Math.min(0.35, s.debt * 0.004) * shield;
  const costMult = (1 + Math.min(3, s.debt * 0.02) * shield) * (1 + num(fx, 'bugCost'));
  const debtCatch = Math.min(0.3, s.debt * 0.004) * shield + num(fx, 'bugCatch');
  const confusion = Math.min(0.6, s.debt * 0.008) * shield;
  const debtStage = DEBT_STAGES.filter((x) => s.debt >= x).length;
  const distFor = (xt = 0, xl = 0, immune = false): Dist => {
    const t = Math.min(0.7, tilt + xt),
      l = luck + xl;
    const slop = Math.max(
      0.05,
      Math.min(
        0.95,
        TIER.slop.base * (1 - t) +
          (immune ? 0 : QUANT[quant].slop * (1 - Math.min(1, num(fx, 'quantGuard')))) +
          debtSlop,
      ),
    );
    const raw: Record<HitTier, number> = {
      common: TIER.common.base,
      rare: TIER.rare.base * (1 + l),
      ssr: TIER.ssr.base * (1 + l) * (1 + jackpot),
      // Keystone pass B1 (rules 14): the top two tiers ignore the Rare+ luck multiplier; jackpot and their own fx stay.
      legendary: (v14 ? LEGENDARY_BASE_14 : 0) * (1 + jackpot),
      mythic: (v14 ? MYTHIC_BASE_14 : TIER.mythic.base * (1 + l)) * (1 + jackpot) * (1 + num(fx, 'mythic')),
    };
    const sum = Object.values(raw).reduce((a, b) => a + b, 0);
    const dist = { slop } as Dist;
    for (const k of HIT_TIERS) dist[k] = (raw[k] / sum) * (1 - slop);
    return dist;
  };
  const discount = Math.min(0.6, num(fx, 'discount'));
  const perSample =
    10 *
    QUANT[quant].cost *
    (1 - discount) *
    costMult *
    Math.max(0.2, 1 + num(fx, 'evCost')) *
    (kI ? 1 - INFERENCE_DISCOUNT : 1);
  const slots = Math.max(1, 1 + num(fx, 'agents'));
  const named = s.squad
    .filter((id) => s.agents[id])
    .slice(0, slots)
    .map((id) => AGENT[id]);
  const crew: Agent[] = [...named];
  while (crew.length < slots) crew.push(APPRENTICE);
  const ctxSource = crew.reduce((b, a) => ((a.ctx || 3) > (b.ctx || 3) ? a : b), crew[0]);
  const ctxRaw = ctxSource.ctx || 3,
    ctxBase = v14 && s.age >= 1 ? Math.max(4, Math.round(ctxRaw * CTX_SCALE_14)) : ctxRaw,
    ctxSlots = v14 ? Math.min(CTX_CAP_14, ctxBase + num(fx, 'slots')) : ctxBase + num(fx, 'slots');
  const baseCatch = Math.max(
      0.05,
      Math.min(0.9, (v14 ? CATCH_BASE_14 : 0.5) + num(fx, 'catch') + (kV ? VERIFIER_BONUS : 0)) - debtCatch,
    ),
    guard = Math.min(0.8, num(fx, 'guard')),
    skBase = 1 + num(fx, 'agentSkill');
  const members: Member[] = crew.map((a, i) => {
    const k = a.skill;
    const sk =
      skBase +
      (a.id === 'apprentice' ? 0 : Math.min(AGENT_BOOST_CAP, s.agentBoost[a.id] ?? 0)) +
      (v14 ? FINE_TUNE_SKILL * (s.tune[a.id] ?? 0) : 0);
    return {
      id: a.id === 'apprentice' ? 'apprentice' + i : a.id,
      agent: a,
      dist: distFor((k.tilt || 0) * sk, (k.luck || 0) * sk, !!k.quantImmune),
      cost:
        perSample *
        (k.costMult && k.costMult < 1 ? Math.max(0.1, 1 - (1 - k.costMult) * sk) : k.costMult || 1) *
        (i > 0 ? 1 - Math.min(0.8, num(fx, 'squadDiscount')) : 1),
      catch:
        ks.leakMult === 1
          ? Math.min(0.97, baseCatch + (k.catch || 0) * sk)
          : 1 - Math.min(1, (1 - Math.min(0.97, baseCatch + (k.catch || 0) * sk)) * ks.leakMult),
      guard: Math.min(0.9, (k.guard || 0) * sk),
      pity: k.pity ? 1 + (k.pity - 1) * sk : 1,
      branch: k.branch,
      branchMult: k.branchMult ? 1 + (k.branchMult - 1) * sk : 1,
    };
  });
  const avg: Dist = { slop: 0, common: 0, rare: 0, ssr: 0, legendary: 0, mythic: 0 };
  members.forEach((m) => TIERS.forEach((t) => (avg[t] += m.dist[t] / members.length)));
  const frontier: Record<HitTier, Node[]> = { common: [], rare: [], ssr: [], legendary: [], mythic: [] };
  for (const x of NODES) if (eligible(s, x)) frontier[tierOf(s, x)].push(x);
  const hints: Hint[] = NODES.filter(
    (x) => !s.owned[x.id] && x.ctx.length && x.ch <= s.chapterReached + 1 && x.req.every((r) => s.owned[r]),
  )
    .map((x) => ({
      node: x,
      have: x.ctx.filter((c) => s.context.includes(c)).length,
      need: x.ctx.length,
      missing: x.ctx.filter((c) => !s.context.includes(c)),
    }))
    .filter((h) => h.have > 0 && h.have < h.need)
    .sort((a, b) => b.have / b.need - a.have / a.need);
  const passCost = members.reduce((a, m) => a + m.cost, 0);
  const attuning = NODES.filter((x) => x.ctx.length && eligible(s, x))
    .map((x) => ({ node: x, charge: s.attune[x.id] || 0 }))
    .sort((a, b) => b.charge - a.charge);
  const incomeRaw = ((v14 ? INCOME_BASE_14 : 0.5) + num(fx, 'income')) * (1 + num(fx, 'incomePct'));
  ks.catchCost = kV ? incomeRaw : 0;
  const stop = !!fx.stop,
    auto = !!fx.auto;
  return {
    fx,
    attuning,
    unlocked,
    quant,
    tilt,
    luck,
    jackpot,
    debtSlop,
    costMult,
    dist: avg,
    members,
    frontier,
    hints,
    slots,
    ctxSlots,
    ctxBase,
    ctxSource,
    perSample,
    passCost,
    sets,
    metas,
    milestones,
    codexN,
    codexPct,
    bugSets,
    catchRate: baseCatch,
    guard,
    income: incomeRaw * (1 - Math.min(0.8, num(fx, 'bugIncome'))),
    incomeRaw,
    stokeValue:
      (3 + NODES.filter((x) => x.branch === 'Fire' && s.owned[x.id]).length) *
      (1 + num(fx, 'stokeMult')) *
      (v14 ? Math.max(HEAT_FLOOR, 1 - HEAT_STEP * s.heat) : 1),
    autoStoke: num(fx, 'autoStoke'),
    recycle: !!fx.recycle,
    repairMult: 1 + num(fx, 'repairMult'),
    noSpread: !!fx.noSpread,
    agentDrop: 0.05 * (1 + num(fx, 'agentDrop')),
    levelBonus: num(fx, 'levelBonus'),
    debtCatch,
    confusion,
    debtStage,
    insightMult: (1 + num(fx, 'insightPct')) * (1 - confusion) * (1 - Math.min(0.8, num(fx, 'bugInsight'))),
    refineMult: 1 + num(fx, 'refine'),
    rerank: num(fx, 'rerank'),
    attuneMult: 1 + Math.max(0, num(fx, 'attuneSpeed')),
    reviewDiscount: Math.min(0.8, Math.max(0, num(fx, 'reviewDiscount'))),
    reviewSpeed: 1 + Math.max(0, num(fx, 'reviewSpeed')),
    pityMax: Math.max(10, 50 + num(fx, 'pity')),
    autoInterval: Math.max(
      s.rules >= 14 ? AUTO_INTERVAL_FLOOR * (fx.autoFloorHalf ? 0.5 : 1) : 0,
      3 / (1 + num(fx, 'autoSpeed')) / (1 + num(fx, 'autoPct')),
    ),
    stopUnlocked: stop,
    autoUnlocked: auto,
    ks,
    reviewing: !!s.review,
    hud: {
      squad: s.prompts > 0,
      codex: !!s.owned.charcoal,
      log: !!s.owned.ochre,
      context: !!s.owned.fiber,
      harness: !!s.owned.flint,
      numbers: !!s.owned.tally,
      sampler: !!s.seen.slop,
      debt: s.leaked > 0,
      maint: s.leaked > 0,
      stop,
      auto,
      quant: unlocked.INT8,
    },
  };
}
export type { Tier };
