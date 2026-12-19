import { useEffect, useRef, useState } from 'react';
import { motionOff } from '../ui/anim';
import { sfx } from '../audio/sfx';
import { useGame } from '../game/store';
import { mountIntro3D, type Intro3D } from './intro3d';
import { StoryMachine, mix, type StoryEffect, type StoryView } from './machine';
import { LINE_STYLE } from './script';

export function Story() {
  // The machine exists from the first render so the 3D host element is in the DOM when the scene mounts.
  const [mm] = useState(() => new StoryMachine(performance.now()));
  const [v, setView] = useState<StoryView>(() => mm.view(performance.now()));
  const cv = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const host3d = useRef<HTMLDivElement>(null);
  const intro = useRef<Intro3D | null>(null);
  const dispose3D = () => {
    try {
      intro.current?.dispose();
    } catch {
      /* context already lost */
    }
    intro.current = null;
  };

  const apply = (fx: StoryEffect[], t: number) => {
    const st = stageRef.current;
    for (const f of fx) {
      if (f.type === 'sfx') sfx(f.name);
      else if (f.type === 'end') useGame.getState().endStory();
      else if (f.type === 'intro3dOff') setTimeout(dispose3D, 1700);
      else if (motionOff()) continue;
      else if (f.type === 'shake')
        st?.animate(
          [{ translate: '0 0' }, { translate: '-10px 4px' }, { translate: '8px -5px' }, { translate: '0 0' }],
          { duration: 260 },
        );
      else if (f.type === 'auditPop')
        setTimeout(
          () =>
            st?.querySelector(`[data-audit="${f.i}"]`)?.animate(
              [
                { scale: '1.07', filter: 'brightness(1.9)' },
                { scale: '1', filter: 'brightness(1)' },
              ],
              { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' },
            ),
          40,
        );
      else if (f.type === 'dealShake')
        setTimeout(
          () =>
            st
              ?.querySelector('[data-story="deal"]')
              ?.animate(
                [
                  { translate: '0 0' },
                  { translate: '-7px 3px' },
                  { translate: '6px -3px' },
                  { translate: '0 0' },
                ],
                { duration: 260 },
              ),
          40,
        );
      else if (f.type === 'flash')
        setTimeout(
          () =>
            st
              ?.querySelector('[data-story="flash"]')
              ?.animate([{ opacity: 0 }, { opacity: 0.5 }, { opacity: 0 }], { duration: 800 }),
          40,
        );
      else if (f.type === 'vigBeat')
        st?.querySelector('[data-story="vig"]')?.animate(
          [{ scale: '1' }, { scale: '1.04' }, { scale: '1' }],
          { duration: 480 },
        );
      else if (f.type === 'shatter') {
        const el = st?.querySelector('[data-story="verdict"]');
        if (el && st) {
          const sr = st.getBoundingClientRect(),
            k = sr.width / 1440,
            r = el.getBoundingClientRect();
          mm.shatter((r.left - sr.left) / k, (r.top - sr.top) / k, r.width / k, r.height / k, t);
        }
        sfx('shatter');
      }
    }
  };
  const act = (fn: (mm: StoryMachine, t: number) => StoryEffect[]) => {
    const t = performance.now();
    apply(fn(mm, t), t);
    setView(mm.view(t));
  };
  const click = () => act((mm, t) => mm.click(t));
  const accept = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    act((mm, t) => mm.accept(t));
  };
  const decline = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    act((mm, t) => mm.decline(t));
  };
  const end = () => useGame.getState().endStory();

  // Clock: 60 ms steps drive the machine; the particle canvas runs on rAF.
  useEffect(() => {
    // The penthouse: mount the 3D scene; step 0 waits for it (up to 6 s) and skips ahead if it cannot load.
    let disposed = false;
    const mount = setTimeout(() => {
      const host = host3d.current;
      if (!host || motionOff()) {
        mm.introFailed();
        return;
      }
      mountIntro3D(host, { duration: 11.4 })
        .then((scene) => {
          if (disposed || mm.step !== 0) {
            scene.dispose();
            return;
          }
          intro.current = scene;
          mm.introReady(performance.now());
        })
        .catch((err) => {
          console.warn('3D intro unavailable', err);
          mm.introFailed();
        });
    }, 40);
    const iv = setInterval(() => {
      const t = performance.now();
      apply(mm.tick(t), t);
      setView(mm.view(t));
    }, 60);
    let raf = 0;
    const draw = () => {
      const c = cv.current,
        ctx = c?.getContext('2d');
      if (c && ctx) {
        ctx.clearRect(0, 0, 1440, 900);
        const now = performance.now(),
          P = mm;
        const keep: typeof P.shards = [];
        for (const p of P.shards) {
          const t = (now - p.t0) / p.dur;
          if (t >= 1) continue;
          keep.push(p);
          const k = Math.max(0, (now - p.t0) / 1000);
          ctx.globalAlpha = t < 0 ? 1 : 1 - t;
          ctx.fillStyle = p.c;
          ctx.fillRect(Math.round(p.x + p.vx * k), Math.round(p.y + p.vy * k + 520 * k * k), p.s, p.s);
        }
        P.shards = keep;
        const kc: typeof P.confetti = [];
        for (const p of P.confetti) {
          const t = (now - p.t0) / p.dur;
          if (t >= 1) continue;
          kc.push(p);
          const k = (now - p.t0) / 1000;
          ctx.globalAlpha = t > 0.8 ? (1 - t) * 5 : 1;
          ctx.fillStyle = p.c;
          const w = p.s * Math.abs(Math.cos(k * 3 + p.ph));
          ctx.fillRect(
            Math.round(p.x + p.vx * k + Math.sin(k * 2 + p.ph) * 18),
            Math.round(p.y + p.vy * k),
            Math.max(1, w),
            p.s * 0.6,
          );
        }
        P.confetti = kc;
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    if (!motionOff()) raf = requestAnimationFrame(draw);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end();
      else if (e.target instanceof HTMLElement && e.target.closest('button')) return;
      else if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (mm.step === 3) accept();
        else click();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      disposed = true;
      clearTimeout(mount);
      clearInterval(iv);
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      dispose3D();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    s,
    last,
    firstIndex,
    tl,
    tok,
    dark,
    cap,
    happy,
    night,
    ec,
    mouth,
    head,
    audit,
    verdict: V,
    glitch: gl,
    dodge,
  } = v;
  return (
    <div
      ref={stageRef}
      onClick={click}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: v.rootBg,
        transition: 'background 1.2s ease',
        fontFamily: 'var(--grotesk)',
        color: '#e6edf3',
        cursor: 'default',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(135deg, #ffe9f2, #fff5dc 50%, #e2f6ff)',
          opacity: happy,
          transition: 'opacity 1s ease',
        }}
      />
      <div
        ref={host3d}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: s === 0 ? 1 : 0,
          transition: 'opacity 1.2s ease',
          pointerEvents: 'none',
        }}
      />
      {/* Terminal window */}
      <div
        data-story="win"
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 920,
          height: 580,
          transform: `translate(-50%, -50%) scale(${s >= 1 ? 1 : 0.96})`,
          opacity: s >= 1 && s <= 4 ? (s >= 3 ? 0.16 : 1) : 0,
          filter: s >= 3 ? 'blur(2px)' : 'none',
          borderRadius: 12,
          background: '#0d1015',
          border: '1px solid #ffffff1a',
          boxShadow: '0 40px 120px #000c',
          transition: 'opacity .9s ease, transform .9s cubic-bezier(.2,.8,.2,1), filter .9s',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'var(--mono)',
        }}
      >
        <div
          style={{
            height: 36,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 14px',
            background: '#151a22',
            borderBottom: '1px solid #ffffff12',
            fontSize: 12,
            color: '#7d879c',
          }}
        >
          <i style={{ width: 11, height: 11, borderRadius: '50%', background: '#ff5f57' }} />
          <i style={{ width: 11, height: 11, borderRadius: '50%', background: '#febc2e' }} />
          <i style={{ width: 11, height: 11, borderRadius: '50%', background: '#28c840' }} />
          <span style={{ marginLeft: 12 }}>agent — ~/startup-idea-final-v7</span>
          <span style={{ marginLeft: 'auto' }}>00:47</span>
        </div>
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: '16px 22px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            gap: 7,
            fontSize: 13,
            lineHeight: 1.5,
            overflow: 'hidden',
          }}
        >
          {last.map((l, i) => {
            const K = LINE_STYLE[l[1]];
            const typing = s === 1 && l[1] === 'user' && i === last.length - 1;
            const text = typing ? l[2].slice(0, Math.floor((tl - l[0]) / 55)) : l[2];
            return (
              <div
                key={firstIndex + i}
                style={{ display: 'flex', gap: 12, color: K.color, whiteSpace: 'pre-wrap' }}
              >
                <span style={{ width: 12, flexShrink: 0, color: K.pc }}>{K.p}</span>
                <span>
                  {text}
                  {typing && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 8,
                        height: 15,
                        marginLeft: 2,
                        verticalAlign: -2,
                        background: '#e6edf3',
                      }}
                    />
                  )}
                </span>
              </div>
            );
          })}
        </div>
        <div
          style={{
            height: 32,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            padding: '0 16px',
            borderTop: '1px solid #ffffff12',
            background: '#11151c',
            fontSize: 11,
            color: '#7d879c',
          }}
        >
          <span>model: frontier-xl</span>
          <span>
            auto-accept: <b style={{ fontWeight: 400, color: '#ffb454' }}>ON</b>
          </span>
          <span>
            tests: <b style={{ fontWeight: 400, color: '#ff6b6b' }}>none</b>
          </span>
          <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            tokens
            <span
              style={{ width: 130, height: 6, borderRadius: 3, background: '#ffffff14', overflow: 'hidden' }}
            >
              <span
                style={{
                  display: 'block',
                  height: '100%',
                  width: `${tok}%`,
                  background: tok > 10 ? '#7ee787' : tok > 3 ? '#ffb454' : '#ff6b6b',
                  transition: 'width .3s',
                }}
              />
            </span>
            <b
              style={{
                fontWeight: 400,
                minWidth: 30,
                color: tok > 10 ? '#7ee787' : tok > 3 ? '#ffb454' : '#ff6b6b',
              }}
            >
              {Math.round(tok)}%
            </b>
          </span>
        </div>
      </div>
      {/* The deal card */}
      <div
        data-story="deal"
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 620,
          transform: `translate(-50%, -50%) scale(${s === 3 ? 1 : s === 4 ? 1 + dark * 0.07 : 0.9})`,
          opacity: s === 3 || s === 4 ? 1 : 0,
          pointerEvents: s === 3 ? 'auto' : 'none',
          borderRadius: 26,
          willChange: 'transform',
          background: night ? '#1a1a1e' : '#ffffff',
          boxShadow:
            dark < 0.6
              ? '0 30px 80px #ff8fb866, 0 0 0 1px #ffffffcc'
              : '0 30px 90px #000000dd, 0 0 0 1px #ff4d5a66',
          transition:
            'opacity .6s ease, transform 1.2s cubic-bezier(.2,.8,.2,1), background .35s, box-shadow .5s',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(135deg, #fff2e2, #ffe4f2 50%, #e3f6ff)',
            opacity: night ? 0 : 1,
            transition: 'opacity .35s',
          }}
        />
        <div
          style={{
            position: 'relative',
            padding: '28px 32px 26px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            color: night ? '#e6e6ea' : '#3a2b4a',
            transition: 'color .35s',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div
              style={{
                position: 'relative',
                width: 72,
                height: 72,
                flexShrink: 0,
                borderRadius: '50%',
                background: mix('#ffd166', '#55555b', dark),
                boxShadow: `0 8px 22px ${dark < 0.5 ? '#ffb86b88' : '#00000000'}`,
                transition: 'background .8s',
              }}
            >
              <i
                style={{
                  position: 'absolute',
                  left: 21,
                  top: 26,
                  width: 8,
                  height: dark > 0.85 ? 3 : 10,
                  borderRadius: 4,
                  background: ec,
                  transition: 'height .3s',
                }}
              />
              <i
                style={{
                  position: 'absolute',
                  right: 21,
                  top: 26,
                  width: 8,
                  height: dark > 0.85 ? 3 : 10,
                  borderRadius: 4,
                  background: ec,
                  transition: 'height .3s',
                }}
              />
              <i
                style={{
                  position: 'absolute',
                  left: 22,
                  top: mouth.top,
                  width: 28,
                  height: mouth.h,
                  border: '3px solid',
                  borderColor: mouth.bc,
                  borderRadius: mouth.r,
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 2,
                  color: night ? '#ff5c66' : '#d63d82',
                }}
              >
                {head[0]}
              </span>
              <h2
                style={{
                  fontSize: 26,
                  lineHeight: 1.2,
                  fontWeight: 700,
                  letterSpacing: -0.4,
                  textWrap: 'balance',
                }}
              >
                {head[1]}
              </h2>
            </div>
          </div>
          {head[2] && <p style={{ fontSize: 16, lineHeight: 1.6 }}>{head[2]}</p>}
          {s === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {audit.map((a, i) => (
                <div
                  key={a.k}
                  data-audit={i}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '9px 12px',
                    borderRadius: 12,
                    background: night ? '#26262b' : '#ffffffcc',
                    opacity: a.shown ? 1 : 0,
                    transform: a.shown ? 'none' : 'translateX(-30px)',
                    transition:
                      'opacity .8s cubic-bezier(.2,.8,.2,1), transform .8s cubic-bezier(.2,.8,.2,1), background .35s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14 }}>
                    <span>{a.k}</span>
                    <b
                      style={{ fontWeight: 700, whiteSpace: 'nowrap', color: night ? '#ff6b74' : '#c2185b' }}
                    >
                      {a.v}
                    </b>
                  </div>
                  <span
                    style={{
                      fontFamily: 'var(--mono)',
                      fontSize: 11,
                      color: night ? '#b9b9c2' : '#5a4a6a',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {a.ev}
                  </span>
                </div>
              ))}
            </div>
          )}
          {s === 3 && (
            <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
              <button
                onClick={accept}
                style={{
                  flex: 1,
                  padding: 15,
                  borderRadius: 14,
                  fontSize: 16,
                  fontWeight: 700,
                  color: '#ffffff',
                  background: 'linear-gradient(90deg, #ff7eb6, #ffb86b)',
                  boxShadow: '0 8px 20px #ff8fb866',
                }}
              >
                Yes please!
              </button>
              <button
                onClick={decline}
                style={{
                  padding: '15px 20px',
                  borderRadius: 14,
                  fontSize: 15,
                  color: '#7a6a8a',
                  background: '#ffffffb3',
                  transform: `translate(${dodge[0]}px, ${dodge[1]}px)`,
                  transition: 'transform .25s cubic-bezier(.2,.8,.2,1.4)',
                }}
              >
                {v.declineText}
              </button>
            </div>
          )}
          {head[3] && <span style={{ fontSize: 11, opacity: 0.6 }}>{head[3]}</span>}
        </div>
      </div>
      <div
        data-story="vig"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 50%, #00000000 38%, #2a0006 100%)',
          opacity: s === 4 ? Math.min(1, dark * 1.1) : 0,
          transition: 'opacity .9s',
          pointerEvents: 'none',
        }}
      />
      <div
        data-story="flash"
        style={{ position: 'absolute', inset: 0, background: '#ff2d3a', opacity: 0, pointerEvents: 'none' }}
      />
      {s >= 5 && s <= 7 && (
        <>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse at 50% 50%, #40000a 0%, #0a0002 72%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'repeating-linear-gradient(#ffffff08 0 1px, transparent 1px 3px)',
            }}
          />
          <div
            data-story="verdict"
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 1100,
              transform: `translate(calc(-50% + ${gl.gx}px), calc(-50% + ${gl.gy}px))`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 20,
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 5, color: '#ff5c66' }}>{V[0]}</span>
            <div
              style={{
                position: 'relative',
                width: '100%',
                fontSize: 80,
                lineHeight: 1.05,
                fontWeight: 700,
                letterSpacing: -2,
                color: '#ff2d3a',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: gl.gc,
                  top: 0,
                  width: '100%',
                  color: '#00e5ff',
                  opacity: 0.5,
                }}
              >
                {V[1]}
              </span>
              <span style={{ position: 'relative' }}>{V[1]}</span>
            </div>
            <span style={{ fontSize: 21, lineHeight: 1.5, color: '#ffb3b8', maxWidth: 820 }}>{V[2]}</span>
          </div>
        </>
      )}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 46,
          transform: 'translateX(-50%)',
          width: 960,
          textAlign: 'center',
          fontSize: 21,
          lineHeight: 1.5,
          color: happy > 0.5 ? '#5a4a6a' : s === 0 ? '#ffffff' : '#dfe4f0',
          opacity: cap ? 1 : 0,
          transition: 'opacity .7s, color .8s',
          textWrap: 'balance',
          pointerEvents: 'none',
        }}
      >
        {cap}
      </div>
      <canvas
        ref={cv}
        width={1440}
        height={900}
        style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 900, pointerEvents: 'none' }}
      />
      <button
        onClick={(e) => {
          e.stopPropagation();
          end();
        }}
        style={{
          position: 'absolute',
          left: 40,
          top: 34,
          fontSize: 12,
          letterSpacing: 1,
          color: '#8a93ad',
          padding: '8px 14px',
          border: '1px solid #8a93ad55',
          borderRadius: 999,
          background: '#00000033',
        }}
      >
        Skip intro
      </button>
      <span
        style={{
          position: 'absolute',
          right: 40,
          bottom: 20,
          fontSize: 11,
          letterSpacing: 1,
          color: '#8a93ad',
          pointerEvents: 'none',
        }}
      >
        {s === 1 || s === 4 ? 'click to speed up' : ''}
      </span>
    </div>
  );
}
