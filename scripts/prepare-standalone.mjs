import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const rootPkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const standaloneDir = path.join(root, '.next', 'standalone');
const staticSrc = path.join(root, '.next', 'static');
const staticDest = path.join(standaloneDir, '.next', 'static');
const publicSrc = path.join(root, 'public');
const publicDest = path.join(standaloneDir, 'public');
const electronAppDir = path.join(root, 'build-electron');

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

// Copy rebuilt native better-sqlite3 addon into standalone
const rootSqlite = path.join(root, 'node_modules', 'better-sqlite3');
const standaloneSqlite = path.join(standaloneDir, 'node_modules', 'better-sqlite3');
if (fs.existsSync(rootSqlite) && fs.existsSync(path.join(standaloneDir, 'node_modules'))) {
  console.log('Syncing better-sqlite3 native binary -> standalone/node_modules');
  copyDir(path.join(rootSqlite, 'build'), path.join(standaloneSqlite, 'build'));
}

// Strip any local runtime data/ so fresh installs never leak private records
const bundledData = path.join(standaloneDir, 'data');
if (fs.existsSync(bundledData)) {
  fs.rmSync(bundledData, { recursive: true, force: true });
}

// Build ultra-slim Electron app shell (only electron-updater, NOT all Next.js node_modules!)
console.log('Preparing slim Electron shell -> build-electron/');
fs.rmSync(electronAppDir, { recursive: true, force: true });
fs.mkdirSync(electronAppDir, { recursive: true });
copyDir(path.join(root, 'electron'), path.join(electronAppDir, 'electron'));

const updaterVersion =
  rootPkg.dependencies?.['electron-updater'] || '^6.3.9';

fs.writeFileSync(
  path.join(electronAppDir, 'package.json'),
  JSON.stringify(
    {
      name: rootPkg.name,
      version: rootPkg.version,
      description: rootPkg.description || 'KaryaKram Suchi Desktop App',
      author: rootPkg.author || 'KaryaKram Suchi',
      private: true,
      main: 'electron/main.cjs',
      dependencies: {
        'electron-updater': updaterVersion,
      },
    },
    null,
    2
  )
);

console.log('Installing electron-updater inside build-electron/...');
execSync('npm install --omit=dev --no-audit --no-fund', {
  cwd: electronAppDir,
  stdio: 'inherit',
});

console.log('Standalone bundle + slim Electron shell ready!');
