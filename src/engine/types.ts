// Canonical, JSON-serialisable game state and the shapes derived from it.
import type {
  Agent,
  AgentId,
  BranchId,
  BugFamily,
  ChoiceId,
  EventId,
  Fx,
  HitTier,
  MetaId,
  Node,
  NodeId,
  QuantId,
  SetId,
  SetRule,
  Tier,
  TreeNodeId,
} from './content';

export interface Quirk {
  id: string;
  name: string;
  fam: BugFamily;
  /** Weight: drives the fix cost. */
  w: number;
  /** Debt the bug added when it leaked (removed when fixed). */
  e: number;
  at: readonly [number, number];
  born: number;
  parent?: string;
  regression?: boolean;
}
export interface ActiveEvent {
  id: EventId;
  until: number;
}
export interface PendingChoice {
  id: ChoiceId;
  until: number;
}
export interface Review {
  t0: number;
  dur: number;
  n: number;
  cost: number;
}
export type DupeModel = 'hybrid' | 'levels' | 'grade';
export type Target = HitTier | 'any';
export type Preset = 'fresh' | 'sandbox' | 'brass';

export interface State {
  seed: number;
  /** Tokens (player-facing name). */
  compute: number;
  clock: number;
  stokes: number;
  insight: number;
  debt: number;
  /** Artifact id → level. */
  owned: Record<NodeId, number>;
  /** Artifact id → upgraded grade (absent = base tier). */
  grade: Partial<Record<NodeId, Tier>>;
  context: NodeId[];
  quirks: Quirk[];
  quant: QuantId;
  auto: boolean;
  pity: number;
  /** Points learned per tree branch. */
  harness: Record<BranchId, number>;
  chapterReached: number;
  prompts: number;
  samples: number;
  caught: number;
  leaked: number;
  quirkSerial: number;
  agents: Record<AgentId, 1>;
  squad: AgentId[];
  target: Target;
  budget: number;
  /** Build ↔ Maintain share, 0–0.8. */
  maint: number;
  repairPool: number;
  seen: Partial<Record<Tier, boolean>>;
  agentPity: number;
  seedPrompt: string;
  setRule: SetRule;
  dupeModel: DupeModel;
  review: Review | null;
  tree: Record<TreeNodeId, number>;
  /** Tokens spent on the tree since the last rewire (refunded in part by rewire). */
  treeSpent: number;
  /** Artifact id → chosen facet option per slot (0 or 1), by slot order. */
  facets: Record<NodeId, number[]>;
  /** Set id → chosen affix option (0 or 1) once mastered. */
  affixes: Partial<Record<SetId, number>>;
  /** Rules version the state plays under (13 = design v13 behaviour; 14 adds chains, legendary events, boosts; 15 adds the learning window; 16 adds banked prompts). */
  rules: number;
  /** The noise bag: per-tier draw weights that thin when drawn and recover otherwise (rules 14). */
  bag: Record<Tier, number>;
  /** Fractional balls carried to the next refill, so a tier under half a ball still gets its share (keystone pass C1). */
  bagCarry: Record<Tier, number>;
  /** Prompts since the age's breakthrough entered the pool without landing (rules 14). */
  breakMiss: number;
  /** Grounding charges from high-level duplicates; each swallows one leak (rules 14). */
  grounding: number;
  /** Anachronisms owned (rules 14): always active, from no era. */
  relics: Record<string, 1>;
  /** Keystone pass C3: the age.chapter key of the last anachronism (one per chapter) and how many this age (pity). */
  relicCh: string | null;
  relicsAge: number;
  /** Clock of the Time-worn coin's last free pass. */
  coinAt: number;
  /** Stoking heat (rules 14): fast clicks pay less; decays over time. */
  heat: number;
  /** Permanent skill boosts won at The Benchmark, by model id (fraction, capped). */
  agentBoost: Record<AgentId, number>;
  /** Fine-tuning levels bought with tokens, by model id (rules 14); lost with the model at a crossing. */
  tune: Record<AgentId, number>;
  /** A chained follow-up event waiting to fire. */
  nextForced: { id: EventId; at: number } | null;
  /** Age of Era 0 being played (0 stone, 1 brass & paper). */
  age: number;
  /** What earlier ages left behind: their insight, and the models that retired. */
  legacy: { insight: number; models: AgentId[] };
  /** Recipe id → attunement charge 0–1. */
  attune: Record<NodeId, number>;
  events: ActiveEvent[];
  nextEventAt: number;
  pendingChoice: PendingChoice | null;
  eureka: number;
  /** Rules 16: prompts banked while away, each a free single-pass manual prompt. Absent reads as 0. */
  banked?: number;
}

export type Dist = Record<Tier, number>;
export interface Member {
  id: string;
  agent: Agent;
  dist: Dist;
  cost: number;
  catch: number;
  guard: number;
  pity: number;
  branch?: string;
  branchMult: number;
}
export interface SetView {
  id: SetId;
  count: number;
  owned: number;
  size: number;
  stage: number;
  mastered: boolean;
  rule: SetRule;
  age: number;
}
export interface MetaView {
  id: MetaId;
  done: number;
  total: number;
  full: boolean;
  found: boolean;
}
export interface MilestoneView {
  i: number;
  pct: number;
  fx: Fx;
  text: string;
  got: boolean;
  need: number;
}
export interface BugSetView {
  id: BugFamily;
  count: number;
  stage: number;
}
export interface Hint {
  node: Node;
  have: number;
  need: number;
  missing: NodeId[];
}
export interface Attuning {
  node: Node;
  charge: number;
}
export interface HudFlags {
  squad: boolean;
  codex: boolean;
  log: boolean;
  context: boolean;
  harness: boolean;
  numbers: boolean;
  sampler: boolean;
  debt: boolean;
  maint: boolean;
  stop: boolean;
  auto: boolean;
  quant: boolean;
}
export interface Keystones {
  /** Samples each model takes per pass (Swarm of ten: 3). */
  samplesPer: number;
  /** Passes a prompt may take (Self-hosted cluster: 1 unless Batch Inference). */
  passCap: number;
  /** Tokens lost per caught slop (Formal proof: one second of income unless Prior Check). */
  catchCost: number;
  /** Share of insight lost per prompt (Fine-tuned prior: 1% unless Prior Check). */
  insightTithe: number;
  /** Leak multiplier on slop that the verifier misses (Swarm of ten: 2 unless Batch Inference). */
  leakMult: number;
  duos: { batch: boolean; prior: boolean };
}
export interface Derived {
  fx: Fx;
  attuning: Attuning[];
  unlocked: Record<QuantId, boolean>;
  quant: QuantId;
  tilt: number;
  luck: number;
  jackpot: number;
  debtSlop: number;
  costMult: number;
  dist: Dist;
  members: Member[];
  frontier: Record<HitTier, Node[]>;
  hints: Hint[];
  slots: number;
  ctxSlots: number;
  ctxBase: number;
  ctxSource: Agent;
  perSample: number;
  passCost: number;
  sets: SetView[];
  metas: MetaView[];
  milestones: MilestoneView[];
  codexN: number;
  codexPct: number;
  bugSets: BugSetView[];
  catchRate: number;
  guard: number;
  income: number;
  incomeRaw: number;
  stokeValue: number;
  autoStoke: number;
  recycle: boolean;
  repairMult: number;
  noSpread: boolean;
  agentDrop: number;
  levelBonus: number;
  debtCatch: number;
  confusion: number;
  debtStage: number;
  insightMult: number;
  refineMult: number;
  rerank: number;
  attuneMult: number;
  reviewDiscount: number;
  reviewSpeed: number;
  pityMax: number;
  autoInterval: number;
  stopUnlocked: boolean;
  autoUnlocked: boolean;
  /** Rules-14 keystone edges in force (see content/mechanics). */
  ks: Keystones;
  reviewing: boolean;
  hud: HudFlags;
}

interface ResultBase {
  tier: Tier;
  newTier?: boolean;
  forced?: boolean;
  member?: string;
  agentId?: AgentId;
  memberName?: string;
  pass?: number;
}
export interface DiscoveryResult extends ResultBase {
  kind: 'discovery';
  id: NodeId;
  insight: number;
  slotted: boolean;
  attuned?: boolean;
  scripted?: boolean;
}
export interface RefineResult extends ResultBase {
  kind: 'refine';
  id: NodeId | null;
  insight: number;
  fromLv?: number;
  toLv?: number;
  fromGrade?: Tier;
  toGrade?: Tier;
  upgraded?: boolean;
  /** Rules 14: the copy became a grounding charge instead of a level. */
  grounded?: boolean;
}
export interface CaughtResult extends ResultBase {
  kind: 'caught';
  tier: 'slop';
  refunded: boolean;
  /** Rules 14: a grounding charge swallowed this leak. */
  grounded?: boolean;
}
export interface LeakResult extends ResultBase {
  kind: 'leak';
  tier: 'slop';
  quirk: Quirk;
  merged?: boolean;
  regression?: boolean;
}
export interface RelicResult extends ResultBase {
  kind: 'relic';
  tier: 'mythic';
  id: string;
  insight: number;
}
export interface AgentResult extends ResultBase {
  kind: 'agent';
  agentId: AgentId;
  deployed: boolean;
}
export type SampleResult =
  DiscoveryResult | RefineResult | CaughtResult | LeakResult | AgentResult | RelicResult;

export interface PromptOutcome {
  state: State;
  results: SampleResult[];
  error?: 'review' | 'compute';
  passes?: number;
  spent?: number;
  hit?: boolean;
  target?: Target;
  /** Rules 16: the prompt spent a banked prompt (no tokens, one pass). */
  banked?: true;
}
export interface EventOutcome {
  id: EventId;
  amount?: number;
  fixed?: (readonly [number, number])[];
  bugs?: Quirk[];
}
export interface TickOutcome {
  state: State;
  repaired?: Quirk | null;
  spawned?: Quirk[];
  event?: EventOutcome | null;
  reviewDone?: { n: number; at: (readonly [number, number])[] };
}
export interface ChoiceOutcome {
  id: ChoiceId;
  yes: boolean;
  bet?: number;
  win?: boolean;
  odds?: number;
  gain?: number;
  bugs?: Quirk[];
  paid?: number;
  boosted?: AgentId;
  boost?: number;
}
