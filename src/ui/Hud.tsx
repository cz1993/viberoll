import { CompactLayout } from './layout';
import { CompactControls } from './hud/CompactControls';
import { useEffect, useContext, useState, useRef } from 'react';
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
import { MapView } from './hud/MapView';
import { Icon } from './Icon';
import { Modals } from './modals';
import { Overlays } from './overlays';
import { revealControls } from './overlays/revealControls';
import { TutRing } from './overlays/TutRing';

/** The stone-age HUD, layered as in the prototype: world and its canvases, the fx canvas, panels, overlays and
 *  modals, then the top canvas for particles that fly over everything. */
export function Hud() {
  const phase = useGame((s) => s.phase);
  const [expanded, expand] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const compact = useContext(CompactLayout);
  const playing = phase === 'play';
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useGame.getState();
      if (st.phase !== 'play' || e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (st.detail) st.openDetail(null);
        else if (st.panel) st.closeAll();
        else if (st.spotlight) st.closeSpotlight();
        else if (expanded) {
          expand(false);
          toggle.current?.focus({ preventScroll: true });
        } else st.closeAll();
        return;
      }
      if (expanded || e.altKey || e.metaKey || e.ctrlKey || st.panel || st.detail) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, a, button:not([data-card])'))
      )
        return;
      if (!st.reveal && !st.spotlight && document.querySelector('.dialog-layer')) return;
      if (st.spotlight && e.key === 'Enter') {
        st.closeSpotlight();
        return;
      }
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (e.repeat) return;
        if (st.spotlight) st.closeSpotlight();
        else if (st.reveal) revealControls()?.advance();
        else if (!st.rewards.length && !st.g.pendingChoice) st.doPrompt(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);
  return (
    <>
      <MapView expanded={expanded} />
      {playing && (
        <>
          <div hidden={expanded}>
            {!compact && <SeedLine />}
            <StatusPills />
            <ChapterPlaque />
            <ResourcePlaque />
            {!compact && <Sampler />}
            {!compact && <LogPanel />}
            <div className="crew-dock">
              <EmberBubble />
              {!compact && <SquadPanel />}
            </div>
            <PromptPanel />
            {compact ? <CompactControls /> : <ContextPanel />}
          </div>
          <button
            ref={toggle}
            className="map-toggle slab-btn"
            type="button"
            aria-label={expanded ? 'Back to camp' : 'Enlarge map'}
            aria-expanded={expanded}
            title={expanded ? 'Back to camp' : 'Enlarge map'}
            onClick={() => expand(!expanded)}
          >
            <Icon name={expanded ? 'close' : 'zoom-in'} size={22} />
            {expanded && 'Back to camp'}
          </button>
          <Overlays />
          {!expanded && <TutRing />}
          <Modals />
        </>
      )}
      <WorldCanvas layer="top" />
      {playing && <Settings />}
    </>
  );
}
