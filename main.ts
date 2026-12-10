// Entrypoint for packaging "When the Mountain Calls".
// The judging sandbox runs this from the repo root with no network:
// check the inputs, copy game/ and screenshots/ as-is, then write the
// vendored library's dossier.json beside the copies. Nothing here
// reads a clock or rolls dice, and listings are sorted before use,
// so two runs over the same tree produce identical bytes.

import {
  accessSync,
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// Screenshot formats we are willing to ship.
const PICTURE_SUFFIXES = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const FEWEST_PICTURES = 3;
const MOST_PICTURES = 4;

// The script sits at the repo root; anchor lookups to its own folder
// rather than trusting the working directory it was launched from.
const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameFolder = join(repoRoot, 'game');
const shotsFolder = join(repoRoot, 'screenshots');

// A tiny failure helper: every validation problem should read like a
// sentence a human can act on, not like a stack of errno codes.
function complain(message: string): never {
  throw new Error(`packaging stopped: ${message}`);
}

// True when `folder` exists (creating it if needed) and we may write
// inside it. Used only for probing the conventional /output mount.
function folderIsWritable(folder: string): boolean {
  try {
    mkdirSync(folder, { recursive: true });
    accessSync(folder, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

// Decide where the packaged result goes, in the order the kit
// convention expects: an explicit argument wins, then the usual
// environment variables, then a writable /output, and finally a
// plain out/ folder inside the repo for local runs.
function pickOutputFolder(argv: string[], env: NodeJS.ProcessEnv): string {
  const fromArgument = argv[2]?.trim();
  if (fromArgument) return resolve(fromArgument);

  const fromEnvironment = (env.OUTPUT_DIR ?? env.OUTPUT ?? '').trim();
  if (fromEnvironment) return resolve(fromEnvironment);

  if (folderIsWritable('/output')) return '/output';

  return join(repoRoot, 'out');
}

// Refuse output locations that would eat the source material, since
// the packager clears its own previous output before copying.
function guardOutputFolder(outputFolder: string): void {
  const inside = (parent: string, child: string): boolean =>
    child === parent || child.startsWith(parent + sep);

  if (inside(gameFolder, outputFolder) || inside(shotsFolder, outputFolder)) {
    complain(`output folder ${outputFolder} sits inside the source tree`);
  }
  if (outputFolder === repoRoot) {
    complain('output folder must not be the repository root itself');
  }
}

// List every regular file under `folder`, as paths relative to it,
// in sorted order. Sorting is what makes copy order (and therefore
// any order-sensitive downstream step) identical between runs.
function listFilesSorted(folder: string): string[] {
  const found: string[] = [];

  const walk = (current: string): void => {
    const entries = readdirSync(current, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const fullPath = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        found.push(relative(folder, fullPath));
      } else {
        // Symlinks and friends have no place in a shipped game tree;
        // following them could smuggle in files from outside the repo.
        complain(`unsupported entry in source tree: ${fullPath}`);
      }
    }
  };

  walk(folder);
  return found.sort();
}

// Check the two inputs before copying anything, so a broken repo
// fails fast and leaves no half-written output behind.
function checkInputs(): string[] {
  const entryPage = join(gameFolder, 'index.html');
  if (!existsSync(entryPage) || !statSync(entryPage).isFile()) {
    complain('game/index.html is missing');
  }
  if (statSync(entryPage).size === 0) {
    complain('game/index.html is empty');
  }
  if (!existsSync(shotsFolder) || !statSync(shotsFolder).isDirectory()) {
    complain('screenshots/ folder is missing');
  }

  const pictures = readdirSync(shotsFolder)
    .filter((name) => PICTURE_SUFFIXES.has(extname(name).toLowerCase()))
    .sort();
  if (pictures.length < FEWEST_PICTURES || pictures.length > MOST_PICTURES) {
    complain(
      `expected ${FEWEST_PICTURES}-${MOST_PICTURES} screenshots, found ${pictures.length}`,
    );
  }
  for (const name of pictures) {
    if (statSync(join(shotsFolder, name)).size === 0) {
      complain(`screenshot ${name} is empty`);
    }
  }
  return pictures;
}

// Copy one tree byte for byte. copyFileSync moves the raw bytes and
// nothing else -- no newline translation, no re-encoding -- which is
// exactly what a static game folder needs.
function copyTree(sourceFolder: string, targetFolder: string): number {
  const files = listFilesSorted(sourceFolder);
  for (const relativePath of files) {
    const destination = join(targetFolder, relativePath);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(sourceFolder, relativePath), destination);
  }
  return files.length;
}

// Remove only the pieces this packager owns, so a re-run cannot
// leave stale files beside fresh ones; anything else stays put.
function clearPreviousOutput(outputFolder: string): void {
  for (const owned of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(outputFolder, owned), { recursive: true, force: true });
  }
}

function packageGame(): void {
  const pictures = checkInputs();
  const outputFolder = pickOutputFolder(process.argv, process.env);
  guardOutputFolder(outputFolder);

  mkdirSync(outputFolder, { recursive: true });
  clearPreviousOutput(outputFolder);

  const gameFileCount = copyTree(gameFolder, join(outputFolder, 'game'));
  const shotFileCount = copyTree(shotsFolder, join(outputFolder, 'screenshots'));

  // Hand the vendored builder the repo root plus explicit caps: room
  // for every source file in full, four stills, half a megabyte each.
  const dossierBytes = buildDossier(repoRoot, {
    text_max_bytes: 131072,
    screenshots: { max: MOST_PICTURES, max_bytes: 524288 },
  });
  if (dossierBytes.length === 0) {
    complain('the dossier builder returned no bytes');
  }
  writeFileSync(join(outputFolder, 'dossier.json'), dossierBytes);

  // A short, stable summary for whoever reads the sandbox log. No
  // timestamps: the log line, like the output, stays reproducible.
  console.log(
    `packaged ${gameFileCount} game files, ${shotFileCount} screenshot files ` +
      `(${pictures.length} pictures), dossier.json ${dossierBytes.length} bytes ` +
      `-> ${outputFolder}`,
  );
}

try {
  packageGame();
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(detail);
  process.exitCode = 1;
}
