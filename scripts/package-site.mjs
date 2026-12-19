// The profile installs a static release without pulling the game's React version into its own build.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const { version, homepage, repository } = JSON.parse(readFileSync('package.json', 'utf8'));
const manifest = { name: 'viberoll-web', version, private: true, homepage, repository, files: ['site'] };
writeFileSync('dist/package.json', JSON.stringify(manifest, null, 2) + '\n');
execFileSync('npm', ['pack', '--ignore-scripts'], { cwd: 'dist', stdio: 'inherit' });
