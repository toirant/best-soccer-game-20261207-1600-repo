// Sunset Strikers — the hand-in program for best-soccer-game-20261207-1600.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's vendor/makefun-game.ts. Standard library only; no network.
// Run locally with: MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(import.meta.dirname ?? '.');

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) return resolve(fromEnv);
  return '/output';
}

function copyTree(sourceDir: string, destDir: string, label: string): void {
  if (!existsSync(sourceDir)) {
    throw new Error(`main.ts: ${label} is missing: expected ${sourceDir} in the repository`);
  }
  mkdirSync(destDir, { recursive: true });
  cpSync(sourceDir, destDir, { recursive: true, force: true });
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    n += statSync(full).isDirectory() ? countFiles(full) : 1;
  }
  return n;
}

function main(): void {
  const out = outputDir();
  mkdirSync(out, { recursive: true });

  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');

  copyTree(gameDir, join(out, 'game'), 'game/');
  copyTree(shotsDir, join(out, 'screenshots'), 'screenshots/');

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);

  const shotFiles = ['1-cover.jpg', '2-play.jpg', '3-goal.jpg', '4-end.jpg']
    .filter((name) => existsSync(join(out, 'screenshots', name)));
  const indexBytes = readFileSync(join(out, 'game', 'index.html')).length;
  const gameFiles = countFiles(join(out, 'game'));
  process.stdout.write(
    `Sunset Strikers: handed in game/index.html (${indexBytes} bytes, ${gameFiles} game files), ` +
      `${shotFiles.length} screenshots, dossier.json (${dossier.length} bytes) -> ${out}\n`,
  );
}

main();
