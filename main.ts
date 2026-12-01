// EMBERGARDEN entrypoint (Node 22, standard library only): hands the game in.
// Copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly instead of shipping a dossier with missing or empty shots:
// the judge scores the game from its screenshots, so a silent empty
// screenshots/ would waste the whole entry.
const shotsDir = join(here, 'screenshots');
if (!existsSync(shotsDir)) {
  console.error('main.ts: screenshots/ is missing — nothing to show the judge');
  process.exit(1);
}
const shots = readdirSync(shotsDir).filter((f) => /\.(png|jpe?g)$/i.test(f));
if (shots.length === 0) {
  console.error('main.ts: screenshots/ has no PNG/JPEG files');
  process.exit(1);
}
for (const shot of shots) {
  const size = statSync(join(shotsDir, shot)).size;
  if (size === 0) {
    console.error(`main.ts: screenshot ${shot} is empty (0 bytes)`);
    process.exit(1);
  }
  if (size > 262144) {
    console.error(`main.ts: screenshot ${shot} is ${size} bytes, over the 256 KiB cap`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// The scorer's caps for this bounty (RULES.txt, The gate): dossier text at
// most 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most 993
// files and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
