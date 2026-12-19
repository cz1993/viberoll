// Random events: timed buffs/debuffs, instant effects, and two choice events.
import type { Fx } from './fx';

export type EventId =
  | 'tokenRain'
  | 'lucky'
  | 'hype'
  | 'gpuSale'
  | 'eureka'
  | 'cosmic'
  | 'answer'
  | 'rateLimit'
  | 'drift'
  | 'outage'
  | 'depHell'
  | 'friday'
  | 'deal'
  | 'shipIt'
  | 'cacheWarm'
  | 'mentor'
  | 'rainySeason'
  | 'quotaReset'
  | 'brownout'
  | 'regressWave'
  | 'festival'
  | 'audit'
  | 'benchmark';
export type ChoiceId = 'deal' | 'shipIt' | 'audit' | 'benchmark';
export type InstantKind = 'tokens' | 'eureka' | 'fix2' | 'bugs3' | 'tokens2' | 'regress2';
export interface EventDef {
  id: EventId;
  name: string;
  icon: string;
  text: string;
  /** Relative weight in the draw. */
  w: number;
  good?: boolean;
  choice?: boolean;
  dur?: number;
  fx?: Fx;
  instant?: InstantKind;
  yes?: string;
  no?: string;
  /** Rules version that introduces the event; absent = v13. */
  v?: number;
  /** Rare, run-shaping event. */
  legendary?: boolean;
  /** A follow-up that may be scheduled when this event fires (v14 chains). */
  follow?: { id: EventId; chance: number; delay: number };
}
export const EVENTS: readonly EventDef[] = [
  {
    id: 'tokenRain',
    good: true,
    w: 3,
    name: 'Token rain',
    icon: 'coins',
    text: 'A cached response hit. Free tokens.',
    instant: 'tokens',
  },
  {
    id: 'lucky',
    good: true,
    w: 2,
    name: 'Lucky streak',
    icon: 'sparkles',
    text: 'Rare+ weight ×2 for 40s.',
    dur: 40,
    fx: { luck: 1 },
  },
  {
    id: 'hype',
    good: true,
    w: 2,
    name: 'Benchmark hype',
    icon: 'trending-up',
    text: 'Insight ×2 for 40s.',
    dur: 40,
    fx: { insightPct: 1 },
  },
  {
    id: 'gpuSale',
    good: true,
    w: 2,
    name: 'GPU fire sale',
    icon: 'gpu',
    text: 'Pulls cost half for 30s.',
    dur: 30,
    fx: { evCost: -0.5 },
  },
  {
    id: 'eureka',
    good: true,
    w: 2,
    name: 'Eureka',
    icon: 'lightbulb',
    text: 'Your next 3 samples are Rare or better.',
    instant: 'eureka',
  },
  {
    id: 'cosmic',
    good: true,
    w: 1,
    name: 'Cosmic ray',
    icon: 'zap',
    text: 'A bit flipped in your favour. SSR and Mythic ×5 for 20s.',
    dur: 20,
    fx: { jackpot: 4 },
  },
  {
    id: 'answer',
    good: true,
    w: 2,
    name: 'Accepted answer',
    icon: 'check',
    text: 'Someone already solved it. Your 2 oldest hallucinations are fixed.',
    instant: 'fix2',
  },
  {
    id: 'rateLimit',
    good: false,
    w: 3,
    name: 'Rate limited',
    icon: 'hourglass',
    text: 'Pulls cost ×2 for 25s.',
    dur: 25,
    fx: { evCost: 1 },
  },
  {
    id: 'drift',
    good: false,
    w: 2,
    name: 'Model drift',
    icon: 'wind',
    text: 'Slop ×1.25 for 30s.',
    dur: 30,
    fx: { tilt: -0.25 },
  },
  {
    id: 'outage',
    good: false,
    w: 2,
    name: 'Power flicker',
    icon: 'zap-off',
    text: 'Token income −80% for 30s.',
    dur: 30,
    fx: { incomePct: -0.8 },
  },
  {
    id: 'depHell',
    good: false,
    w: 2,
    name: 'Dependency hell',
    icon: 'package',
    text: 'An update broke three things.',
    instant: 'bugs3',
  },
  {
    id: 'friday',
    good: false,
    w: 1,
    name: 'Friday deploy',
    icon: 'bug',
    text: 'Verifier −20% for 30s.',
    dur: 30,
    fx: { catch: -0.2 },
  },
  {
    id: 'deal',
    choice: true,
    w: 2,
    name: 'The Deal returns',
    icon: 'diamond-gem',
    text: 'The voice is back. “Bet half your tokens? Your odds are your verifier.”',
    yes: 'BET HALF',
    no: 'WALK AWAY',
  },
  {
    id: 'shipIt',
    choice: true,
    w: 2,
    name: 'Ship it tonight?',
    icon: 'flag',
    text: 'Skip review and ship now: a burst of tokens, but 4 new hallucinations.',
    yes: 'SHIP IT',
    no: 'NOT TONIGHT',
  },
  // ---- v14: chains, more weather, and two legendary events ----
  {
    id: 'cacheWarm',
    v: 14,
    good: true,
    w: 2,
    name: 'Cache warm',
    icon: 'archive',
    text: 'The prefix is hot. Pulls cost 30% less for 30s.',
    dur: 30,
    fx: { discount: 0.3 },
  },
  {
    id: 'mentor',
    v: 14,
    good: true,
    w: 1,
    name: 'Mentor visits',
    icon: 'teach',
    text: 'A bigger model looks over your shoulder. Verifier +20% for 20s.',
    dur: 20,
    fx: { catch: 0.2 },
  },
  {
    id: 'rainySeason',
    v: 14,
    good: true,
    w: 0,
    name: 'Rainy season',
    icon: 'coins',
    text: 'It keeps raining. Twice the tokens.',
    instant: 'tokens2',
  },
  {
    id: 'quotaReset',
    v: 14,
    good: true,
    w: 0,
    name: 'Quota reset',
    icon: 'coins',
    text: 'The limit lifted early. Tokens on the house.',
    instant: 'tokens',
  },
  {
    id: 'brownout',
    v: 14,
    good: false,
    w: 2,
    name: 'Brownout',
    icon: 'zap-off',
    text: 'The grid sags. Auto-prompt crawls for 30s.',
    dur: 30,
    fx: { autoPct: -0.5 },
  },
  {
    id: 'regressWave',
    v: 14,
    good: false,
    w: 1,
    name: 'Regression wave',
    icon: 'bug',
    text: 'Nothing changed, and two old things broke anyway.',
    instant: 'regress2',
  },
  {
    id: 'festival',
    v: 14,
    good: true,
    legendary: true,
    w: 0.5,
    name: 'Festival',
    icon: 'trophy',
    text: 'Everyone shows what they found. Every set counts owned pieces for 60s.',
    dur: 60,
    fx: { setsOwned: true },
  },
  {
    id: 'audit',
    v: 14,
    choice: true,
    w: 1,
    name: 'The audit returns',
    icon: 'eye',
    text: '“Just a quick check.” Pay 20% of your tokens for a clean bill, or let it look: a coin flip for 3 hallucinations.',
    yes: 'PAY UP',
    no: 'LET IT LOOK',
  },
  {
    id: 'benchmark',
    v: 14,
    choice: true,
    legendary: true,
    w: 0.5,
    name: 'The Benchmark',
    icon: 'trending-up',
    text: 'Enter your lead model. It costs 30% of your tokens; if it places, its skill grows for good.',
    yes: 'ENTER',
    no: 'SIT OUT',
  },
];
/** Chains: when the first event fires under v14 rules, the follow-up may be scheduled. */
const CHAINS: Partial<Record<EventId, { id: EventId; chance: number; delay: number }>> = {
  tokenRain: { id: 'rainySeason', chance: 0.3, delay: 30 },
  rateLimit: { id: 'quotaReset', chance: 0.5, delay: 40 },
  drift: { id: 'mentor', chance: 0.4, delay: 35 },
};
for (const e of EVENTS as EventDef[]) if (CHAINS[e.id]) e.follow = CHAINS[e.id];
export const AGENT_BOOST_STEP = 0.25;
export const AGENT_BOOST_CAP = 1;
export const AUDIT_SHARE = 0.2;
export const AUDIT_BUGS = 3;
export const BENCHMARK_SHARE = 0.3;
export const EVENT: Readonly<Record<EventId, EventDef>> = Object.fromEntries(
  EVENTS.map((e) => [e.id, e]),
) as Record<EventId, EventDef>;
/** Events start after this many prompts; then every 45–90 s. */
export const EVENT_MIN_PROMPTS = 10;
export const EVENT_GAP_MIN = 45;
export const EVENT_GAP_SPAN = 45;
export const CHOICE_WINDOW = 30;
