import { useEffect } from 'react';
import { useGame } from './game/store';
import { useTicker } from './game/useTicker';
import { Boot } from './ui/Boot';
import { Hud } from './ui/Hud';
import { Stage } from './ui/Stage';
import { Story } from './story/Story';
import './ui/hud.css';

export function App() {
  const phase = useGame((s) => s.phase);
  const age = useGame((s) => s.g.age);
  const reduceMotion = useGame((s) => s.reduceMotion);
  useEffect(() => {
    useGame.getState().boot();
    if (import.meta.env.DEV) (window as unknown as { __viberoll?: typeof useGame }).__viberoll = useGame;
  }, []);
  useTicker();
  return (
    <Stage
      age={phase === 'story' || phase === 'boot' ? 0 : age}
      motion={reduceMotion == null ? undefined : reduceMotion ? 'off' : 'on'}
    >
      {phase === 'story' ? (
        <Story />
      ) : (
        <>
          <Hud />
          {(phase === 'boot' || phase === 'waking') && <Boot />}
        </>
      )}
    </Stage>
  );
}
