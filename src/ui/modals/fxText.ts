import type { Fx } from '../../engine';

const p = (x: number) => `${Math.round(x * 100 * 10) / 10}%`;
/** Human text for an effect bag, scaled by an item power multiplier or a tree rank. */
export function fxText(fx: Fx, mult = 1): string[] {
  const out: string[] = [];
  const n = (v: number | undefined) => (v ?? 0) * mult;
  if (fx.tilt) out.push(`Slop ${fx.tilt > 0 ? '−' : '+'}${p(Math.abs(n(fx.tilt)))}`);
  if (fx.luck) out.push(`Rare+ ${fx.luck > 0 ? '+' : '−'}${p(Math.abs(n(fx.luck)))}`);
  if (fx.jackpot) out.push(`SSR/Mythic +${p(n(fx.jackpot))}`);
  if (fx.mythic) out.push(`Mythic +${p(n(fx.mythic))}`);
  if (fx.insightPct) out.push(`Insight ${fx.insightPct > 0 ? '+' : '−'}${p(Math.abs(n(fx.insightPct)))}`);
  if (fx.income) out.push(`+${Math.round(n(fx.income) * 100) / 100} tokens/s`);
  if (fx.incomePct) out.push(`Tokens ${fx.incomePct > 0 ? '+' : '−'}${p(Math.abs(n(fx.incomePct)))}`);
  if (fx.slots) out.push(`+${fx.slots} context slot${fx.slots > 1 ? 's' : ''}`);
  if (fx.agents) out.push(`+${fx.agents} squad slot${fx.agents > 1 ? 's' : ''}`);
  if (fx.catch) out.push(`Verifier ${fx.catch > 0 ? '+' : '−'}${p(Math.abs(n(fx.catch)))}`);
  if (fx.guard) out.push(`Leaks −${p(n(fx.guard))} debt`);
  if (fx.pity) out.push(`Breakthrough ${Math.abs(fx.pity)} sooner`);
  if (fx.refine) out.push(`Copies +${p(n(fx.refine))} insight`);
  if (fx.autoPct) out.push(`Auto +${p(n(fx.autoPct))} faster`);
  if (fx.autoSpeed) out.push(`Auto ×${1 + n(fx.autoSpeed)} speed`);
  if (fx.discount) out.push(`Pull cost −${p(n(fx.discount))}`);
  if (fx.agentDrop) out.push(`Model drops +${p(n(fx.agentDrop))}`);
  if (fx.stokeMult) out.push(`Stoking ×${1 + n(fx.stokeMult)}`);
  if (fx.autoStoke) out.push('The fire stokes itself');
  if (fx.repairMult) out.push(`Repairs +${p(n(fx.repairMult))} faster`);
  if (fx.debtShield) out.push(`Debt effects −${p(n(fx.debtShield))}`);
  if (fx.regressGuard) out.push(`Regressions −${p(n(fx.regressGuard))}`);
  if (fx.agentSkill) out.push(`Model skills +${p(n(fx.agentSkill))}`);
  if (fx.levelBonus) out.push(`Copies +${fx.levelBonus} extra level`);
  if (fx.rerank) out.push(`Re-sample ${fx.rerank} slop per pass`);
  if (fx.recycle) out.push('Caught slop refunds its cost');
  if (fx.noSpread) out.push('Hallucinations can’t spread');
  if (fx.keepContext) out.push('Stays in context');
  if (fx.int8) out.push('Unlocks INT8');
  if (fx.int4) out.push('Unlocks INT4');
  if (fx.stop) out.push('Unlocks the stop rule');
  if (fx.auto) out.push('Unlocks auto-prompt');
  return out;
}
