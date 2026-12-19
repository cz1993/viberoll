import { useEffect, useState } from 'react';
import { BOOT_HINT } from '../game/copy';
import { useGame } from '../game/store';

/** First launch: black screen, blinking cursor. The typed wish becomes the seed prompt; on enter the screen
 *  fades out over 1.2 s while the world boils awake beneath it (the prototype's "waking" beat). */
export function Boot() {
  const typed = useGame((s) => s.typed);
  const phase = useGame((s) => s.phase);
  const fade = useGame((s) => s.bootFade);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setHint(true), 3000);
    const onKey = (e: KeyboardEvent) => {
      const st = useGame.getState();
      if (st.phase !== 'boot') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        st.submitBoot();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        st.backspace();
        return;
      }
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        st.typeChar(e.key);
        setHint(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, []);
  return (
    <div
      onClick={() => useGame.getState().submitBoot()}
      style={{
        position: 'absolute',
        inset: 0,
        background: '#000',
        opacity: fade ? 0 : 1,
        transition: 'opacity 1.2s ease',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingLeft: 340,
        cursor: 'text',
        pointerEvents: phase === 'boot' ? 'auto' : 'none',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div
          className="px"
          style={{ fontSize: 20, lineHeight: 1.5, color: '#d8d2c6', display: 'flex', alignItems: 'center' }}
        >
          &gt; {typed}
          <span
            className="blink"
            style={{ display: 'inline-block', width: 16, height: 22, background: '#d8d2c6', marginLeft: 6 }}
          />
        </div>
        <div
          style={{
            fontSize: 12,
            letterSpacing: 1,
            color: '#6f6a62',
            opacity: hint && phase === 'boot' ? 1 : 0,
            transition: 'opacity 1.2s',
          }}
        >
          {BOOT_HINT}
        </div>
      </div>
    </div>
  );
}
