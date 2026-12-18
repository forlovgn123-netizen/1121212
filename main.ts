import { cpSync, mkdirSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(output, { recursive: true });
if (readdirSync(output).length) throw new Error('Output directory must be empty.');
for (const name of ['game', 'screenshots']) cpSync(join(root, name), join(output, name), { recursive: true });
const screenshots = readdirSync(join(output, 'screenshots'));
if (screenshots.length !== 4) throw new Error('Exactly four real game screenshots expected.');
const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(output, 'dossier.json'), dossier);
if (statSync(join(output, 'dossier.json')).size > 1572864) throw new Error('Dossier exceeds cap.');
console.log('SOLSTICE: built game, four screenshots and dossier.');
