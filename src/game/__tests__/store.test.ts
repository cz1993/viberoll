import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { derive } from '../../engine';
import { applyOffline } from '../offline';
import { SAVE_KEY, type SaveStorage } from '../save';
import { LESSON_GAP_MS } from '../lessons';
import { selectBeat, selectHud, useGame } from '../store';

function memStorage(): SaveStorage & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}
describe('game store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGame.getState().boot(memStorage());
    useGame.getState().newGame('fresh', 7);
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  /** Enter on the boot screen: the screen fades (450 ms), then the world wakes and the first prompt fires (1.5 s). */
  const wake = () => {
    useGame.getState().submitBoot();
    vi.advanceTimersByTime(1500);
  };

  it('opens on the title and lets the player return from the optional prologue', () => {
    const storage = memStorage();
    useGame.getState().boot(storage);
    expect(useGame.getState().phase).toBe('boot');
    useGame.getState().replayStory();
    expect(useGame.getState().phase).toBe('story');
    useGame.getState().endStory();
    expect(useGame.getState().phase).toBe('boot');
    expect(useGame.getState().g.prompts).toBe(0);
  });

  it('limits a pasted wish and submits a single roll even if Begin is pressed twice', () => {
    const st = useGame.getState();
    st.setWish('1234567890'.repeat(4));
    st.submitBoot();
    st.setWish('changed during fade');
    st.submitBoot();
    vi.advanceTimersByTime(1500);
    expect(useGame.getState().g.seedPrompt).toBe('1234567890'.repeat(3));
    expect(useGame.getState().g.prompts).toBe(1);
  });

  it('returns to the title if closed before the first roll and resumes after the card once saved', () => {
    const st = useGame.getState();
    st.submitBoot();
    vi.advanceTimersByTime(500);
    st.save();
    expect(JSON.parse(st.storage!.getItem(SAVE_KEY)!).phase).toBe('boot');
    vi.advanceTimersByTime(1000);
    st.boot(st.storage!);
    const loaded = useGame.getState();
    expect(loaded.phase).toBe('play');
    expect(loaded.tutorialStep).toBe(2);
    expect(loaded.reveal).toBeNull();
    expect(loaded.g.owned.stone).toBe(1);
    expect(loaded.hidden.stone).toBeUndefined();
    loaded.tutHit('prompt');
    loaded.stoke();
    loaded.save();
    loaded.boot(st.storage!);
    expect(useGame.getState()).toMatchObject({ tutorialStep: 3, tutStokes: 1 });
  });

  it('keeps the current panel and detail open during an automatic prompt', () => {
    const st = useGame.getState();
    st.newGame('sandbox', 7);
    st.openPanel('codex');
    st.openDetail({ kind: 'node', id: 'stone' });
    expect(st.doPrompt(true)).not.toBeNull();
    vi.advanceTimersByTime(800);
    expect(useGame.getState()).toMatchObject({ panel: 'codex', detail: { kind: 'node', id: 'stone' } });
  });

  it('boots fresh into the typing screen and the first wish becomes the seed prompt', () => {
    const st = useGame.getState();
    expect(st.phase).toBe('boot');
    st.setWish('make fire');
    st.submitBoot();
    expect(useGame.getState().phase).toBe('waking');
    vi.advanceTimersByTime(450);
    expect(useGame.getState().bootFade).toBe(true);
    vi.advanceTimersByTime(1050);
    const s = useGame.getState();
    expect(s.phase).toBe('play');
    expect(s.g.seedPrompt).toBe('make fire');
    expect(s.reveal).not.toBeNull();
    expect(s.reveal!.results[0]).toMatchObject({ kind: 'discovery', id: 'stone' });
    expect(s.hidden.stone).toBe(1);
  });

  it('a reveal must finish before the world shows the find and the log records it', () => {
    wake();
    const s = useGame.getState();
    expect(s.log).toHaveLength(0);
    useGame.getState().tutHit('reveal');
    useGame.getState().tutHit('collect');
    useGame.getState().finishReveal();
    const after = useGame.getState();
    expect(after.reveal).toBeNull();
    expect(after.hidden.stone).toBeUndefined();
    expect(after.log[0]).toMatchObject({ type: 'result' });
    expect(after.says.some((x) => x.text.includes('You got a rock'))).toBe(true);
    expect(after.tutorialStep).toBe(2);
  });

  it('ticks advance the engine clock, run income, and autosave', () => {
    wake();
    useGame.getState().finishReveal();
    const before = useGame.getState().g;
    for (let i = 0; i < 24; i++) useGame.getState().tickBy(0.25);
    const g = useGame.getState().g;
    expect(g.clock).toBeCloseTo(before.clock + 6, 5);
    expect(g.compute).toBeGreaterThan(before.compute);
    expect(useGame.getState().storage!.getItem(SAVE_KEY)).toContain('"phase":"play"');
  });

  it('stoke adds tokens and counts toward the tutorial', () => {
    wake();
    useGame.getState().tutHit('reveal');
    useGame.getState().tutHit('collect');
    useGame.getState().finishReveal();
    useGame.getState().doPrompt(false);
    if (useGame.getState().reveal) useGame.getState().finishReveal();
    const c0 = useGame.getState().g.compute;
    useGame.getState().stoke();
    expect(useGame.getState().g.compute).toBe(c0 + 3);
    expect(useGame.getState().tutorialStep).toBeGreaterThanOrEqual(3);
  });

  it('onboarding beats: finished ones persist through save and load, and finishing is idempotent', () => {
    wake();
    useGame.getState().finishReveal();
    useGame.getState().beatDone('context');
    useGame.getState().beatDone('context');
    expect(useGame.getState().beatsDone).toEqual(['context']);
    useGame.getState().save();
    useGame.getState().boot(useGame.getState().storage!);
    expect(useGame.getState().beatsDone).toEqual(['context']);
    expect(selectBeat(useGame.getState())).toBeNull();
  });

  it('save and load round-trip, applying capped offline progress', () => {
    wake();
    useGame.getState().finishReveal();
    useGame.getState().save();
    const storage = useGame.getState().storage!;
    const file = JSON.parse(storage.getItem(SAVE_KEY)!);
    file.savedAt = Date.now() - 10 * 3600 * 1000;
    storage.setItem(SAVE_KEY, JSON.stringify(file));
    useGame.getState().boot(storage);
    const s = useGame.getState();
    expect(s.phase).toBe('play');
    expect(s.offline?.capped).toBe(true);
    expect(s.offline?.seconds).toBe(8 * 3600);
    expect(s.g.compute).toBe(applyOffline(file.g, 4 * 3600).state.compute);
    expect(s.toasts.find((t) => t.title === 'While you were away')?.sub).toContain('tokens capped at 4h');
    expect(s.toasts.find((t) => t.title === 'While you were away')?.sub).toContain('· 4 prompts banked');
    expect(s.g.banked).toBe(4);
    // A banked manual prompt works with no tokens and uses the ordinary single-pass reveal.
    useGame.setState({ g: { ...s.g, compute: 0, target: 'rare', budget: 10 } });
    const result = useGame.getState().doPrompt(false);
    expect(result).toMatchObject({ banked: true, spent: 0, passes: 1, target: 'any' });
    expect(useGame.getState().g.banked).toBe(3);
    expect(useGame.getState().reveal).toMatchObject({
      auto: false,
      passes: 1,
      target: 'any',
      results: result!.results,
    });
    useGame.getState().finishReveal();
    expect(useGame.getState().reveal).toBeNull();
  });

  it('an auto-prompt commits by itself after a beat, through the spotlight when something big lands', () => {
    wake();
    useGame.getState().finishReveal();
    useGame.setState({ tutorialDone: true, tutorialStep: 5 });
    const r = useGame.getState().doPrompt(true);
    expect(r).not.toBeNull();
    expect(useGame.getState().reveal?.auto).toBe(true);
    vi.advanceTimersByTime(720);
    const st = useGame.getState();
    if (st.spotlight) {
      expect(st.spotlight.autoMs).toBe(3600);
      st.closeSpotlight();
    }
    expect(useGame.getState().reveal).toBeNull();
  });

  it('offline replay never leaves a choice pending and is deterministic', () => {
    const g = { ...useGame.getState().g, prompts: 20, nextEventAt: 0 };
    const a = applyOffline(g, 3600),
      b = applyOffline(g, 3600);
    expect(a.state).toEqual(b.state);
    expect(a.state.pendingChoice).toBeNull();
    expect(a.report.tokens).toBeGreaterThan(0);
    expect(derive(a.state)).toBeDefined();
  });
  /** Every stone-age HUD piece unlocks at once in the engine; the queue shows them one at a time. */
  const unlockEverything = () => {
    const g = useGame.getState().g;
    useGame.setState({
      g: {
        ...g,
        owned: { ...g.owned, fiber: 1, charcoal: 1, flint: 1, ochre: 1, tally: 1 },
        seen: { ...g.seen, slop: true },
        leaked: 1,
      },
    });
  };
  const shownLessons = () =>
    useGame.getState().hudSeen.filter((k) => !['squad', 'chapter', 'res'].includes(k));
  /** Ticks at 4 Hz; the bubble (not mounted here) is modelled as keeping up, one line on screen at a time. */
  const tickSeconds = (sec: number, drain = true) => {
    for (let i = 0; i < sec * 4; i++) {
      if (drain) while (useGame.getState().says.length > 1) useGame.getState().nextSay();
      useGame.getState().tickBy(0.25);
    }
  };

  it('the lesson queue releases one HUD piece per slot: 15 s apart, three per minute, with its guide line', () => {
    wake();
    useGame.getState().finishReveal();
    unlockEverything();
    expect(derive(useGame.getState().g).hud.harness).toBe(true);
    expect(selectHud(useGame.getState()).harness).toBe(false);
    tickSeconds(0.25);
    expect(shownLessons()).toEqual(['sampler']);
    const line = useGame.getState().says.find((x) => x.text.startsWith('See that stamp?'));
    expect(line?.lesson).toBe(true);
    tickSeconds(LESSON_GAP_MS / 1000 - 0.5);
    expect(shownLessons()).toEqual(['sampler']);
    tickSeconds(0.5);
    expect(shownLessons()).toEqual(['sampler', 'debt']);
    expect(selectHud(useGame.getState()).maint).toBe(true);
    tickSeconds(15);
    expect(shownLessons()).toEqual(['sampler', 'debt', 'context']);
    tickSeconds(15);
    expect(shownLessons()).toEqual(['sampler', 'debt', 'context']);
    tickSeconds(15);
    expect(shownLessons()).toEqual(['sampler', 'debt', 'context', 'codex']);
    useGame.getState().save();
    expect(JSON.parse(useGame.getState().storage!.getItem(SAVE_KEY)!).hudSeen).toContain('codex');
  });

  it('no lesson is released while the tray is open; the next slot after COLLECT shows it', () => {
    wake();
    useGame.getState().finishReveal();
    useGame.setState({ tutorialDone: true, tutorialStep: 5 });
    unlockEverything();
    useGame.getState().doPrompt(false);
    expect(useGame.getState().reveal?.auto).toBeFalsy();
    tickSeconds(2);
    expect(shownLessons()).toEqual([]);
    useGame.getState().finishReveal();
    // Lines waiting in the bubble hold the release too, so the piece and its line arrive together.
    useGame.getState().say('Scribe', 'chatter one');
    useGame.getState().say('Scribe', 'chatter two');
    tickSeconds(0.25, false);
    expect(shownLessons()).toEqual([]);
    tickSeconds(0.25);
    expect(shownLessons()).toEqual(['sampler']);
  });

  it('an onboarding beat takes a lesson slot too and clears when it is done', () => {
    wake();
    useGame.getState().finishReveal();
    useGame.setState({ tutorialDone: true, tutorialStep: 5 });
    const g = useGame.getState().g;
    useGame.setState({ g: { ...g, owned: { ...g.owned, fiber: 1 }, context: [] } });
    tickSeconds(0.25);
    // The context piece itself is the first lesson; its beat waits for the next slot.
    expect(shownLessons()).toEqual(['context']);
    expect(selectBeat(useGame.getState())).toBeNull();
    tickSeconds(14.5);
    expect(selectBeat(useGame.getState())).toBeNull();
    tickSeconds(0.5);
    expect(selectBeat(useGame.getState())?.id).toBe('context');
    useGame.getState().beatDone('context');
    expect(useGame.getState().beatShown).toBeNull();
    expect(selectBeat(useGame.getState())).toBeNull();
  });
  it('a held beat whose moment passes is finished by the tick itself, freeing the slot for later beats', () => {
    wake();
    useGame.getState().finishReveal();
    useGame.setState({ tutorialDone: true, tutorialStep: 5 });
    const g = useGame.getState().g;
    useGame.setState({ g: { ...g, owned: { ...g.owned, fiber: 1 }, context: [] } });
    tickSeconds(15.25);
    expect(useGame.getState().beatShown).toBe('context');
    // Something fills the context without going through toggleContext (the bubble never saw the beat).
    const g2 = useGame.getState().g;
    useGame.setState({ g: { ...g2, context: ['stone'] } });
    tickSeconds(0.25);
    expect(useGame.getState().beatShown).toBeNull();
    expect(useGame.getState().beatsDone).toContain('context');
  });

  it('a save from before the lesson queue counts every unlocked piece as released; a new save keeps its list', () => {
    wake();
    useGame.getState().finishReveal();
    unlockEverything();
    useGame.getState().save();
    const storage = useGame.getState().storage!;
    const file = JSON.parse(storage.getItem(SAVE_KEY)!);
    expect(file.hudReleased).toBe(true);
    // Old files had no hudReleased flag and listed only the pieces that had animated in.
    delete file.hudReleased;
    file.hudSeen = ['squad', 'chapter', 'sampler'];
    storage.setItem(SAVE_KEY, JSON.stringify(file));
    useGame.getState().boot(storage);
    expect(useGame.getState().hudSeen).toEqual(
      expect.arrayContaining(['sampler', 'debt', 'context', 'codex', 'harness', 'log', 'numbers']),
    );
    expect(selectHud(useGame.getState()).numbers).toBe(true);
    // A file written by this version is loaded as it is: the queue still owes the player the pieces not released.
    file.hudReleased = true;
    storage.setItem(SAVE_KEY, JSON.stringify(file));
    useGame.getState().boot(storage);
    expect(useGame.getState().hudSeen).toEqual(['squad', 'chapter', 'sampler']);
  });
});

describe('save migration', () => {
  it('fills fields added after v13 so old saves load and play under v13 rules', async () => {
    const { migrateState } = await import('../save');
    const old = {
      seed: 1,
      compute: 30,
      owned: {},
      context: [],
      quirks: [],
      squad: ['ember'],
      agents: { ember: 1 },
    } as never;
    const g = migrateState(old);
    expect(g.facets).toEqual({});
    expect(g.affixes).toEqual({});
    expect(g.treeSpent).toBe(0);
    expect(g.rules).toBe(13);
    expect(g.agentBoost).toEqual({});
    expect(g.nextForced).toBeNull();
    expect(g.age).toBe(0);
    expect(g.legacy).toEqual({ insight: 0, models: [] });
  });
});
