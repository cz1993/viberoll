import { useEffect } from 'react';
import { FOG_H, FOG_W, worldFx, type Layer } from './worldFx';

/** One of the world's canvases, registered with the animation loop while mounted. */
export function WorldCanvas({ layer }: { layer: Layer }) {
  useEffect(() => {
    worldFx.acquire();
    return () => worldFx.release();
  }, []);
  const fog = layer === 'fog';
  return (
    <canvas
      ref={(el) => worldFx.attach(layer, el)}
      data-layer={layer}
      width={fog ? FOG_W : 1440}
      height={fog ? FOG_H : 900}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 1440,
        height: fog ? 904 : 900,
        imageRendering: fog ? 'pixelated' : undefined,
        pointerEvents: 'none',
      }}
    />
  );
}
