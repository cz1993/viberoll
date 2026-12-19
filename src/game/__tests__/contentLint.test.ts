import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BANNED, lintContent } from '../contentLint';

/** UI source files whose string literals may not use the retired nouns (icon names and data attributes aside). */
function uiStrings(): { file: string; text: string }[] {
  const root = join(__dirname, '..', '..', 'ui');
  const out: { file: string; text: string }[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f) && !/__tests__/.test(p)) {
        // Strip comments first (apostrophes in prose would open a fake string), then read single-line literals
        // with their interpolations removed.
        const src = readFileSync(p, 'utf8')
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/^\s*\/\/.*$/gm, '')
          .replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
        for (const m of src.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) {
          const s = m[2].replace(/\$\{[^}]*\}/g, '');
          if (/^[a-z-]+$/.test(s)) continue; // icon names, class names, ids
          if (/\$\{|=>|\(\s*$/.test(s)) continue; // a code fragment caught between nested template quotes
          if (/data-|querySelector|text\/|\[data/.test(s)) continue;
          out.push({ file: p.replace(root, 'ui'), text: s });
        }
      }
    }
  };
  walk(root);
  return out;
}

describe('content lint', () => {
  it('the engine content and the client copy use the game’s nouns (hallucination, model)', () => {
    const blocking = lintContent().filter((x) => x.blocking);
    expect(blocking.map((x) => `${x.where}: ${x.text}`)).toEqual([]);
  });
  it('player-facing UI strings use the game’s nouns too', () => {
    const bad = uiStrings().filter((s) => BANNED.test(s.text) && !/^[A-Za-z]+ [a-z]+$/.test(s.text));
    expect(bad.map((x) => `${x.file}: ${x.text}`)).toEqual([]);
  });
});
