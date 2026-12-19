import { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { DEFAULT_WISH } from '../game/copy';
import { useGame } from '../game/store';
import { Icon } from './Icon';
import { Campfire } from './art/Campfire';
import { Fox, Traveller } from './art/Companions';
import { Wordmark } from './art/Wordmark';

const wishes = [
  DEFAULT_WISH,
  'build a little universe',
  'teach the stars to sing',
  'invent the wheel',
  'make a game that plays itself',
];
type Menu = 'wish' | 'guide';

function MenuDialog({ menu, close }: { menu: Menu; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const typed = useGame((s) => s.typed);
  const { setWish, submitBoot } = useGame.getState();
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector('input')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="start-dialog"
      aria-labelledby="menu-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="menu-sheet">
        <button className="close-x" aria-label="Close" onClick={close}>
          <Icon name="close" size={24} />
        </button>
        <div className="menu-emblem">
          <Fox />
        </div>
        {menu === 'wish' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitBoot();
            }}
          >
            <h2 id="menu-title">Make a wish</h2>
            <p>What should Ember build? Your first prompt gives this world its name.</p>
            <label className="wish-field">
              <Icon name="terminal" size={24} />
              <input
                aria-label="Your first prompt"
                autoComplete="off"
                maxLength={30}
                value={typed}
                placeholder={DEFAULT_WISH}
                onChange={(e) => setWish(e.target.value)}
              />
              <button
                type="button"
                title="Try another wish"
                aria-label="Try another wish"
                onClick={() => {
                  setWish(wishes[(wishes.indexOf(typed || DEFAULT_WISH) + 1) % wishes.length]);
                  ref.current?.querySelector('input')?.focus();
                }}
              >
                <Icon name="shuffle" size={22} />
              </button>
            </label>
            <button className="sun-button" type="submit">
              Begin <Icon name="arrow-right" size={24} />
            </button>
          </form>
        ) : (
          <>
            <h2 id="menu-title">How to play</h2>
            <ul>
              <li>
                <Icon name="terminal" />
                <p>
                  <b>Prompt</b> your squad to roll for discoveries. Each roll costs tokens.
                </p>
              </li>
              <li>
                <Icon name="card" />
                <p>
                  <b>Reveal</b> the cards that pass the verifier. Collect them to build your world.
                </p>
              </li>
              <li>
                <Icon name="fire" />
                <p>
                  <b>Stoke</b> the fire for more tokens. Find artifacts to unlock sets and upgrades.
                </p>
              </li>
            </ul>
            <p>
              Use <kbd>Space</kbd> to prompt or advance a reveal. <kbd>Esc</kbd> closes a panel.
            </p>
            <button className="sun-button" onClick={close}>
              Got it
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}

export function Boot({ motion }: { motion?: 'on' | 'off' }) {
  const fade = useGame((s) => s.bootFade);
  const waking = useGame((s) => s.phase === 'waking');
  const sound = useGame((s) => s.sound);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [motionPref, setMotionPref] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduced = motion ? motion === 'off' : motionPref;
  const { toggleSound, toggleMotion, replayStory } = useGame.getState();
  const open = (type: Menu) => {
    sfx('blip');
    setMenu(type);
  };
  useEffect(() => {
    const pref = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setMotionPref(pref.matches);
    const key = (e: KeyboardEvent) => {
      if (menu || waking || e.repeat || e.target !== document.body) return;
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        open('wish');
      }
    };
    pref.addEventListener('change', update);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      pref.removeEventListener('change', update);
    };
  }, [menu, waking]);
  return (
    <main className="stage title-screen" data-motion={motion} data-waking={waking} data-fade={fade}>
      <div className="valley" aria-hidden="true">
        <span className="meteor" />
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            className="star-glint"
            style={{
              left: ((i * 37 + 4) % 99) + '%',
              top: ((i * 17 + 2) % 32) + '%',
              animationDelay: -(i * 0.73) + 's',
            }}
          />
        ))}
        {Array.from({ length: 26 }, (_, i) => (
          <i
            key={'f' + i}
            className="firefly"
            style={{
              left: ((i * 29 + 3) % 100) + '%',
              top: 65 + ((i * 11) % 32) + '%',
              animationDelay: -(i * 0.65) + 's',
              animationDuration: 4 + (i % 7) + 's',
            }}
          />
        ))}
      </div>
      <div className="title-group">
        <h1>
          <Wordmark />
        </h1>
        <i className="title-star left-star" />
        <i className="title-star right-star" />
      </div>
      <div className="camp-party" aria-hidden="true">
        <div className="firelight" />
        <Traveller />
        <Campfire motion={motion} />
        <Fox />
      </div>
      <div className="title-controls">
        <button
          className="menu-icon"
          onClick={toggleSound}
          aria-label={sound ? 'Mute' : 'Unmute'}
          title={sound ? 'Sound on' : 'Sound off'}
        >
          <Icon name={sound ? 'volume-3' : 'volume-x'} size={24} />
        </button>
        <button
          className="menu-icon"
          aria-label="Reduce motion"
          aria-pressed={reduced}
          onClick={toggleMotion}
          title={reduced ? 'Restore full motion' : 'Reduce motion'}
        >
          <Icon name={reduced ? 'zap-off' : 'zap'} size={23} />
        </button>
      </div>
      <nav className="title-menu" aria-label="Game menu">
        <button className="sun-button start-button" disabled={waking} onClick={() => open('wish')}>
          <span className="play-glyph" />
          Start Game
        </button>
        <button
          className="menu-link prologue"
          disabled={waking}
          onClick={() => {
            sfx('press');
            replayStory();
          }}
        >
          <Icon name="book-open" size={23} />
          Prologue
        </button>
        <button className="menu-link guide" disabled={waking} onClick={() => open('guide')}>
          <Icon name="gamepad" size={25} />
          How to play
        </button>
      </nav>
      {menu && !waking && <MenuDialog menu={menu} close={() => setMenu(null)} />}
    </main>
  );
}
