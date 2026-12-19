import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decode } from 'fast-png';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AGENTS, APPRENTICE, NODES, RELICS } from '../../engine';
import { Icon } from '../Icon';
import { inventory } from '../art/catalog';
import { early } from '../art/early';
import { late } from '../art/late';
import { models } from '../art/models';
import { paint } from '../art/pixels';
import { relics } from '../art/relics';
import { drawInventory } from '../art/sheet';

describe('inventory illustrations', () => {
  it('covers every artifact, model, empty squad slot and relic with distinct painted pixels', () => {
    const items = { ...early, ...late };
    expect(Object.keys(items).sort()).toEqual(NODES.map((n) => n.id).sort());
    expect(Object.keys(models).sort()).toEqual([...AGENTS, APPRENTICE].map((a) => a.id).sort());
    expect(Object.keys(relics).sort()).toEqual(RELICS.map((r) => r.id).sort());
    const images = new Set<string>();
    for (const [id, draw] of [
      ...Object.entries(items),
      ...Object.entries(models),
      ...Object.entries(relics),
    ]) {
      const pixels = paint(draw);
      expect(pixels.filter(Boolean).length, id).toBeGreaterThan(50);
      expect(new Set(pixels.filter(Boolean)).size, id).toBeGreaterThanOrEqual(3);
      const key = pixels.join(',');
      expect(images.has(key), id).toBe(false);
      images.add(key);
    }
    expect(images.size).toBe(inventory.length);
    expect(new Set(inventory).size).toBe(inventory.length);
    for (const name of inventory)
      expect(renderToStaticMarkup(<Icon name={name} />)).toContain(`data-art="${name}"`);
  });
  it('ships the same illustrations and order as the source artwork', () => {
    const png = decode(readFileSync(join(__dirname, '../art/inventory.png')));
    const expected = drawInventory();
    expect([png.width, png.height]).toEqual([expected.width, expected.height]);
    expect(Buffer.from(png.data.buffer).equals(Buffer.from(expected.data)), 'Run pnpm art:build').toBe(true);
  });
});
