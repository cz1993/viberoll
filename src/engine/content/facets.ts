// Artifact facets (v14): copies raise levels; at Lv 5 / 10 / 20 a facet slot opens and the player cuts one of
// two options into the artifact. Facets apply while the artifact is in context and are not scaled by its power.
import type { Fx } from './fx';
import type { BranchName } from './nodes';
import type { SetId } from './nodes';

export const FACET_LEVELS = [5, 10, 20] as const;
export interface FacetOption {
  name: string;
  text: string;
  fx: Fx;
}
/** Per branch: three slots, two options each. */
export const FACETS: Record<BranchName, readonly (readonly [FacetOption, FacetOption])[]> = {
  Tools: [
    [
      { name: 'Keen edge', text: 'Insight +5%.', fx: { insightPct: 0.05 } },
      { name: 'Test cut', text: 'Verifier +3%.', fx: { catch: 0.03 } },
    ],
    [
      { name: 'Fine work', text: 'Insight +10%.', fx: { insightPct: 0.1 } },
      { name: 'Steady hand', text: 'Slop −2%.', fx: { tilt: 0.02 } },
    ],
    [
      { name: 'Master’s mark', text: 'Insight +20%.', fx: { insightPct: 0.2 } },
      { name: 'Pattern', text: 'Copies +25% insight.', fx: { refine: 0.25 } },
    ],
  ],
  Fire: [
    [
      { name: 'Kindling', text: '+1 token/s.', fx: { income: 1 } },
      { name: 'Bellows', text: 'Stoking +25%.', fx: { stokeMult: 0.25 } },
    ],
    [
      { name: 'Hardwood', text: '+2 tokens/s.', fx: { income: 2 } },
      { name: 'Draft', text: 'Tokens +10%.', fx: { incomePct: 0.1 } },
    ],
    [
      { name: 'Furnace', text: '+4 tokens/s.', fx: { income: 4 } },
      { name: 'Banked coals', text: 'The fire stokes itself a little.', fx: { autoStoke: 0.25 } },
    ],
  ],
  Food: [
    [
      { name: 'Rations', text: 'Tokens +8%.', fx: { incomePct: 0.08 } },
      { name: 'Full bellies', text: 'Leaks −5% debt.', fx: { guard: 0.05 } },
    ],
    [
      { name: 'Stores', text: 'Tokens +15%.', fx: { incomePct: 0.15 } },
      { name: 'Rested crew', text: 'Repairs +25% faster.', fx: { repairMult: 0.25 } },
    ],
    [
      { name: 'Harvest', text: 'Tokens +30%.', fx: { incomePct: 0.3 } },
      { name: 'Feast days', text: '+3 tokens/s.', fx: { income: 3 } },
    ],
  ],
  Art: [
    [
      { name: 'Eye', text: 'Rare+ +8%.', fx: { luck: 0.08 } },
      { name: 'Charm', text: 'SSR/Mythic +10%.', fx: { jackpot: 0.1 } },
    ],
    [
      { name: 'Vision', text: 'Rare+ +15%.', fx: { luck: 0.15 } },
      { name: 'Renown', text: 'Model drops +25%.', fx: { agentDrop: 0.25 } },
    ],
    [
      { name: 'Masterpiece', text: 'Rare+ +30%.', fx: { luck: 0.3 } },
      { name: 'Omen', text: 'SSR/Mythic +50%.', fx: { jackpot: 0.5 } },
    ],
  ],
  Number: [
    [
      { name: 'Count', text: 'Insight +6%.', fx: { insightPct: 0.06 } },
      { name: 'Tally', text: 'Feedback loop 2 shorter.', fx: { pity: -2 } },
    ],
    [
      { name: 'Sum', text: 'Insight +12%.', fx: { insightPct: 0.12 } },
      { name: 'Ledger', text: 'Copies +30% insight.', fx: { refine: 0.3 } },
    ],
    [
      { name: 'Proof', text: 'Insight +25%.', fx: { insightPct: 0.25 } },
      { name: 'Compounding', text: 'Copies give +1 extra level.', fx: { levelBonus: 1 } },
    ],
  ],
  Language: [
    [
      { name: 'Clarity', text: 'Slop −2%.', fx: { tilt: 0.02 } },
      { name: 'Cadence', text: 'Auto 8% faster.', fx: { autoPct: 0.08 } },
    ],
    [
      { name: 'Precision', text: 'Slop −4%.', fx: { tilt: 0.04 } },
      { name: 'Recall', text: 'Recipes attune 25% faster.', fx: { attuneSpeed: 0.25 } },
    ],
    [
      { name: 'Eloquence', text: 'Slop −8%.', fx: { tilt: 0.08 } },
      { name: 'Teaching', text: 'Model skills +15%.', fx: { agentSkill: 0.15 } },
    ],
  ],
  Society: [
    [
      { name: 'Lookout', text: 'Verifier +3%.', fx: { catch: 0.03 } },
      { name: 'Hospitality', text: 'Model drops +25%.', fx: { agentDrop: 0.25 } },
    ],
    [
      { name: 'Elders', text: 'Verifier +6%.', fx: { catch: 0.06 } },
      { name: 'Shelter', text: 'Leaks −10% debt.', fx: { guard: 0.1 } },
    ],
    [
      { name: 'Law', text: 'Verifier +10%.', fx: { catch: 0.1 } },
      { name: 'Gathering', text: '+1 squad slot.', fx: { agents: 1 } },
    ],
  ],
  Matter: [
    [
      { name: 'Hardened', text: 'Leaks −8% debt.', fx: { guard: 0.08 } },
      { name: 'Ore vein', text: '+1 token/s.', fx: { income: 1 } },
    ],
    [
      { name: 'Tempered', text: 'Leaks −15% debt.', fx: { guard: 0.15 } },
      { name: 'Alloy', text: 'Debt effects −8%.', fx: { debtShield: 0.08 } },
    ],
    [
      { name: 'Forged', text: 'Leaks −30% debt.', fx: { guard: 0.3 } },
      { name: 'Standards', text: 'Regressions −20%.', fx: { regressGuard: 0.2 } },
    ],
  ],
};

/** Set affixes (v14): mastering a set lets the player choose one of two permanent bonuses. */
export interface AffixOption {
  name: string;
  text: string;
  fx: Fx;
}
export const SET_AFFIXES: Record<SetId, readonly [AffixOption, AffixOption]> = {
  pair: [
    { name: 'Sharp edge', text: 'Slop −3%, forever.', fx: { tilt: 0.03 } },
    { name: 'Twin flakes', text: 'Insight +10%, forever.', fx: { insightPct: 0.1 } },
  ],
  kit: [
    { name: 'Trapper', text: 'Verifier +5%.', fx: { catch: 0.05 } },
    { name: 'Quartermaster', text: 'Leaks −10% debt.', fx: { guard: 0.1 } },
  ],
  gather: [
    { name: 'Granary', text: '+2 tokens/s.', fx: { income: 2 } },
    { name: 'Foragers', text: 'Tokens +20%.', fx: { incomePct: 0.2 } },
  ],
  hearth: [
    { name: 'Banked coals', text: 'The fire half-stokes itself.', fx: { autoStoke: 0.5 } },
    { name: 'Bonfire', text: 'Stoking ×2 more.', fx: { stokeMult: 1 } },
  ],
  firebearers: [
    { name: 'Torch relay', text: 'Auto 15% faster.', fx: { autoPct: 0.15 } },
    { name: 'Signal fires', text: '+3 tokens/s.', fx: { income: 3 } },
  ],
  painters: [
    { name: 'Vision', text: 'Rare+ +20%.', fx: { luck: 0.2 } },
    { name: 'Omen reader', text: 'SSR/Mythic +30%.', fx: { jackpot: 0.3 } },
  ],
  rhythm: [
    { name: 'Drum circle', text: 'Auto 20% faster.', fx: { autoPct: 0.2 } },
    { name: 'Chant', text: 'Leaks −15% debt.', fx: { guard: 0.15 } },
  ],
  words: [
    { name: 'Grammar', text: 'Slop −5%.', fx: { tilt: 0.05 } },
    { name: 'Lexicon', text: '+1 context slot.', fx: { slots: 1 } },
  ],
  tales: [
    { name: 'Oral history', text: 'Feedback loop 5 shorter.', fx: { pity: -5 } },
    { name: 'Legend', text: 'Insight +15%.', fx: { insightPct: 0.15 } },
  ],
  farm: [
    { name: 'Surplus', text: 'Tokens +30%.', fx: { incomePct: 0.3 } },
    { name: 'Granaries', text: '+4 tokens/s.', fx: { income: 4 } },
  ],
  tribe: [
    { name: 'Allies', text: 'Model drops +50%.', fx: { agentDrop: 0.5 } },
    { name: 'Council', text: '+1 squad slot.', fx: { agents: 1 } },
  ],
  reckon: [
    { name: 'Ledger', text: 'Insight +30%.', fx: { insightPct: 0.3 } },
    { name: 'Abacus', text: 'Copies +50% insight.', fx: { refine: 0.5 } },
  ],
  ore: [
    { name: 'Smelter', text: 'Debt effects −15%.', fx: { debtShield: 0.15 } },
    { name: 'Mason', text: 'Hallucinations can’t spread.', fx: { noSpread: true } },
  ],
  wonders: [
    { name: 'Monument', text: 'Insight +100%.', fx: { insightPct: 1 } },
    { name: 'Legacy', text: 'Rare+ ×2.', fx: { luck: 1 } },
  ],
  scribes: [
    { name: 'Copyists', text: 'Copies +40% insight.', fx: { refine: 0.4 } },
    { name: 'Archivists', text: 'Insight +20%.', fx: { insightPct: 0.2 } },
  ],
  forge: [
    { name: 'Charcoal burners', text: '+4 tokens/s.', fx: { income: 4 } },
    { name: 'Smiths', text: 'Verifier +6%.', fx: { catch: 0.06 } },
  ],
  harvest: [
    { name: 'Granaries', text: 'Tokens +30%.', fx: { incomePct: 0.3 } },
    { name: 'Market gardens', text: '+5 tokens/s.', fx: { income: 5 } },
  ],
  navigators: [
    { name: 'Pilots', text: 'Rare+ +30%.', fx: { luck: 0.3 } },
    { name: 'Harbourmasters', text: 'Models join 50% more often.', fx: { agentDrop: 0.5 } },
  ],
  lawgivers: [
    { name: 'Judges', text: 'Debt effects −20%.', fx: { debtShield: 0.2 } },
    { name: 'Magistrates', text: 'Verifier +8%.', fx: { catch: 0.08 } },
  ],
  geometers: [
    { name: 'Theorists', text: 'Insight +40%.', fx: { insightPct: 0.4 } },
    { name: 'Surveyors', text: 'Slop −6%.', fx: { tilt: 0.06 } },
  ],
  stagecraft: [
    { name: 'Patrons', text: 'SSR/Mythic +50%.', fx: { jackpot: 0.5 } },
    { name: 'Troupes', text: 'Auto 25% faster.', fx: { autoPct: 0.25 } },
  ],
  glassworks: [
    { name: 'Lens grinders', text: 'Verifier +10%.', fx: { catch: 0.1 } },
    { name: 'Glaziers', text: 'Leaks −20% debt.', fx: { guard: 0.2 } },
  ],
  engines: [
    { name: 'Stokers', text: 'The fire stokes itself.', fx: { autoStoke: 1 } },
    { name: 'Mechanics', text: 'Repairs ×2.', fx: { repairMult: 1 } },
  ],
  merchants: [
    { name: 'Bankers', text: 'Tokens +40%.', fx: { incomePct: 0.4 } },
    { name: 'Brokers', text: '+1 context slot.', fx: { slots: 1 } },
  ],
  wonders1: [
    { name: 'Golden age', text: 'Insight +150%.', fx: { insightPct: 1.5 } },
    { name: 'Enlightenment', text: 'Slop −10% · Rare+ ×2.', fx: { tilt: 0.1, luck: 1 } },
  ],
  coders: [
    { name: 'Linters', text: 'Verifier +8%.', fx: { catch: 0.08 } },
    { name: 'Compilers', text: 'Slop −6%.', fx: { tilt: 0.06 } },
  ],
  logic: [
    { name: 'Proofs', text: 'Insight +50%.', fx: { insightPct: 0.5 } },
    { name: 'Heuristics', text: 'Copies +60% insight.', fx: { refine: 0.6 } },
  ],
  silicon: [
    { name: 'Fabs', text: '+10 tokens/s.', fx: { income: 10 } },
    { name: 'Yields', text: 'Tokens +50%.', fx: { incomePct: 0.5 } },
  ],
  power: [
    { name: 'Generators', text: 'Stoking ×2 more.', fx: { stokeMult: 1 } },
    { name: 'Batteries', text: 'The fire stokes itself.', fx: { autoStoke: 1 } },
  ],
  storage: [
    { name: 'Backups', text: 'Debt effects −20%.', fx: { debtShield: 0.2 } },
    { name: 'Caches', text: '+1 context slot.', fx: { slots: 1 } },
  ],
  pixels: [
    { name: 'Palettes', text: 'Rare+ +40%.', fx: { luck: 0.4 } },
    { name: 'Effects', text: 'SSR/Mythic +60%.', fx: { jackpot: 0.6 } },
  ],
  terminals: [
    { name: 'Shortcuts', text: 'Auto 30% faster.', fx: { autoPct: 0.3 } },
    { name: 'Macros', text: 'Recipes attune 50% faster.', fx: { attuneSpeed: 0.5 } },
  ],
  scene: [
    { name: 'Meetups', text: 'Models join 75% more often.', fx: { agentDrop: 0.75 } },
    { name: 'Mentors', text: 'Model skills +30%.', fx: { agentSkill: 0.3 } },
  ],
  canteen: [
    { name: 'Night shift', text: 'Auto 20% faster.', fx: { autoPct: 0.2 } },
    { name: 'Snacks', text: 'Tokens +30%.', fx: { incomePct: 0.3 } },
  ],
  wonders2: [
    { name: 'Moore’s law', text: 'Tokens +200%.', fx: { incomePct: 2 } },
    { name: 'The Singularity, maybe', text: 'Insight +200%.', fx: { insightPct: 2 } },
  ],
  browsers: [
    { name: 'Standards', text: 'Slop −8%.', fx: { tilt: 0.08 } },
    { name: 'Extensions', text: '+1 context slot.', fx: { slots: 1 } },
  ],
  mobile: [
    { name: 'Notifications', text: 'Auto 40% faster.', fx: { autoPct: 0.4 } },
    { name: 'Always on', text: 'The fire stokes itself.', fx: { autoStoke: 1 } },
  ],
  cloud: [
    { name: 'Autoscaling', text: 'Tokens +75%.', fx: { incomePct: 0.75 } },
    { name: 'Spot instances', text: 'Pull cost −20%.', fx: { discount: 0.2 } },
  ],
  social: [
    { name: 'Virality', text: 'SSR/Mythic +80%.', fx: { jackpot: 0.8 } },
    { name: 'Community', text: 'Models join 100% more often.', fx: { agentDrop: 1 } },
  ],
  data: [
    { name: 'Warehouse', text: 'Insight +60%.', fx: { insightPct: 0.6 } },
    { name: 'Pipelines', text: 'Copies +100% insight.', fx: { refine: 1 } },
  ],
  learning: [
    { name: 'Fine-tuning', text: 'Model skills +50%.', fx: { agentSkill: 0.5 } },
    { name: 'Alignment', text: 'Verifier +12%.', fx: { catch: 0.12 } },
  ],
  makers: [
    { name: 'Open hardware', text: '+15 tokens/s.', fx: { income: 15 } },
    { name: 'Repair cafés', text: 'Repairs ×2.', fx: { repairMult: 1 } },
  ],
  security: [
    { name: 'Zero trust', text: 'Leaks −30% debt.', fx: { guard: 0.3 } },
    { name: 'Audits', text: 'Debt effects −30%.', fx: { debtShield: 0.3 } },
  ],
  wonders3: [
    { name: 'Abundance', text: 'Tokens +300%.', fx: { incomePct: 3 } },
    { name: 'Understanding', text: 'Insight +300%.', fx: { insightPct: 3 } },
  ],
};
