import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const standaloneDir = path.join(root, '.next', 'standalone');
const staticSrc = path.join(root, '.next', 'static');
const staticDest = path.join(standaloneDir, '.next', 'static');
const publicSrc = path.join(root, 'public');
const publicDest = path.join(standaloneDir, 'public');

if (!fs.existsSync(standaloneDir)) {
  console.error('ERROR: .next/standalone not found. Run `npm run build` first.');
  process.exit(1);
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: true });
}

console.log('Copying .next/static -> .next/standalone/.next/static');
copyDir(staticSrc, staticDest);

console.log('Copying public -> .next/standalone/public');
copyDir(publicSrc, publicDest);

// Copy rebuilt native better-sqlite3 addon if present in root node_modules
const rootSqlite = path.join(root, 'node_modules', 'better-sqlite3');
const standaloneSqlite = path.join(standaloneDir, 'node_modules', 'better-sqlite3');
if (fs.existsSync(rootSqlite) && fs.existsSync(path.join(standaloneDir, 'node_modules'))) {
  console.log('Syncing better-sqlite3 native binary -> standalone/node_modules');
  copyDir(path.join(rootSqlite, 'build'), path.join(standaloneSqlite, 'build'));
}

// Strip any local runtime data/ from standalone bundle so fresh installs never leak private records
const bundledData = path.join(standaloneDir, 'data');
if (fs.existsSync(bundledData)) {
  fs.rmSync(bundledData, { recursive: true, force: true });
}

console.log('Standalone bundle ready for Electron packaging!');
