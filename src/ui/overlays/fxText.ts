import type { Fx } from '../../engine';

const pct = (v: number) => `${Math.round(Math.abs(v) * 100 * 10) / 10}%`;
const signed = (v: number, s: string) => `${v >= 0 ? '+' : '−'}${s}`;

/** Short player-facing phrases for an effect bag, e.g. "Slop −5%", "+1 token/s". */
export function fxText(fx: Fx): string[] {
  const out: string[] = [];
  const n = (k: keyof Fx): number => (typeof fx[k] === 'number' ? (fx[k] as number) : 0);
  if (n('tilt')) out.push(`Slop ${n('tilt') > 0 ? '−' : '+'}${pct(n('tilt'))}`);
  if (n('luck')) out.push(`Rare+ ${signed(n('luck'), pct(n('luck')))}`);
  if (n('jackpot')) out.push(`SSR & Mythic ${signed(n('jackpot'), pct(n('jackpot')))}`);
  if (n('mythic')) out.push(`Mythic ${signed(n('mythic'), pct(n('mythic')))}`);
  if (n('insightPct')) out.push(`Insight ${signed(n('insightPct'), pct(n('insightPct')))}`);
  if (n('income'))
    out.push(
      `${signed(n('income'), `${Math.abs(n('income'))} token${Math.abs(n('income')) === 1 ? '' : 's'}/s`)}`,
    );
  if (n('incomePct')) out.push(`Token income ${signed(n('incomePct'), pct(n('incomePct')))}`);
  if (n('slots'))
    out.push(
      `${signed(n('slots'), `${Math.abs(n('slots'))} context slot${Math.abs(n('slots')) === 1 ? '' : 's'}`)}`,
    );
  if (n('agents'))
    out.push(
      `${signed(n('agents'), `${Math.abs(n('agents'))} squad slot${Math.abs(n('agents')) === 1 ? '' : 's'}`)}`,
    );
  if (n('catch')) out.push(`Verifier ${signed(n('catch'), pct(n('catch')))}`);
  if (n('guard')) out.push(`Leaks carry ${n('guard') > 0 ? '−' : '+'}${pct(n('guard'))} debt`);
  if (n('pity'))
    out.push(`Feedback loop ${n('pity') < 0 ? `${Math.abs(n('pity'))} sooner` : `${n('pity')} later`}`);
  if (n('refine')) out.push(`Copies ${signed(n('refine'), pct(n('refine')))} insight`);
  if (n('autoPct')) out.push(`Auto ${signed(n('autoPct'), pct(n('autoPct')))} faster`);
  if (n('autoSpeed')) out.push(`Auto ${signed(n('autoSpeed'), pct(n('autoSpeed')))} faster`);
  if (n('discount')) out.push(`Pull cost −${pct(n('discount'))}`);
  if (n('stokeMult')) out.push(`Stoking ×${1 + n('stokeMult')}`);
  if (n('autoStoke')) out.push('The fire stokes itself');
  if (n('repairMult')) out.push(`Repairs ${signed(n('repairMult'), pct(n('repairMult')))} faster`);
  if (n('debtShield')) out.push(`Debt effects −${pct(n('debtShield'))}`);
  if (n('regressGuard')) out.push(`Regressions −${pct(n('regressGuard'))}`);
  if (n('agentDrop')) out.push(`Model drops ${signed(n('agentDrop'), pct(n('agentDrop')))}`);
  if (n('agentSkill')) out.push(`Model skills ${signed(n('agentSkill'), pct(n('agentSkill')))}`);
  if (n('levelBonus')) out.push(`Copies give +${n('levelBonus')} extra level`);
  if (n('rerank')) out.push(`Re-sample ${n('rerank')} slop per pass`);
  if (fx.recycle) out.push('Caught slop refunds its cost');
  if (fx.noSpread) out.push('Hallucinations can’t spread');
  if (fx.keepContext) out.push('Memory outside the head');
  if (fx.int8) out.push('Unlocks INT8');
  if (fx.int4) out.push('Unlocks INT4');
  if (fx.stop) out.push('Unlocks the stop rule');
  if (fx.auto) out.push('Unlocks auto-prompt');
  return out;
}
