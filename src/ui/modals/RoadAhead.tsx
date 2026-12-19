import { AGES, canCrossAge, chaptersFor, eraProgress } from '../../engine';
import {
  CHAPTER_MOODS,
  CHAPTER_RIDDLES,
  OMEN_STATE_LABEL,
  ROAD_FOOT,
  ROAD_FOOT_OPEN,
  ROAD_FOOT_SEALED,
  ROAD_FOOT_STIRRING,
} from '../../game/copy';
import { selectDerived, useGame } from '../../game/store';
import { Icon } from '../Icon';
import { tierVar } from '../format';

/** The Road Ahead: this chapter's riddle and the four omens toward the next era. No counts, no thresholds. The age's
 * breakthrough shows as sealed until the other omens are met, then as stirring while it is in the noise (rules 14). */
export function RoadAhead() {
  const g = useGame((s) => s.g);
  const d = useGame(selectDerived);
  const { closeAll, crossAge } = useGame.getState();
  const open = canCrossAge(g);
  const ep = eraProgress(g, d),
    ch = chaptersFor(g.age, g.rules)[g.chapterReached];
  const sealed = ep.omens.find((o) => o.state === 'sealed'),
    breakStirs =
      !sealed && ep.omens.some((o) => o.state === 'stirring' && o.node === AGES[g.age].breakthrough);
  const word = ep.next ? CHAPTER_MOODS[Math.min(3, Math.floor(ep.chFrac * 4))] : 'final chapter';
  const riddle = CHAPTER_RIDDLES[Math.min(g.chapterReached, CHAPTER_RIDDLES.length - 1)];
  return (
    <>
      <div className="backdrop" onClick={closeAll} style={{ background: '#030715c4' }} />
      <section
        className="slab"
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%,-50%)',
          width: 540,
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          clipPath: 'none',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="px" style={{ fontSize: 11, color: 'var(--gold)' }}>
            THE ROAD AHEAD
          </span>
          <button className="close-x" onClick={closeAll} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="well" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 10,
              letterSpacing: 1,
              color: 'var(--text-sec)',
            }}
          >
            <span>THIS CHAPTER</span>
            <span style={{ color: 'var(--gold)' }}>{word}</span>
          </div>
          <span className="px" style={{ fontSize: 10, lineHeight: 1.5, color: 'var(--text)' }}>
            {ch.name}
          </span>
          <div style={{ height: 6, background: 'var(--bevel-dark)' }}>
            <div style={{ height: '100%', width: `${ep.chFrac * 100}%`, background: 'var(--gold)' }} />
          </div>
          <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text-2)' }}>{riddle}</p>
          <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-muted)' }}>
            Insight moves the age forward: new discoveries, copies, attuned recipes and set bonuses all feed
            it.
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 10,
              letterSpacing: 1,
              color: 'var(--text-sec)',
            }}
          >
            <span>THE NEXT AGE · OMENS</span>
            <span style={{ color: tierVar('mythic') }}>
              {ep.met}/{ep.omens.length}
            </span>
          </div>
          {ep.omens.map((o) => {
            const met = o.met;
            const color = met
              ? tierVar('mythic')
              : o.state === 'stirring'
                ? tierVar('ssr')
                : o.state === 'near'
                  ? 'var(--text-sec)'
                  : 'var(--bevel-light)';
            const sealedRow = o.state === 'sealed';
            return (
              <div
                key={o.id}
                style={{
                  display: 'flex',
                  gap: 14,
                  alignItems: 'center',
                  padding: '10px 12px',
                  background: met ? '#2b2433' : 'var(--well)',
                  boxShadow: met ? 'inset 2px 2px 0 #cf99ff55' : 'inset 2px 2px 0 var(--bevel-dark)',
                }}
              >
                <span
                  style={{
                    width: 26,
                    height: 26,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    transform: 'rotate(45deg)',
                    border: `2px solid ${color}`,
                    borderStyle: sealedRow ? 'dashed' : 'solid',
                    background: met ? '#cf99ff33' : 'transparent',
                  }}
                >
                  <b
                    className="px"
                    style={{
                      transform: 'rotate(-45deg)',
                      fontSize: 9,
                      color: met ? 'var(--text)' : 'var(--btn-bevel-light)',
                    }}
                  >
                    {met ? '★' : sealedRow ? '' : '?'}
                  </b>
                  {sealedRow && (
                    <span style={{ position: 'absolute', transform: 'rotate(-45deg)', display: 'flex' }}>
                      <Icon name="lock" size={12} color="var(--btn-bevel-light)" />
                    </span>
                  )}
                </span>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span
                    style={{ fontSize: 11, lineHeight: 1.5, color: met ? 'var(--text)' : 'var(--text-2)' }}
                  >
                    {met ? o.done : o.riddle}
                  </span>
                  <span style={{ fontSize: 9, letterSpacing: 1, color }}>{OMEN_STATE_LABEL[o.state]}</span>
                </span>
              </div>
            );
          })}
          {open && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'stretch' }}>
              <button className="gold-btn" onClick={crossAge} style={{ padding: '14px 20px' }}>
                CROSS INTO THE NEXT AGE
              </button>
              <span style={{ fontSize: 10, lineHeight: 1.5, color: 'var(--text-sec)', textAlign: 'center' }}>
                Your models retire (the guide stays). Everything you found comes with you.
              </span>
            </div>
          )}
          <p style={{ fontSize: 10, lineHeight: 1.6, color: 'var(--text-muted)' }}>
            {ep.open
              ? ROAD_FOOT_OPEN
              : sealed
                ? ROAD_FOOT_SEALED
                : breakStirs
                  ? ROAD_FOOT_STIRRING
                  : ROAD_FOOT}
          </p>
        </div>
      </section>
    </>
  );
}
