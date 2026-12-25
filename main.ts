// Neon Harbor — Festival of Lights: hand-in program (Node 22, stdlib only).
//
// The playable game lives beside this file in game/ (index.html plus the ES
// modules under game/src/, no libraries, no network). This program's only
// job is delivery: mirror game/ and screenshots/ into the output directory
// and ask the vendored make.fun library to summarise that delivery as
// dossier.json, the document the judge reads.
//
// Where the output goes:
//   - in the grader's container: /output
//   - anywhere else: whatever MAKEFUN_OUTPUT_DIR points at, e.g.
//       mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
//
// Determinism note: nothing here reads the clock or a random source, and
// directory walks are sorted before use, so two runs over the same repo
// produce byte-identical output trees.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** Directory this file sits in; every input path is anchored here. */
const repoRoot = fileURLToPath(new URL('.', import.meta.url));

/**
 * The caps this competition's gate enforces (competition.yaml / RULES.txt):
 * dossier source text capped at 160 KiB, at most four screenshots of at
 * most 256 KiB each, and game/ held to 993 entries / 48 MiB total with no
 * single path longer than 1000 UTF-8 bytes. Passing the same numbers to
 * buildDossier keeps the dossier we write identical to the one the scorer
 * recomputes from the delivered files.
 */
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

/** Output root: the grader's /output, or a local stand-in for dry runs. */
function outputRoot(): string {
  const override = process.env.MAKEFUN_OUTPUT_DIR;
  return override !== undefined && override !== '' ? override : '/output';
}

/**
 * Mirror one repo folder into the output tree. A missing source folder is
 * a hard error with the folder named, because silently delivering half an
 * entry would only fail later, inside the dossier step, with a vaguer
 * message.
 */
function mirrorFolder(name: 'game' | 'screenshots', out: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from) || !statSync(from).isDirectory()) {
    throw new Error(`neon-harbor hand-in: ${name}/ is missing beside main.ts`);
  }
  cpSync(from, join(out, name), { recursive: true });
}

/**
 * Screenshot file names in delivery order (sorted, dotfiles ignored). The
 * first name is the cover the judge sees large, so logging the order makes
 * a misnamed cover obvious in a local run.
 */
function screenshotNames(): string[] {
  return readdirSync(join(repoRoot, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .sort();
}

/** Fail early, in plain words, if the game's entry page is not in place. */
function checkEntryPage(): void {
  const page = join(repoRoot, 'game', 'index.html');
  if (!existsSync(page) || !statSync(page).isFile()) {
    throw new Error('neon-harbor hand-in: game/index.html is missing');
  }
}

/**
 * Deliver the entry: copy the two folders, then write dossier.json from
 * the copied tree (never from the repo directly, so what is summarised is
 * exactly what was delivered). Returns the dossier size in bytes.
 */
function handIn(out: string): number {
  checkEntryPage();
  const shotCount = screenshotNames().length;
  if (shotCount < 3 || shotCount > 4) {
    throw new Error(`neon-harbor hand-in: screenshots/ holds ${shotCount} image(s), the gate wants 3 or 4`);
  }
  mkdirSync(out, { recursive: true });
  mirrorFolder('game', out);
  mirrorFolder('screenshots', out);
  const dossier = buildDossier(out, GATE_CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
  return Buffer.byteLength(dossier);
}

const out = outputRoot();
try {
  const shots = screenshotNames();
  const dossierBytes = handIn(out);
  console.log(`neon-harbor: delivered game/ + ${shots.length} screenshot(s) [${shots.join(', ')}] to ${out}`);
  console.log(`neon-harbor: dossier.json written (${dossierBytes} bytes)`);
} catch (err) {
  // A DossierError means the delivered tree breaks a gate rule; its message
  // already names the path and the cap, so surface it as-is and exit 1.
  // Anything else is a bug or an IO failure and should crash loudly.
  if (!(err instanceof DossierError)) throw err;
  console.error(`neon-harbor: dossier refused: ${err.message}`);
  process.exitCode = 1;
}
