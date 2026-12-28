const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

const PREFERRED_PORT = Number(process.env.KARYAKRAM_PORT || 3000);
let activePort = PREFERRED_PORT;
let localUrl = `http://127.0.0.1:${activePort}`;
const isDev = !app.isPackaged;

/** @type {BrowserWindow | null} */
let mainWindow = null;
/** @type {import('node:child_process').ChildProcess | null} */
let serverProcess = null;
let isQuitting = false;

// Ensure only one desktop instance runs at a time
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function getUserDataDir() {
  const dir = path.join(app.getPath('userData'), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getLogFilePath() {
  const dir = path.join(app.getPath('userData'), 'logs');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'server.log');
}

function appendLog(line) {
  try {
    const file = getLogFilePath();
    fs.appendFileSync(file, `[${new Date().toISOString()}] ${line}\n`, 'utf8');
  } catch {
    // ignore log write failure
  }
}

function isOurServerRunning(port) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port, path: '/api/mobile/ping', timeout: 800 },
      (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          try {
            const json = JSON.parse(body);
            resolve(res.statusCode === 200 && json?.ok === true && json?.app === 'कार्यक्रम सूची');
          } catch {
            resolve(false);
          }
        });
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function pickFreePort(startPort) {
  for (let p = startPort; p <= startPort + 15; p += 1) {
    const open = await isPortOpen(p);
    if (!open) return p;
  }
  return startPort;
}

function seedFirstRunDatabaseIfMissing(userDataDir) {
  const targetDb = path.join(userDataDir, 'karyakram-suchi.db');
  if (fs.existsSync(targetDb)) return;

  // Optionally copy a starter database bundled in resources/seed-data if present
  const bundledDb = path.join(process.resourcesPath, 'seed-data', 'karyakram-suchi.db');
  if (fs.existsSync(bundledDb)) {
    fs.copyFileSync(bundledDb, targetDb);
  }
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(350);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

async function waitForServer(port, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isPortOpen(port)) return true;
    await new Promise((r) => setTimeout(r, 350));
  }
  return false;
}

function getStandaloneServerPath() {
  return path.join(process.resourcesPath, 'next-app', 'server.js');
}

function startEmbeddedNextServer(port) {
  const userDataDir = getUserDataDir();
  seedFirstRunDatabaseIfMissing(userDataDir);

  if (isDev) {
    return Promise.resolve();
  }

  const serverEntry = getStandaloneServerPath();
  if (!fs.existsSync(serverEntry)) {
    appendLog(`ERROR: Standalone server.js missing at: ${serverEntry}`);
    return Promise.resolve();
  }

  const serverCwd = path.dirname(serverEntry);
  let logFd = 'ignore';
  try {
    logFd = fs.openSync(getLogFilePath(), 'a');
  } catch {
    logFd = 'ignore';
  }

  appendLog(`Starting embedded server on port ${port} (dataDir=${userDataDir})`);
  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: serverCwd,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      HOSTNAME: '0.0.0.0', // Allow office Wi-Fi phones to connect for /mobile & /sync!
      PORT: String(port),
      KARYAKRAM_DATA_DIR: userDataDir,
    },
    stdio: ['ignore', logFd, logFd],
    windowsHide: true,
    detached: false,
  });

  serverProcess.on('exit', (code) => {
    if (!isQuitting) {
      appendLog(`ERROR: Next.js embedded server exited unexpectedly with code: ${code}`);
    }
    serverProcess = null;
  });

  return Promise.resolve();
}

function stopEmbeddedNextServer() {
  if (serverProcess && !serverProcess.killed) {
    try {
      serverProcess.kill('SIGTERM');
    } catch {
      // ignore
    }
    serverProcess = null;
  }
}

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update:status', payload);
  }
}

function setupAutoUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ state: 'checking' });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({
      state: 'available',
      version: info.version,
      releaseDate: info.releaseDate || '',
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdateStatus({
      state: 'not-available',
      version: info?.version || app.getVersion(),
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({
      state: 'downloading',
      percent: Math.round(progress.percent || 0),
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      state: 'downloaded',
      version: info.version,
    });
  });

  autoUpdater.on('error', (err) => {
    // Do not spam errors when office PC is offline
    const msg = err?.message || String(err);
    const isOfflineErr = /ERR_INTERNET_DISCONNECTED|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network/i.test(msg);
    sendUpdateStatus({
      state: isOfflineErr ? 'offline' : 'error',
      message: isOfflineErr ? 'Offline — update check skipped' : msg,
    });
  });

  ipcMain.handle('app:get-version', () => app.getVersion());

  ipcMain.handle('update:check', async () => {
    if (isDev) {
      sendUpdateStatus({ state: 'not-available', version: app.getVersion() });
      return { ok: true, dev: true };
    }
    try {
      await autoUpdater.checkForUpdates();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.handle('update:download', async () => {
    try {
      await autoUpdater.downloadUpdate();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  });

  ipcMain.handle('update:install', () => {
    isQuitting = true;
    stopEmbeddedNextServer();
    setImmediate(() => autoUpdater.quitAndInstall(false, true));
    return { ok: true };
  });
}

function getLoadingHtml() {
  return `<!doctype html>
<html lang="hi">
<head>
<meta charset="utf-8" />
<style>
  body { margin:0; font-family: "Nirmala UI", system-ui, sans-serif; background:#f5f5f2; display:flex; align-items:center; justify-content:center; height:100vh; color:#1e3a5f; }
  .box { text-align:center; }
  .ring { width:44px; height:44px; border:4px solid #cbd5e1; border-top-color:#1e3a5f; border-radius:50%; margin:0 auto 16px; animation:spin 0.9s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  h1 { font-size:26px; margin:0 0 6px; }
  p { font-size:15px; color:#475569; margin:0; }
</style>
</head>
<body>
  <div class="box">
    <div class="ring"></div>
    <h1>कार्यक्रम सूची</h1>
    <p>शुरू हो रहा है, कृपया प्रतीक्षा करें...</p>
  </div>
</body>
</html>`;
}

async function createMainWindow() {
  const iconPath = isDev
    ? path.join(__dirname, '..', 'assets', 'karyakram-suchi.ico')
    : path.join(process.resourcesPath, 'assets', 'karyakram-suchi.ico');

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'कार्यक्रम सूची',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    backgroundColor: '#f5f5f2',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  // Open tel:, mailto:, and external http(s) links (like Google Maps) in the user's browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(localUrl)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(localUrl) && !url.startsWith('data:')) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  await mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(getLoadingHtml())}`);

  const oursAlreadyUp = await isOurServerRunning(PREFERRED_PORT);
  if (oursAlreadyUp) {
    activePort = PREFERRED_PORT;
    localUrl = `http://127.0.0.1:${activePort}`;
  } else {
    activePort = isDev ? PREFERRED_PORT : await pickFreePort(PREFERRED_PORT);
    localUrl = `http://127.0.0.1:${activePort}`;
    await startEmbeddedNextServer(activePort);
  }

  const ready = await waitForServer(activePort, 30000);
  if (ready) {
    await mainWindow.loadURL(localUrl);
  } else {
    appendLog(`ERROR: Server did not become ready on port ${activePort}`);
    await mainWindow.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(
        '<h2 style="font-family:sans-serif;padding:40px;color:#b91c1c;">Local server could not start on port ' +
          activePort +
          '. Check log: ' +
          getLogFilePath() +
          '</h2>'
      )}`
    );
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Check GitHub Releases silently 5 seconds after launch (packaged app only)
  if (!isDev) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(() => {});
    }, 5000);
  }
}

app.whenReady().then(() => {
  setupAutoUpdater();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
  stopEmbeddedNextServer();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopEmbeddedNextServer();
    app.quit();
  }
});
