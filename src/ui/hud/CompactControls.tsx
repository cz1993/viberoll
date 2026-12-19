import { useState } from 'react';
import { selectHud, useGame } from '../../game/store';
import { DialogLayer } from '../DialogLayer';
import { Icon } from '../Icon';
import { SquadPanel } from './SquadPanel';
import { ContextPanel } from './ContextPanel';
import { LogPanel } from './LogPanel';
import { PromptOptions } from './PromptPanel';
import { Sampler } from './Sampler';

const sheets = {
  squad: SquadPanel,
  context: ContextPanel,
  sampler: Sampler,
  log: LogPanel,
  options: PromptOptions,
};
const tabs = [
  ['squad', 'users', 'Squad'],
  ['sampler', 'chart-bar-big', 'Odds'],
  ['log', 'notebook', 'Log'],
  ['options', 'terminal', 'Rules'],
  ['context', 'grid-3x2', 'Context'],
  ['codex', 'book-open', 'Codex'],
  ['harness', 'tools', 'Harness'],
] as const;

export function CompactControls() {
  const hud = useGame(selectHud);
  const canSkip = useGame((s) => s.tutorialDone);
  const banked = useGame((s) => !!s.g.banked);
  const [sheet, show] = useState<keyof typeof sheets | null>(null);
  const Body = sheet && sheets[sheet];
  const dismiss = () => show(null);
  return (
    <>
      <nav className="compact-bar" aria-label="Camp">
        {tabs.map(([key, icon, label]) => {
          const unlocked =
            key === 'options' ? canSkip || (hud.stop && !banked) || hud.auto || hud.quant : hud[key];
          if (!unlocked) return null;
          return (
            <button
              key={key}
              className="slab-btn"
              data-hud={key}
              data-tut={key === 'harness' ? key : undefined}
              onClick={() => {
                if (key === 'codex' || key === 'harness') useGame.getState().openPanel(key);
                else show(key);
              }}
            >
              <Icon name={icon} size={34} />
              {label}
            </button>
          );
        })}
      </nav>
      {sheet && Body && (
        <DialogLayer name={sheet} onDismiss={dismiss}>
          <div className="backdrop" onClick={dismiss} />
          <div className="camp-sheet">
            <button className="slab-btn" onClick={dismiss}>
              Close <Icon name="close" size={18} />
            </button>
            <Body />
          </div>
        </DialogLayer>
      )}
    </>
  );
}
