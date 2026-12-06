// The Clockmaker's Attic — the hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and no
// network request). This program hands it in: it copies game/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Serve it locally with any static server over game/, then open index.html.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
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
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of the handed-in tree, one line each.
 * buildDossier stops at its first; this lists them all so one run shows the
 * whole picture. It reads only directory listings and each screenshot's
 * first 8 bytes.
 */
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  const entriesOf = (path: string, shown: string): { name: string; dir: boolean }[] => {
    try {
      return readdirSync(path, { withFileTypes: true }).map((e) => ({ name: e.name, dir: e.isDirectory() }));
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // game/: plain files and directories only, within the caps.
  const gameDir = join(dir, 'game');
  const game = entriesOf(gameDir, 'game/');
  if (game.length > 0) {
    let count = 0;
    let bytes = 0;
    let indexBytes = -1;
    const walk = (rel: string): void => {
      for (const e of entriesOf(join(gameDir, rel), `game/${rel}`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
          found.push(`dossier cap: game/${path} is a path of ${n(Buffer.byteLength(path))} bytes (max ${n(caps.game_path_max_bytes)})`);
        }
        count += 1;
        const full = join(gameDir, path);
        if (e.dir) walk(path);
        else if (lstatSync(full).isFile()) {
          const size = lstatSync(full).size;
          bytes += size;
          if (path === 'index.html') indexBytes = size;
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    };
    walk('');
    if (count > caps.game_max_files) found.push(`dossier cap: game/ has ${n(count)} files and directories (max ${n(caps.game_max_files)})`);
    if (bytes > caps.game_max_bytes) found.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max ${n(caps.game_max_bytes)})`);
    if (indexBytes === -1) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (indexBytes > 1048576) found.push(`dossier cap: game/index.html is ${n(indexBytes)} bytes (max 1,048,576)`);
  }

  // screenshots/: 3 or 4 PNG or JPEG files, each within its cap.
  const shotsDir = join(dir, 'screenshots');
  const shots = entriesOf(shotsDir, 'screenshots/').filter((e) => !e.dir && !e.name.startsWith('.'));
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max 4)`);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const shot of shots) {
    const size = lstatSync(join(shotsDir, shot.name)).size;
    if (size > 262144) found.push(`dossier cap: screenshots/${shot.name} is ${n(size)} bytes (max 262,144)`);
    const head = Buffer.alloc(8);
    const fd = openSync(join(shotsDir, shot.name), 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${shot.name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}
