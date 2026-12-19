import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createState, derive } from '../../engine';
import { PromptPanel } from '../hud/PromptPanel';

const state = { g: createState('sandbox'), reveal: null, hudSeen: ['stop'] };
vi.mock('../../game/store', () => ({
  useGame: Object.assign((select: (s: typeof state) => unknown) => select(state), { getState: () => state }),
  selectDerived: () => derive(state.g),
  selectHud: () => ({ stop: true, numbers: true }),
}));

describe('PROMPT banked count', () => {
  it('offers a free prompt with an empty purse, hides the stop rule, then restores paid controls', () => {
    state.g = { ...createState('sandbox'), banked: 2, compute: 0 };
    const banked = renderToStaticMarkup(<PromptPanel />);
    expect(banked).toContain('banked ×2 · free');
    expect(banked).not.toContain('data-hud="stop"');
    expect(banked).not.toContain('until Rare+');
    expect(banked).toContain('opacity:1;');

    state.g.banked = 0;
    const paid = renderToStaticMarkup(<PromptPanel />);
    expect(paid).not.toContain('· free');
    expect(paid).toContain('data-hud="stop"');
    expect(paid).toContain('until Rare+');
    expect(paid).toContain('opacity:0.6;');
  });
});
