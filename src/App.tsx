import { useEffect } from 'react';
import { useGame } from './game/store';
import { useTicker } from './game/useTicker';
import { Boot } from './ui/Boot';
import { Hud } from './ui/Hud';
import { Stage } from './ui/Stage';
import { Story } from './story/Story';
import './ui/hud.css';
import './ui/title.css';
import './ui/camp.css';
import './ui/reveal.css';
import './ui/compact.css';

export function App() {
  const phase = useGame((s) => s.phase);
  const age = useGame((s) => s.g.age);
  const reduceMotion = useGame((s) => s.reduceMotion);
  useEffect(() => {
    useGame.getState().boot();
    if (import.meta.env.DEV) (window as unknown as { __viberoll?: typeof useGame }).__viberoll = useGame;
  }, []);
  useTicker();
  const motion = reduceMotion == null ? undefined : reduceMotion ? 'off' : 'on';
  return (
    <>
      {phase !== 'boot' && (
        <Stage story={phase === 'story'} age={phase === 'story' ? 0 : age} motion={motion}>
          {phase === 'story' ? <Story /> : <Hud />}
        </Stage>
      )}
      {(phase === 'boot' || phase === 'waking') && <Boot motion={motion} />}
    </>
  );
}
