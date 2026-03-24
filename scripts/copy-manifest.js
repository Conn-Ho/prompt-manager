import { copyFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

// Ensure dist directory exists
mkdirSync(resolve(projectRoot, 'dist'), { recursive: true });

// Copy manifest.json to dist
copyFileSync(
  resolve(projectRoot, 'src/manifest.json'),
  resolve(projectRoot, 'dist/manifest.json')
);

console.log('Manifest copied to dist/');