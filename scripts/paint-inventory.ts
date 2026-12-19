import { writeFileSync } from 'node:fs';
import { encode } from 'fast-png';
import { drawInventory } from '../src/ui/art/sheet';

const sheet = drawInventory();
writeFileSync(new URL('../src/ui/art/inventory.png', import.meta.url), encode(sheet));
