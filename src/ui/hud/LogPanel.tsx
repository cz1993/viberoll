import { AGENT, LABS, NODE, RELIC, TIER } from '../../engine';
import type { LogEntry } from '../../game/feed';
import { selectHud, useGame } from '../../game/store';
import { useAppear } from './useAppear';
import { Icon } from '../Icon';
import { tierVar } from '../format';

function describe(e: LogEntry): {
  icon: string;
  color: string;
  bg: string;
  title: string;
  sub: string;
  subColor: string;
} {
  const bug = { icon: 'bug', color: 'var(--bad)', bg: 'var(--bad-well)' };
  switch (e.type) {
    case 'result': {
      const x = e.res,
        who = x.memberName ?? '';
      if (x.kind === 'discovery') {
        const n = NODE[x.id];
        return {
          icon: n.art,
          color: tierVar(x.tier),
          bg: 'var(--well)',
          title: n.name,
          sub: `${x.attuned ? 'attuned' : TIER[x.tier].label} · +${Math.round(x.insight)} insight · by ${who}`,
          subColor: 'var(--text-sec)',
        };
      }
      if (x.kind === 'refine') {
        const n = x.id ? NODE[x.id] : null;
        return {
          icon: n?.art ?? 'sparkles',
          color: tierVar(x.tier),
          bg: 'var(--well)',
          title: n ? `${n.name} · copy` : 'Insight burst',
          sub: x.upgraded
            ? `now ${TIER[x.toGrade!].label} · Lv ${x.toLv}`
            : n
              ? `Lv ${x.fromLv} → ${x.toLv} · +${Math.round(x.insight)} insight`
              : `+${Math.round(x.insight)} insight`,
          subColor: x.upgraded ? tierVar(x.toGrade!) : 'var(--text-sec)',
        };
      }
      if (x.kind === 'agent') {
        const a = AGENT[x.agentId];
        return {
          icon: `model-${a.id}`,
          color: tierVar(a.tier),
          bg: LABS[a.lab].color + '33',
          title: `${a.name} joined`,
          sub: x.deployed ? 'deployed' : 'on the bench',
          subColor: 'var(--text-sec)',
        };
      }
      if (x.kind === 'leak')
        return {
          ...bug,
          title: x.regression ? 'Regression' : 'Hallucination leaked',
          sub: x.quirk.name,
          subColor: 'var(--bad)',
        };
      if (x.kind === 'relic')
        return {
          icon: RELIC[x.id]?.art ?? 'sparkles',
          color: tierVar('mythic'),
          bg: 'var(--well)',
          title: RELIC[x.id]?.name ?? 'Anachronism',
          sub: `Not from here · +${Math.round(x.insight)} insight`,
          subColor: tierVar('mythic'),
        };
      return {
        icon: 'close',
        color: '#bac1d1',
        bg: 'var(--well)',
        title: 'Slop rejected',
        sub: `by the verifier${x.refunded ? ' · refunded' : ''}`,
        subColor: 'var(--text-sec)',
      };
    }
    case 'spread':
      return {
        ...bug,
        title: 'A hallucination spread',
        sub: `${e.quirk.parent} → ${e.quirk.name}`,
        subColor: 'var(--bad)',
      };
    case 'repair':
      return {
        icon: 'check',
        color: 'var(--good)',
        bg: 'var(--well)',
        title: 'Hallucination fixed',
        sub: e.quirk.name,
        subColor: 'var(--text-sec)',
      };
    case 'review':
      return {
        icon: 'check-double',
        color: 'var(--good)',
        bg: 'var(--well)',
        title: 'Code review complete',
        sub: `${e.n} hallucinations gone · debt cleared`,
        subColor: 'var(--text-sec)',
      };
    case 'event':
      return {
        icon: 'zap',
        color: e.color,
        bg: 'var(--well)',
        title: e.name,
        sub: e.ev.amount
          ? `+${Math.round(e.ev.amount)} tokens`
          : e.ev.bugs
            ? `${e.ev.bugs.length} new hallucinations`
            : e.ev.fixed
              ? `${e.ev.fixed.length} hallucinations fixed`
              : 'in effect',
        subColor: 'var(--text-sec)',
      };
    case 'choice':
      return {
        icon: e.out.id === 'deal' ? 'diamond-gem' : 'flag',
        color: tierVar('mythic'),
        bg: 'var(--well)',
        title: e.out.id === 'deal' ? 'The Deal' : 'Ship it tonight',
        sub: !e.out.yes
          ? 'declined'
          : e.out.id === 'deal'
            ? e.out.win
              ? `won ${e.out.bet}`
              : `lost ${e.out.bet}`
            : `+${e.out.gain} tokens · ${e.out.bugs?.length ?? 0} hallucinations`,
        subColor: 'var(--text-sec)',
      };
    case 'offline':
      return {
        icon: 'clock',
        color: 'var(--gold)',
        bg: 'var(--well)',
        title: 'While you were away',
        sub: `${Math.round(e.seconds / 60)} min · ${e.tokens >= 0 ? '+' : ''}${Math.round(e.tokens)} tokens`,
        subColor: 'var(--text-sec)',
      };
  }
}

/** "Marks on the wall" (right): the last 6 commits. */
export function LogPanel() {
  const log = useGame((s) => s.log);
  const hud = useGame(selectHud);
  const fresh = useAppear('log', hud.log);
  if (!hud.log) return null;
  return (
    <aside data-hud="log" className={`slab${fresh ? ' rise-in' : ''}`} style={{ padding: '18px 18px 12px' }}>
      <div style={{ marginBottom: 6 }}>
        <span className="title">
          <Icon name="notebook" size={18} /> FIELD LOG
        </span>
      </div>
      {!log.length && (
        <p style={{ fontSize: 11, lineHeight: 1.7, color: 'var(--text-sec)', padding: '6px 0 8px' }}>
          Your next discoveries will appear here.
        </p>
      )}
      {log.map((e) => {
        const v = describe(e);
        const result = e.type === 'result' ? e.res : null;
        const id = result && (result.kind === 'discovery' || result.kind === 'refine') ? result.id : null;
        const Entry = id ? 'button' : 'div';
        return (
          <Entry
            key={e.key}
            onClick={id ? () => useGame.getState().openDetail({ kind: 'node', id }) : undefined}
            className="fade-in"
            style={{
              display: 'flex',
              gap: 10,
              alignItems: 'center',
              width: '100%',
              textAlign: 'left',
              padding: '7px 0',
              borderTop: '2px solid var(--well)',
            }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: v.color,
                background: v.bg,
                boxShadow: 'inset 2px 2px 0 var(--bevel-dark)',
              }}
            >
              <Icon name={v.icon} size={result ? 22 : 16} />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  color: 'var(--text)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {v.title}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: v.subColor,
                  marginTop: 2,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {v.sub}
              </div>
            </div>
          </Entry>
        );
      })}
    </aside>
  );
}
