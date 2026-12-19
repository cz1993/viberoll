// PROMPT: squad samples (stop rule within a budget) → verifier → commit.
import {
  agentsOfAge,
  ATTUNE,
  BAG_BALLS,
  BAG_REFILL_AT,
  BREAKTHROUGH_N,
  GROUNDING_CAP,
  RELICS,
  GROUNDING_LV,
  HIT_TIERS,
  LV_GAIN,
  MAX_BUGS,
  NODE,
  NODES,
  REGRESSIONS,
  TIER,
  TIERS,
  TV,
  chapterIn,
  chaptersFor,
  type Node,
  type Tier,
} from './content';
import { derive } from './derive';
import { freeSpot, newQuirk } from './bugs';
import { rng, type Rng } from './rng';
import {
  LV_CAP,
  learningWindowOpen,
  bestSeen,
  breakthroughInPool,
  eligible,
  frontierOf,
  gradeCapFor,
  gradeOf,
  relicDraw,
  tierOf,
} from './rules';
import { fillSquad } from './squad';
import type {
  Derived,
  DiscoveryResult,
  Dist,
  Member,
  PromptOutcome,
  RefineResult,
  SampleResult,
  State,
  Target,
} from './types';

function drawTier(dist: Dist, r: Rng): Tier {
  let x = r();
  for (const t of TIERS) {
    x -= dist[t];
    if (x < 0) return t;
  }
  return 'common';
}
/** Rules 14: the noise bag. Top up at the current odds when it runs low, draw a ball, remove it. */
function drawTierBagged(s: State, dist: Dist, r: Rng): Tier {
  if (s.rules < 14) return drawTier(dist, r);
  let total = TIERS.reduce((a, t) => a + s.bag[t], 0);
  if (total < BAG_REFILL_AT) {
    // Whole balls go in the bag; the fraction is carried to the next refill (a 0.3-ball tier gets a ball every third time).
    s.bagCarry = { ...s.bagCarry };
    for (const t of TIERS) {
      const want = dist[t] * BAG_BALLS + (s.bagCarry[t] || 0),
        whole = Math.floor(want);
      s.bag[t] += whole;
      s.bagCarry[t] = want - whole;
    }
    total = TIERS.reduce((a, t) => a + s.bag[t], 0);
  }
  const w = {} as Dist;
  for (const t of TIERS) w[t] = s.bag[t] / (total || 1);
  const tier = drawTier(w, r);
  if (s.bag[tier] > 0) s.bag[tier]--;
  return tier;
}
function discover(s: State, d: Derived, node: Node, tier: Tier, m: Member): DiscoveryResult {
  s.owned[node.id] = 1;
  const insight =
    TIER[tier].insight * d.insightMult * (m.branch && m.branch === node.branch ? m.branchMult : 1);
  s.insight += insight;
  const slotted = s.context.length < d.ctxSlots;
  if (slotted) s.context.push(node.id);
  if (node.fx.agents) fillSquad(s, derive(s).slots);
  return { kind: 'discovery', tier, id: node.id, insight, slotted };
}
/** A duplicate: levels (and maybe grades) an owned artifact. Context items first, lowest grade first. */
function copyOf(s: State, d: Derived, tier: Tier, r: Rng): RefineResult {
  const owned = Object.keys(s.owned),
    ids = (s.context.length ? s.context : owned).filter((id) => s.owned[id]);
  const insight = TIER[tier].insight * 0.6 * d.insightMult * d.refineMult;
  s.insight += insight;
  if (!ids.length) return { kind: 'refine', tier, id: null, insight };
  // Rules 14: a copy of an artifact already at Lv 10+ becomes a grounding charge instead of a level.
  if (s.rules >= 14) {
    const high = ids.filter((id) => s.owned[id] >= GROUNDING_LV);
    const gradeMode = s.dupeModel !== 'levels';
    const canUpAny = ids.some((id) => gradeMode && TV[gradeOf(s, id)] < TV[gradeCapFor(s, id, tier)]);
    if (high.length === ids.length && !canUpAny) {
      const id = high[Math.floor(r() * high.length)];
      s.grounding = Math.min(GROUNDING_CAP, s.grounding + 1);
      return { kind: 'refine', tier, id, insight, fromLv: s.owned[id], toLv: s.owned[id], grounded: true };
    }
  }
  const gradeMode = s.dupeModel !== 'levels',
    canUp = (id: string) => gradeMode && TV[gradeOf(s, id)] < TV[gradeCapFor(s, id, tier)];
  let cands = ids.filter(canUp);
  if (!cands.length && gradeMode && TV[tier] >= 2) cands = owned.filter(canUp);
  if (!cands.length) cands = ids;
  const low = Math.min(...cands.map((id) => TV[gradeOf(s, id)]));
  cands = cands.filter((id) => TV[gradeOf(s, id)] === low);
  const id = cands[Math.floor(r() * cands.length)],
    fromLv = s.owned[id],
    fromGrade = gradeOf(s, id);
  const gradeCap = gradeCapFor(s, id, tier);
  s.owned[id] = Math.min(LV_CAP, fromLv + (s.dupeModel === 'grade' ? 0 : LV_GAIN[tier] + d.levelBonus));
  if (gradeMode && TV[gradeCap] > TV[fromGrade]) s.grade = { ...s.grade, [id]: gradeCap };
  const toGrade = gradeOf(s, id);
  return {
    kind: 'refine',
    tier,
    id,
    insight,
    fromLv,
    toLv: s.owned[id],
    fromGrade,
    toGrade,
    upgraded: toGrade !== fromGrade,
  };
}
function sampleOne(
  s: State,
  d: Derived,
  m: Member,
  r: Rng,
  rerankFn: () => boolean,
  gentle: boolean,
  floorRare = false,
  free = false,
): SampleResult {
  s.pity += m.pity;
  s.samples++;
  const rdy = NODES.find((x) => x.ctx.length && s.attune[x.id] >= 1 && eligible(s, x));
  if (rdy) {
    delete s.attune[rdy.id];
    const rt = tierOf(s, rdy),
      nt = !s.seen[rt];
    s.seen[rt] = true;
    if (TV[rt] >= 3) s.pity = 0;
    return { ...discover(s, d, rdy, rt, m), newTier: nt, attuned: true };
  }
  const forced = s.pity >= d.pityMax;
  let tier: Tier = forced ? 'ssr' : drawTierBagged(s, m.dist, r);
  if (tier === 'slop' && rerankFn()) tier = drawTierBagged(s, m.dist, r);
  if (floorRare && TV[tier] < 2) tier = 'rare';
  if (s.eureka > 0) {
    s.eureka--;
    if (TV[tier] < 2) tier = 'rare';
  }
  const newTier = !s.seen[tier];
  s.seen[tier] = true;
  if (TV[tier] >= 3) s.pity = 0;
  if (tier === 'slop') {
    if (gentle || r() < m.catch) {
      s.caught++;
      // A free (banked) sample cost nothing, so Salvage has nothing to refund.
      const refunded = d.recycle && !free;
      if (refunded) s.compute += m.cost;
      if (d.ks.catchCost) s.compute = Math.max(0, s.compute - d.ks.catchCost);
      return { kind: 'caught', tier, newTier, refunded };
    }
    if (s.grounding > 0) {
      s.grounding--;
      s.caught++;
      return { kind: 'caught', tier, newTier, refunded: false, grounded: true };
    }
    const spot = freeSpot(s, r);
    const w = 2 + Math.floor(r() * 4),
      e = Math.round(w * (1 - d.guard) * (1 - m.guard) * 10) / 10;
    if (s.quirks.length >= MAX_BUGS) {
      const q = s.quirks[Math.floor(r() * s.quirks.length)];
      q.w += 1;
      q.e = Math.round((q.e + e) * 10) / 10;
      s.debt += e;
      s.leaked++;
      return { kind: 'leak', tier, quirk: q, newTier, merged: true };
    }
    const q = newQuirk(s, r, spot, null, w, e);
    s.quirks.push(q);
    s.debt += e;
    s.leaked++;
    if (d.fx.leaksGround) s.grounding = Math.min(GROUNDING_CAP, s.grounding + 1);
    return { kind: 'leak', tier, quirk: q, newTier };
  }
  s.agentPity++;
  const roster = agentsOfAge(s.age);
  let pool = roster.filter((a) => !s.agents[a.id] && a.tier === tier);
  if (!pool.length && tier === 'mythic') pool = roster.filter((a) => !s.agents[a.id] && a.tier === 'ssr');
  const commonsLeft = roster.filter((a) => !s.agents[a.id] && a.tier === 'common');
  const forceAgent = s.agentPity >= 22 && tier === 'common' && commonsLeft.length > 0 && s.prompts >= 5;
  if (forceAgent || (pool.length && r() < d.agentDrop)) {
    const list = forceAgent ? commonsLeft : pool,
      a = list[Math.floor(r() * list.length)];
    s.agents[a.id] = 1;
    s.agentPity = 0;
    if (s.squad.length < d.slots) s.squad.push(a.id);
    return { kind: 'agent', tier: a.tier, agentId: a.id, newTier, deployed: s.squad.includes(a.id), forced };
  }
  // Rules 14: a Mythic draw is an anachronism, unique and from no era; at most one per chapter, and an age's last
  // chapter with none found turns the next Epic-or-better hit into one (keystone pass C3).
  if (relicDraw(s, tier)) {
    const left = RELICS.filter((x) => !s.relics[x.id]);
    if (left.length) {
      const relic = left[Math.floor(r() * left.length)];
      s.relics = { ...s.relics, [relic.id]: 1 };
      s.relicCh = `${s.age}.${s.chapterReached}`;
      s.relicsAge++;
      const insight = TIER.mythic.insight * d.insightMult;
      s.insight += insight;
      if (relic.fx.agents) fillSquad(s, derive(s).slots);
      return { kind: 'relic', tier: 'mythic', id: relic.id, insight, newTier, forced };
    }
  }
  // Rules 14: the age's breakthrough lands within BREAKTHROUGH_N prompts once it is in the pool.
  const bt = breakthroughInPool(s),
    breakN = d.fx.breakFast ? BREAKTHROUGH_N / 2 : BREAKTHROUGH_N;
  if (bt && (s.breakMiss >= breakN || r() < s.breakMiss / breakN)) {
    s.breakMiss = 0;
    const btt = tierOf(s, bt),
      nt = !s.seen[btt];
    s.seen[btt] = true;
    return { ...discover(s, d, bt, btt, m), newTier: nt || newTier, forced };
  }
  const pool2 = frontierOf(s, tier as Exclude<Tier, 'slop'>);
  if (pool2.length)
    return { ...discover(s, d, pool2[Math.floor(r() * pool2.length)], tier, m), newTier, forced };
  return { ...copyOf(s, d, tier, r), newTier, forced };
}

export const MAX_PASSES = 300;
export const REGRESSION_MIN_PROMPTS = 12;

/** `manual` is a prompt the player made (not auto-prompt): under rules 16 it spends a banked prompt when
 *  one is held, for no tokens and exactly one pass, outside the stop rule. */
export function prompt(state: State, seedPrompt?: string | null, manual = false): PromptOutcome {
  if (state.review) return { state, results: [], error: 'review' };
  const s = structuredClone(state),
    r = rng(s),
    banked = manual && s.rules >= 16 && (s.banked ?? 0) > 0;
  let d = derive(s);
  if (banked) s.banked = (s.banked ?? 0) - 1;
  // The Time-worn coin pays one pass a minute when the tokens run dry (rules 14).
  else if (s.compute < d.passCost && d.fx.freePassCoin && s.clock - s.coinAt >= 60) {
    s.compute += d.passCost;
    s.coinAt = s.clock;
  }
  if (!banked && s.compute < d.passCost) return { state, results: [], error: 'compute' };
  if (seedPrompt != null && !s.seedPrompt) s.seedPrompt = seedPrompt;
  const target: Target =
    banked || !d.stopUnlocked || s.target === 'any' ? 'any' : s.seen[s.target] ? s.target : bestSeen(s);
  const budget = target === 'any' ? d.passCost : d.passCost * s.budget;
  let spent = 0,
    passes = 0,
    hit = false;
  const results: SampleResult[] = [];
  while (passes < Math.min(MAX_PASSES, derive(s).ks.passCap)) {
    d = derive(s);
    const cost = banked ? 0 : d.passCost;
    if (s.compute < cost) break;
    if (passes > 0 && spent + cost > budget + 1e-9) break;
    s.compute -= cost;
    spent += cost;
    passes++;
    let rerank = d.rerank;
    d.members.forEach((m, mi) => {
      for (let k = 0; k < d.ks.samplesPer; k++) {
        let res: SampleResult;
        if (s.prompts === 0 && passes === 1 && mi === 0 && k === 0) {
          s.samples++;
          s.pity++;
          s.seen.common = true;
          res = { ...discover(s, d, NODE.stone, 'common', m), newTier: true, scripted: true };
        } else
          res = sampleOne(
            s,
            d,
            m,
            r,
            () => (rerank > 0 ? (rerank--, true) : false),
            s.prompts < 3 || learningWindowOpen(s),
            !!d.fx.firstSampleRare && passes === 1 && mi === 0 && k === 0,
            banked,
          );
        res.member = m.id;
        res.agentId = res.agentId || m.agent.id;
        res.memberName = m.agent.short;
        res.pass = passes;
        if (res.kind !== 'agent') res.agentId = m.agent.id;
        results.push(res);
        if (
          target !== 'any' &&
          (res.kind === 'discovery' ||
            res.kind === 'refine' ||
            res.kind === 'agent' ||
            res.kind === 'relic') &&
          TV[res.tier] >= TV[target]
        )
          hit = true;
      }
      for (const t of HIT_TIERS)
        for (const x of frontierOf(s, t))
          if (x.ctx.length)
            s.attune[x.id] = Math.min(1, (s.attune[x.id] || 0) + d.attuneMult / ATTUNE[tierOf(s, x)]);
    });
    if (target === 'any' || hit) break;
  }
  // Regressions: complexity breeds bugs late game, up to 30% per prompt (Review culture −30%).
  const dz = derive(s),
    cxp = Math.min(0.3, Object.keys(s.owned).length * 0.005) * (1 - Math.min(0.8, dz.fx.regressGuard || 0));
  if (s.prompts >= REGRESSION_MIN_PROMPTS && s.quirks.length < MAX_BUGS && r() < cxp) {
    const spot = freeSpot(s, r),
      w = 2 + Math.floor(r() * 3),
      e = Math.round(w * (1 - dz.guard) * 10) / 10,
      q = newQuirk(s, r, spot, null, w, e);
    q.name = REGRESSIONS[Math.floor(r() * REGRESSIONS.length)];
    q.regression = true;
    s.quirks.push(q);
    s.debt = Math.round((s.debt + e) * 10) / 10;
    s.leaked++;
    const m0 = dz.members[0];
    results.push({
      kind: 'leak',
      tier: 'slop',
      quirk: q,
      regression: true,
      member: m0.id,
      agentId: m0.agent.id,
      memberName: 'complexity',
      pass: passes,
    });
  }
  s.prompts++;
  if (dz.ks.insightTithe) s.insight *= 1 - dz.ks.insightTithe;
  if (breakthroughInPool(s)) s.breakMiss++;
  s.chapterReached = Math.max(s.chapterReached, chapterIn(chaptersFor(s.age, s.rules), s.insight));
  return { state: s, results, passes, spent, hit, target, ...(banked ? { banked } : {}) };
}
