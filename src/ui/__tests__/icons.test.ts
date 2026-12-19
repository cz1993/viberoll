import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as ENGINE from '../../engine';
import paths from '../icon-paths.json';

const NAMES = new Set(Object.keys(paths as Record<string, string>));
const isGlyph = (v: unknown): v is string => typeof v === 'string' && !v.startsWith('el:');

/** Every `icon` / `art` string anywhere in the engine's exported content tables. */
function contentIcons(): { where: string; name: string }[] {
  const out: { where: string; name: string }[] = [];
  const seen = new Set<unknown>();
  const walk = (where: string, v: unknown, depth: number) => {
    if (depth > 6 || !v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if ((k === 'icon' || k === 'art') && isGlyph(x)) out.push({ where: `${where}.${k}`, name: x });
      else walk(`${where}.${k}`, x, depth + 1);
    }
  };
  for (const [k, v] of Object.entries(ENGINE)) if (typeof v !== 'function') walk(k, v, 0);
  return out;
}

/** Literal icon names in the client source: `<Icon name="x"`, `icon: 'x'`, `name={cond ? 'x' : 'y'}`. */
function sourceIcons(): { where: string; name: string }[] {
  const out: { where: string; name: string }[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f) && !/__tests__/.test(p)) {
        const src = readFileSync(p, 'utf8');
        for (const m of src.matchAll(/<Icon\b[^>]*?\bname=(?:"([a-z0-9-]+)"|\{([^}]*)\})/g)) {
          if (m[1]) out.push({ where: p, name: m[1] });
          else for (const q of m[2].matchAll(/'([a-z][a-z0-9-]+)'/g)) out.push({ where: p, name: q[1] });
        }
        for (const m of src.matchAll(/\bicon:\s*'([a-z][a-z0-9-]+)'/g)) out.push({ where: p, name: m[1] });
      }
    }
  };
  walk(join(__dirname, '..'));
  walk(join(__dirname, '..', '..', 'game'));
  return out;
}

describe('icon names', () => {
  it('every icon the content tables name exists in icon-paths.json', () => {
    const missing = contentIcons().filter((x) => !NAMES.has(x.name));
    expect(missing.map((x) => `${x.where}: ${x.name}`)).toEqual([]);
  });
  it('every literal icon name in the client exists in icon-paths.json', () => {
    const found = sourceIcons();
    expect(found.length).toBeGreaterThan(20);
    const missing = found.filter((x) => !NAMES.has(x.name));
    expect([...new Set(missing.map((x) => `${x.where.replace(/.*\/src\//, '')}: ${x.name}`))]).toEqual([]);
  });
});

// Shared glyphs are allowed only for these continuations of the same craft or idea.
const LINEAGES = [
  ['charcoal', 'coke'], // carbon fuel
  ['ember', 'furnace'], // controlled heat
  ['torch', 'gaslight'], // carried flame → piped light
  ['ochre', 'fresco'], // pigment painting
  ['syntax', 'translator'], // language structure
  ['pottery', 'porcelain'], // fired vessels
  ['kiln', 'blast'], // high-temperature furnaces
  ['glyph', 'papyrus'], // written script
  ['library', 'worldwiki'], // collected knowledge
];

describe('artifact identity', () => {
  it.each([0, 1, 2, 3])('has a different glyph for every artifact in age %i', (age) => {
    const nodes = ENGINE.NODES.filter((n) => n.age === age);
    expect(new Set(nodes.map((n) => n.art)).size).toBe(nodes.length);
  });
  it('shares glyphs across ages only within documented lineages', () => {
    const groups = new Map<string, string[]>();
    for (const n of ENGINE.NODES) groups.set(n.art, [...(groups.get(n.art) ?? []), n.id]);
    const shared = [...groups.values()].filter((ids) => ids.length > 1);
    expect(shared).toEqual(LINEAGES);
    // Different names must not hide identical path data either.
    const glyphs = ENGINE.NODES.filter((n) => isGlyph(n.art));
    for (const n of glyphs)
      for (const other of glyphs)
        if (n.art !== other.art)
          expect(paths[n.art as keyof typeof paths]).not.toBe(paths[other.art as keyof typeof paths]);
  });
  it('gives every anachronism an exclusive original glyph', () => {
    const arts = ENGINE.RELICS.map((r) => r.art);
    expect(new Set(arts).size).toBe(8);
    for (const relic of ENGINE.RELICS) {
      expect(relic.art).toBe(`relic-${relic.id}`);
      expect(ENGINE.NODES.some((n) => n.art === relic.art)).toBe(false);
      const path = paths[relic.art as keyof typeof paths];
      expect(path).toMatch(/^(M\d+ \d+h\d+v\d+h-\d+z ?)+$/);
      for (const value of path.match(/\d+/g)!) expect(Number(value) % 2).toBe(0);
      expect(Object.entries(paths).filter(([, d]) => d === path)).toHaveLength(1);
    }
  });
});
