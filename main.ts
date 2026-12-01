import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageArcadeEntry(srcRoot: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  cpSync(join(srcRoot, 'game'), join(destDir, 'game'), { recursive: true });

  const destShots = join(destDir, 'screenshots');
  mkdirSync(destShots, { recursive: true });
  const srcShots = join(srcRoot, 'screenshots');
  if (existsSync(srcShots)) {
    cpSync(srcShots, destShots, { recursive: true });
  }

  try {
    const dossierJson = buildDossier(destDir, GATE_CAPS);
    writeFileSync(join(destDir, 'dossier.json'), dossierJson);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Rokkaku dossier validation failed: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageArcadeEntry(rootDir, outputDir);
