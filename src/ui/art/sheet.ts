import { columns, inventory, rows } from './catalog';
import { early } from './early';
import { late } from './late';
import { models } from './models';
import { relics } from './relics';
import { paint, SIDE } from './pixels';

const items = { ...early, ...late };

export function drawInventory() {
  const width = columns * SIDE,
    height = rows * SIDE;
  const data = new Uint8Array(width * height * 4);
  inventory.forEach((name, cell) => {
    const [kind, id] = name.split('-');
    const draw = (kind === 'item' ? items : kind === 'model' ? models : relics)[id];
    if (!draw) throw Error('No artwork for ' + name);
    const x = (cell % columns) * SIDE,
      y = Math.floor(cell / columns) * SIDE;
    paint(draw).forEach((color, index) => {
      if (!color) return;
      const at = ((y + Math.floor(index / SIDE)) * width + x + (index % SIDE)) * 4;
      const rgb = Number.parseInt(color.slice(1), 16);
      data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], at);
    });
  });
  return { width, height, data };
}
