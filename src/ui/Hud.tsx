import { useEffect } from 'react';
import { useGame } from '../game/store';
import { WorldCanvas } from '../world/Canvases';
import { ContextPanel } from './hud/ContextPanel';
import { EmberBubble } from './hud/EmberBubble';
import { LogPanel } from './hud/LogPanel';
import { PromptPanel } from './hud/PromptPanel';
import { Sampler } from './hud/Sampler';
import { Settings } from './hud/Settings';
import { SquadPanel } from './hud/SquadPanel';
import { ChapterPlaque, ResourcePlaque, SeedLine, StatusPills } from './hud/TopStrip';
import { World } from './hud/World';
import { Modals } from './modals';
import { Overlays } from './overlays';
import { revealControls } from './overlays/revealControls';
import { TutRing } from './overlays/TutRing';

/** The stone-age HUD, layered as in the prototype: world and its canvases, the fx canvas, panels, overlays and
 *  modals, then the top canvas for particles that fly over everything. */
export function Hud() {
  const phase = useGame((s) => s.phase);
  const playing = phase === 'play';
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useGame.getState();
      if (st.phase !== 'play') return;
      if (/INPUT|TEXTAREA/.test((e.target as HTMLElement | null)?.tagName ?? '')) return;
      if (e.key === 'Escape') {
        st.closeAll();
        return;
      }
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (st.spotlight) st.closeSpotlight();
        else if (st.reveal && revealControls()) revealControls()!.advance();
        else if (!st.reveal) st.doPrompt(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <World />
      <WorldCanvas layer="fx" />
      {playing && (
        <>
          <SeedLine />
          <StatusPills />
          <ChapterPlaque />
          <ResourcePlaque />
          <Sampler />
          <LogPanel />
          <div
            style={{
              position: 'absolute',
              left: 24,
              bottom: 22,
              width: 512,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <EmberBubble />
            <SquadPanel />
          </div>
          <PromptPanel />
          <ContextPanel />
          <Overlays />
          <TutRing />
          <Modals />
        </>
      )}
      <WorldCanvas layer="top" />
      {playing && <Settings />}
    </>
  );
}
