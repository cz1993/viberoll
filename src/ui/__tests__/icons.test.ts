import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as ENGINE from '../../engine';
import paths from '../icon-paths.json';

const NAMES = new Set(Object.keys(paths as Record<string, string>));

/** Every `icon` string anywhere in the engine's exported content tables. */
function contentIcons(): { where: string; name: string }[] {
  const out: { where: string; name: string }[] = [];
  const seen = new Set<unknown>();
  const walk = (where: string, v: unknown, depth: number) => {
    if (depth > 6 || !v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (k === 'icon' && typeof x === 'string') out.push({ where: `${where}.${k}`, name: x });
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
