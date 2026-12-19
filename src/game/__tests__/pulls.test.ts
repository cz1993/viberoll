import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RELICS, createState, prompt, relicPos, type SampleResult } from '../../engine';
import { pullDestination, posOf } from '../../world/pos';
import { repeatSummary, repeatsOnly } from '../pulls';
import { SAVE_KEY } from '../save';
import { starfallState, copiesState } from '../../../tests/pullStates';
import { useGame } from '../store';

const copy: SampleResult = { kind: 'refine', tier: 'common', id: 'stone', insight: 5 };
const newFinds: SampleResult[] = [
  { kind: 'discovery', tier: 'common', id: 'stone', insight: 5, slotted: false },
  { kind: 'agent', tier: 'ssr', agentId: 'galethink', deployed: true },
  { kind: 'relic', tier: 'mythic', id: 'starfall', insight: 5000 },
];

describe('pull review', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    const data = new Map<string, string>();
    useGame.getState().boot({
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, v),
      removeItem: (k) => data.delete(k),
    });
    useGame.getState().newGame('sandbox', 188);
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('uses the right destination even when an item and a relic share an ID', () => {
    const g = createState();
    RELICS.forEach(({ id }, i) =>
      expect(pullDestination(g, { kind: 'relic', tier: 'mythic', id, insight: 0 })).toEqual(relicPos(i)),
    );
    for (const id of ['coin', 'compiler']) expect(pullDestination(g, { ...copy, id })).toEqual(posOf(g, id));
    expect(pullDestination(g, { ...copy, id: null })).toEqual([720, 392]);
  });
  it('collects Starfall alloy with 8 rejections on pass 3, then immediately runs the next Until budget', () => {
    const s = useGame.getState();
    useGame.setState({ skipRepeats: true, g: starfallState() });
    const first = s.doPrompt()!;
    expect(first).toMatchObject({ passes: 3, hit: true, target: 'mythic' });
    expect(first.results.filter((r) => r.kind === 'caught')).toHaveLength(8);
    const relic = first.results.find((r) => r.kind === 'relic')!;
    expect(relic.id).toBe('starfall');
    expect(pullDestination(first.state, relic)).toEqual(
      relicPos(RELICS.findIndex((r) => r.id === 'starfall')),
    );
    s.skipRepeatReveal();
    expect(useGame.getState().reveal).not.toBeNull();
    s.finishReveal();
    const after = useGame.getState();
    expect(after.g.relics.starfall).toBe(1);
    expect(after.hidden).toEqual({});
    s.finishReveal();
    expect(useGame.getState().log).toBe(after.log);
    expect(s.doPrompt()).toMatchObject({ passes: 3, hit: false, target: 'mythic' });
    expect(useGame.getState().g.samples).toBe(after.g.samples + 9);
    expect(useGame.getState().reveal).toBeNull();
  });
  it('checks every result before skipping, even a find outside the ten visible cards', () => {
    const copies = Array<SampleResult>(30).fill(copy);
    for (const find of newFinds) expect(repeatsOnly([find, ...copies])).toBe(false);
    expect(repeatsOnly([])).toBe(false);
    const known: SampleResult[] = [
      copy,
      { ...copy, upgraded: true },
      { ...copy, grounded: true },
      { kind: 'caught', tier: 'slop', refunded: true },
    ];
    expect(repeatsOnly(known)).toBe(true);
    expect(repeatSummary(known)).toBe('3 copies · 1 upgraded · 1 grounding · +15 insight · 1 rejected');
  });
  it.each([true, false])('keeps rewards, logs and saved settings for automatic skip %s', (automatic) => {
    const s = useGame.getState(),
      g = copiesState();
    useGame.setState({ g });
    expect(s.skipRepeats).toBe(false);
    if (automatic) s.toggleSkipRepeats();
    s.toast('Earlier notice', 'From another action');
    const expected = prompt(g, null, true);
    const result = s.doPrompt()!;
    expect(result.results.some((x) => x.kind === 'refine')).toBe(true);
    expect(useGame.getState().reveal === null).toBe(automatic);
    if (!automatic) s.skipRepeatReveal();
    const after = useGame.getState();
    expect(after.g).toEqual(expected.state);
    expect(after.log.some((x) => x.type === 'result')).toBe(true);
    expect(after.hidden).toEqual({});
    expect(after.spotlight).toBeNull();
    expect(after.reveal).toBeNull();
    expect(after.toasts.at(-1)?.title).toContain('No new finds');
    const summary = after.toasts.at(-1)?.sub;
    expect(summary).toContain('9 copies');
    expect(summary).toContain('Charcoal dust reached Lv 5');
    expect(summary).toContain('A facet can be cut');
    expect(summary).not.toContain('Earlier notice');
    s.boot(s.storage);
    expect(useGame.getState().skipRepeats).toBe(automatic);
    const old = JSON.parse(s.storage!.getItem(SAVE_KEY)!);
    delete old.skipRepeats;
    s.storage!.setItem(SAVE_KEY, JSON.stringify(old));
    s.boot(s.storage);
    expect(useGame.getState().skipRepeats).toBe(false);
  });
});
