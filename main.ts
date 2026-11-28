// Gobble Run — the hand-in program for make.fun's turkey-run-game-01.
// Node 22, standard library only. The game itself is plain static files
// under game/ (game/index.html plus its modules, no build step, no network),
// and the screenshots in screenshots/ are real renders of that game.
//
// This program copies both folders into the output directory the grader
// gives it (/output, or MAKEFUN_OUTPUT_DIR anywhere else) and writes
// dossier.json there with the kit's buildDossier, so the judge can read the
// game from one file. It does nothing else: no network, no secrets, no
// reading outside this repository.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(name) {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) return 0;
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  return 1;
}

mkdirSync(outputDir, { recursive: true });
const copiedGame = copyTree('game');
const copiedShots = copyTree('screenshots');
if (!copiedGame) throw new Error('game/ is missing from the repository');

// The scorer's own caps, from its gate.json: only text_max_bytes shapes the
// bytes; the rest refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files in all, or a path under game/ over 1000 bytes).
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Sanity check before reporting success: the dossier must be readable JSON
// and the screenshots must actually be there (the gate refuses an entry
// whose screenshots/ folder is empty).
const shots = existsSync(join(outputDir, 'screenshots'))
  ? readdirSync(join(outputDir, 'screenshots')).filter((name) => !name.startsWith('.'))
  : [];
if (shots.length === 0) throw new Error('screenshots/ is empty: take the screenshots first');
JSON.parse(readFileSync(join(outputDir, 'dossier.json'), 'utf8'));

console.log(
  `Gobble Run handed in: game/ ${copiedGame ? 'copied' : 'missing'}, `
  + `${shots.length} screenshot(s) copied, dossier.json written (${dossier.length} bytes).`,
);
