import { useEffect, useRef } from 'react';
import { clearFrame, composite, createFrame, createFx } from 'pixelfx';
import * as campfire from 'pixelfx/fx/fire/campfire';
import { RAMPS } from '../../world/pixelfx';
import { motionOff } from '../anim';

/** The title camp runs independently of the game clock. A still fire remains in reduced motion. */
export function Campfire({ motion }: { motion?: 'on' | 'off' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const frame = createFrame(canvas.width, canvas.height);
    const pixels = ctx.createImageData(frame.w, frame.h);
    const fire = createFx(campfire, {
      x: frame.w / 2,
      y: frame.h - 7,
      height: 22,
      light: 0.85,
      palette: RAMPS.fire,
      wood: RAMPS.wood,
      seed: 18,
    });
    fire.update(0.85);
    let raf = 0,
      last = 0;
    const draw = (now: number) => {
      if (!motionOff()) raf = requestAnimationFrame(draw);
      if (now - last < 1000 / 24 && last) return;
      fire.update(Math.min((now - last) / 1000, 0.1));
      last = now;
      clearFrame(frame);
      fire.draw(frame);
      composite(frame, pixels.data, null);
      ctx.putImageData(pixels, 0, 0);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = 0;
      draw(performance.now());
    };
    const pref = matchMedia('(prefers-reduced-motion: reduce)');
    pref.addEventListener('change', start);
    start();
    return () => {
      cancelAnimationFrame(raf);
      pref.removeEventListener('change', start);
    };
  }, [motion]);
  return <canvas className="title-fire" width={88} height={76} ref={ref} aria-hidden="true" />;
}
