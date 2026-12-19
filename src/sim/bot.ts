// A simple scripted player. It stokes when short of tokens, prompts on a cadence (auto once unlocked),
// climbs the harness tree along a fixed priority list, keeps recipe items in context, fields its best
// affordable models, and pays debt down with the slider, spot fixes and reviews.
import {
  AGENT,
  LEGEND,
  NODE,
  NODES,
  TREE,
  TV,
  assignSquad,
  benchAgent,
  benchOf,
  buyNode,
  canCrossAge,
  chooseAffix,
  crossAge,
  cutFacet,
  facetSlots,
  derive,
  fineTune,
  fineTuneCost,
  fixCost,
  gradeOf,
  nodeCost,
  nodeStatus,
  prompt,
  refactor,
  resolveChoice,
  reviewCost,
  setAuto,
  setBudget,
  setMaint,
  setTarget,
  startReview,
  stoke,
  toggleContext,
  type PromptOutcome,
  type State,
  type Target,
  type Tier,
} from '../engine';

export interface BotOptions {
  /** Clicks per second while the bot wants tokens (0 = never stokes). */
  stokeRate: number;
  /** Measurement only: leave the Harness unpurchased. */
  buyHarness?: boolean;
  /** Stop clicking once auto-prompt is unlocked (an idle player). */
  idleAfterAuto: boolean;
  /** Seconds between manual prompts (reveal choreography + thinking). */
  promptCadence: number;
  /** Stop-rule target once the Retry loop is learned. */
  target: Target;
  budget: number;
  /** Maintain share while bugs exist. */
  maint: number;
  takeDeal: boolean;
  shipIt: boolean;
  /** Harness purchase order; the default is the Clean Fan-out build. */
  priority?: readonly string[];
}
export const DEFAULT_BOT: BotOptions = {
  stokeRate: 2,
  idleAfterAuto: true,
  promptCadence: 4,
  target: 'rare',
  budget: 3,
  maint: 0.4,
  takeDeal: false,
  shipIt: false,
};

/** Tree priority: a focused "Clean Fan-out" build. Under the rules-14 point budget (about 74 points over a run) a
 *  spread build reaches no keystone, so the bot goes deep in Swarm and Verifier to both keystones and their Batch
 *  Inference partner, then fills the odds and price branches. */
/** The Prior Check build: Context then Verifier, Swarm later (keystone pass A measures it). */
export const PRIOR_CHECK = [
  'v1',
  'c1',
  'c2',
  'v2',
  'c1',
  'c1',
  'c1',
  'c1',
  'c3a',
  'c3b',
  'c4a',
  'c4b',
  'c5',
  'cK',
  'v3',
  'v5',
  'v4',
  'v6',
  'v7',
  'vK',
  'bVC',
  's1',
  's2',
  's3',
  's5',
  's4',
  's6',
  's7',
  'sK',
  'i1',
  'i2',
  'i3',
  'i4',
  'i6',
  'i7',
  'iK',
] as const;
/** At Clean the bot fixes a bug only with this many passes left in the purse afterwards. */
const FIX_RESERVE_PASSES = 20;
const TREE_PRIORITY = [
  'v1',
  's1',
  's2',
  'v2',
  's3',
  's1',
  's1',
  's1',
  's1',
  's5',
  'v3',
  'v5',
  'v1',
  'v1',
  'v1',
  'v1',
  'v4',
  's4',
  's6',
  's7',
  'sK',
  'v6',
  'v7',
  'vK',
  'bSV',
  'c1',
  'c2',
  'i1',
  'i2',
  'i3',
  'i4',
  'i6',
  'i7',
  'iK',
  'c3a',
  'c3b',
  'c4b',
  'c4a',
  'c5',
  'cM',
  'cK',
  'bCI',
  'bIS',
  'bVC',
];

/** With this many bugs the world is near its cap of 16 and fixing one just makes room for a spread. */
export const REVIEW_AT_BUGS = 12;

export interface BotStep {
  stokes: number;
  prompted: boolean;
  bought?: string;
  tuned?: string;
  reviewed?: boolean;
  fixed: number;
  crossed?: number;
  /** Rules 16: a banked prompt was played; its best result tier ('slop' when nothing landed). */
  banked?: Tier;
}
/** Best tier a prompt landed: an artifact, a copy, a model or an anachronism; caught and leaked slop do not count. */
export function bestTier(r: PromptOutcome): Tier {
  let best: Tier = 'slop';
  for (const x of r.results)
    if (x.kind !== 'caught' && x.kind !== 'leak' && TV[x.tier] > TV[best]) best = x.tier;
  return best;
}

export class Bot {
  private lastPrompt = -1e9;
  private lastTune = -1e9;
  private lastBuy = -1e9;
  private lastDebt = -1e9;
  private autoAcc = 0;
  private stokeAcc = 0;
  constructor(readonly opt: BotOptions = DEFAULT_BOT) {}

  /** Advances the player's intentions by `dt` seconds and returns the new state. */
  step(s: State, dt: number): { state: State; step: BotStep } {
    const out: BotStep = { stokes: 0, prompted: false, fixed: 0 };
    if (s.review) return { state: s, step: out };
    // Rules 16: back from away, spend the banked prompts first, at the manual cadence, before anything else.
    if (s.banked) {
      if (s.clock - this.lastPrompt >= this.opt.promptCadence) {
        const r = prompt(s, 'make fire', true);
        if (!r.error) {
          s = r.state;
          out.prompted = true;
          out.banked = bestTier(r);
          this.lastPrompt = s.clock;
        }
      }
      return { state: s, step: out };
    }
    if (canCrossAge(s)) {
      const r = crossAge(s);
      if (r.crossing) {
        s = r.state;
        out.crossed = r.crossing.to;
      }
    }
    let d = derive(s);
    if (s.pendingChoice) {
      s = resolveChoice(s, s.pendingChoice.id === 'deal' ? this.opt.takeDeal : this.opt.shipIt).state;
      d = derive(s);
    }

    // Stoke while tokens are short of two passes, the next tree purchase, or the next repair, unless idling.
    const nextFix =
      d.debtStage >= 1 && s.quirks.length
        ? (this.savingForReview(s, d) ? reviewCost(s) : fixCost(s.quirks[0], s.clock, s.rules)) + d.passCost
        : 0;
    const wantTokens = s.compute < Math.max(d.passCost * 2, this.nextBuyCost(s) ?? 0, nextFix);
    const mayStoke = this.opt.stokeRate > 0 && !(this.opt.idleAfterAuto && d.autoUnlocked);
    if (mayStoke && wantTokens) {
      this.stokeAcc += dt * this.opt.stokeRate;
      while (this.stokeAcc >= 1) {
        this.stokeAcc -= 1;
        s = stoke(s);
        out.stokes++;
      }
    } else this.stokeAcc = 0;

    // Debt first, every 2 s (bugs get dearer with age).
    if (s.clock - this.lastDebt >= 2) {
      this.lastDebt = s.clock;
      s = this.tuneDebt(s, out);
      if (s.review) return { state: s, step: out };
    }

    // Prompt: auto at the engine's interval once unlocked, otherwise on the manual cadence.
    // From Fragile on, stop prompting while bugs remain and save for fixes instead.
    d = derive(s);
    const repairing = d.debtStage >= 2 && s.quirks.length > 0;
    if (d.autoUnlocked && !s.auto && !repairing) s = setAuto(s, true);
    if (s.auto && repairing) s = setAuto(s, false);
    if (d.stopUnlocked && s.target !== this.opt.target && s.seen[this.opt.target as Exclude<Target, 'any'>])
      s = setTarget(s, this.opt.target);
    if (d.stopUnlocked && s.budget !== this.opt.budget) s = setBudget(s, this.opt.budget);
    if (s.auto) {
      this.autoAcc += dt;
      if (this.autoAcc >= d.autoInterval && s.compute >= d.passCost) {
        this.autoAcc = 0;
        const r = prompt(s, 'make fire');
        if (!r.error) {
          s = r.state;
          out.prompted = true;
        }
      }
    } else if (!repairing && s.clock - this.lastPrompt >= this.opt.promptCadence && s.compute >= d.passCost) {
      const r = prompt(s, 'make fire', true);
      if (!r.error) {
        s = r.state;
        out.prompted = true;
        this.lastPrompt = s.clock;
      }
    }

    // Harness: one purchase per second at most, keeping a two-pass reserve.
    if (s.clock - this.lastBuy >= 1) {
      const id = this.nextBuy(s);
      if (id) {
        const r = buyNode(s, id);
        if (!r.error) {
          s = r.state;
          out.bought = id;
          this.lastBuy = s.clock;
        }
      }
    }

    // Context and squad every 10 s; then the token sink: fine-tune the lead model when the tree has nothing to buy.
    if (s.clock - this.lastTune >= 10) {
      this.lastTune = s.clock;
      s = this.tuneContext(s);
      s = this.tuneSquad(s);
      s = this.tuneBuild(s);
      if (s.rules >= 14 && this.nextBuyCost(s) == null) {
        const lead = s.squad.find((id) => s.agents[id]);
        if (lead && s.compute >= fineTuneCost(s, lead) + derive(s).passCost * 10) {
          const r = fineTune(s, lead);
          if (!r.error) {
            s = r.state;
            out.tuned = lead;
          }
        }
      }
    }
    return { state: s, step: out };
  }

  private nextBuy(s: State): string | null {
    if (this.opt.buyHarness === false) return null;
    const d = derive(s),
      reserve = d.passCost * 2;
    // Past Messy, tokens go to fixes first.
    if (d.debtStage >= 2) return null;
    for (const id of this.opt.priority ?? TREE_PRIORITY) {
      const st = nodeStatus(s, id);
      if (st.st === 'max') continue;
      if (st.st !== 'open') continue;
      const cost = nodeCost(s, id);
      return s.compute >= cost + reserve ? id : null;
    }
    // Priority list exhausted: cheapest open node.
    const open = TREE.filter((n) => nodeStatus(s, n.id).st === 'open')
      .map((n) => ({ id: n.id, cost: nodeCost(s, n.id) }))
      .sort((a, b) => a.cost - b.cost)[0];
    return open && s.compute >= open.cost + reserve ? open.id : null;
  }
  private nextBuyCost(s: State): number | null {
    if (this.opt.buyHarness === false) return null;
    for (const id of this.opt.priority ?? TREE_PRIORITY) {
      const st = nodeStatus(s, id);
      if (st.st === 'open') return nodeCost(s, id);
      if (st.st !== 'max') continue;
    }
    return null;
  }

  /** Cut the first facet option on every opened slot and take the first affix of every mastered set. */
  private tuneBuild(s: State): State {
    for (const id of Object.keys(s.owned))
      for (const f of facetSlots(s, id)) if (f.open && f.choice == null) s = cutFacet(s, id, f.slot, 0).state;
    for (const st of derive(s).sets)
      if (st.mastered && s.affixes[st.id] == null) s = chooseAffix(s, st.id, 0).state;
    return s;
  }

  /** Keep recipe ingredients, then Legendary-grade items (one per branch power), then set pieces, then the
   *  strongest items by grade. */
  private tuneContext(s: State): State {
    const d = derive(s),
      owned = Object.keys(s.owned);
    if (!d.hud.context) return s;
    const score: Record<string, number> = {};
    const powerSeen = new Set<string>();
    for (const id of owned) {
      const grade = gradeOf(s, id);
      score[id] = TV[grade] * 10 + (s.owned[id] || 1);
      if (s.rules >= 14 && TV[grade] >= TV.legendary) {
        const power = LEGEND[NODE[id].branch].name;
        // The first item of a branch brings its power; a second of the same branch brings only numbers.
        score[id] += powerSeen.has(power) ? 10 : 45;
        powerSeen.add(power);
      }
    }
    for (const x of NODES) {
      if (s.owned[x.id] || !x.ctx.length || x.ch > s.chapterReached + 1 || !x.req.every((r) => s.owned[r]))
        continue;
      if (!x.ctx.every((c) => s.owned[c])) continue;
      for (const c of x.ctx) score[c] = (score[c] || 0) + 60 + TV[x.tier] * 20;
    }
    const bySet: Record<string, string[]> = {};
    for (const id of owned) (bySet[NODE[id].set] ??= []).push(id);
    for (const ids of Object.values(bySet))
      if (ids.length >= 2) for (const id of ids) score[id] += 4 * ids.length;
    const want = owned
      .filter((id) => NODE[id].age === s.age)
      .sort((a, b) => score[b] - score[a])
      .slice(0, d.ctxSlots);
    for (const id of s.context) if (!want.includes(id)) s = toggleContext(s, id).state;
    for (const id of want) if (!s.context.includes(id)) s = toggleContext(s, id).state;
    return s;
  }

  /** Field the highest-benchmark models whose combined pass cost the fire can sustain. */
  private tuneSquad(s: State): State {
    const d = derive(s);
    const ranked = Object.keys(s.agents).sort((a, b) => benchOf(s, b) - benchOf(s, a));
    const budgetPerPass = Math.max(10, d.income * 8, s.compute / 20);
    const chosen: string[] = [];
    let cost = 0;
    for (const id of ranked) {
      if (chosen.length >= d.slots) break;
      const k = AGENT[id].skill.costMult ?? 1,
        c = d.perSample * k;
      if (chosen.length && cost + c > budgetPerPass) continue;
      chosen.push(id);
      cost += c;
    }
    if (!chosen.length) chosen.push(ranked[0]);
    const current = s.squad.filter((id) => s.agents[id]);
    if (current.join() === chosen.join()) return s;
    for (const id of current)
      if (!chosen.includes(id) && s.squad.filter((x) => s.agents[x]).length > 1) s = benchAgent(s, id).state;
    chosen.forEach((id, i) => {
      if (s.squad[i] !== id) s = assignSquad(s, id, Math.min(i, s.squad.length)).state;
    });
    return s;
  }

  /** Near the 16-bug cap at Fragile or worse, spot fixes are refilled by spreading at once: save for a review instead. */
  private savingForReview(s: State, d = derive(s)): boolean {
    return d.debtStage >= 2 && s.quirks.length >= REVIEW_AT_BUGS;
  }

  /** From Messy on: slider up and fix the oldest bugs while tokens last; from Fragile on, a review when affordable.
   *  At Clean, bugs are still fixed once the purse holds the fix plus FIX_RESERVE_PASSES passes: a player with sixteen
   *  hallucinations eating 35% of insight and two million idle tokens fixes them (P2 measurement, 2026-10-22). */
  private tuneDebt(s: State, out: BotStep): State {
    let d = derive(s);
    if (!d.hud.debt) return s;
    const wantMaint = s.quirks.length && d.debtStage >= 1 ? this.opt.maint : 0;
    if (s.maint !== wantMaint) s = setMaint(s, wantMaint);
    if (d.debtStage >= 2 && s.quirks.length >= 3 && s.compute >= reviewCost(s)) {
      const r = startReview(s);
      if (!r.error) {
        out.reviewed = true;
        return r.state;
      }
    }
    if (this.savingForReview(s, d)) return s;
    while (s.quirks.length) {
      const oldest = s.quirks[0],
        cost = fixCost(oldest, s.clock, s.rules);
      if (
        d.debtStage >= 1 ? cost + d.passCost > s.compute : cost + d.passCost * FIX_RESERVE_PASSES > s.compute
      )
        break;
      s = refactor(s, oldest.id).state;
      out.fixed++;
      d = derive(s);
    }
    return s;
  }
}
