import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { useGame } from '../../game/store';
import { worldFx } from '../../world/worldFx';

/**
 * HUD pieces grind into place the first time they appear: the stone sound and dust play once, and the piece is
 * remembered in the save (hudSeen). Lesson pieces are added to hudSeen by the lesson queue before they become visible,
 * so "first time" means not seen when this component mounted. Returns true for the rise-in animation's duration.
 */
export function useAppear(piece: string, visible: boolean): boolean {
  const seenAtMount = useRef(useGame.getState().hudSeen.includes(piece));
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (!visible || seenAtMount.current) return;
    seenAtMount.current = true;
    setFresh(true);
    const t = setTimeout(() => {
      worldFx.dust(document.querySelector(`.stage [data-hud="${piece}"]`));
      sfx('grind');
    }, 400);
    const t2 = setTimeout(() => setFresh(false), 1200);
    useGame.setState((s) => (s.hudSeen.includes(piece) ? s : { hudSeen: [...s.hudSeen, piece] }));
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, [visible, piece]);
  return visible && fresh;
}
