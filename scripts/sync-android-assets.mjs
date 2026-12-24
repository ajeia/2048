import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(rootDir, 'app', 'src', 'main', 'assets');

if (!fs.existsSync(distDir)) {
  console.error('dist/ not found. Run "npm run build" first.');
  process.exit(1);
}

fs.rmSync(assetsDir, { recursive: true, force: true });
fs.mkdirSync(assetsDir, { recursive: true });
fs.cpSync(distDir, assetsDir, { recursive: true, force: true });

console.log(`Synced dist/ -> ${path.relative(rootDir, assetsDir)}/`);
