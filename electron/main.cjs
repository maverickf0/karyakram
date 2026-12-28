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

function httpGetOk(port, urlPath, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port, path: urlPath, timeout: timeoutMs },
      (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode >= 200 && res.statusCode < 400));
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(port, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await httpGetOk(port, '/api/mobile/ping', 4000)) return true;
    await new Promise((r) => setTimeout(r, 350));
  }
  return false;
}

async function warmupCoreRoutes(port, onProgress) {
  const routes = [
    { path: '/', label: 'मुख्य सूची तैयार हो रही है...' },
    { path: '/visited', label: 'हो चुके पेज तैयार हो रहा है...' },
    { path: '/sync', label: 'मोबाइल सिंक तैयार हो रहा है...' },
    { path: '/print', label: 'प्रिंट स्टूडियो तैयार हो रहा है...' },
    { path: '/backups', label: 'बैकअप पेज तैयार हो रहा है...' },
    { path: '/settings', label: 'सेटिंग्स लोड हो रही हैं...' },
    { path: '/locations', label: 'शहर व गार्डन सूची लोड हो रही है...' },
    { path: '/api/settings', label: 'सेटिंग्स डेटा लोड हो रहा है...' },
    { path: '/api/locations', label: 'शहर सूची लोड हो रही है...' },
    { path: '/api/program-types', label: 'कार्यक्रम सुझाव लोड हो रहे हैं...' },
    { path: '/api/venues', label: 'स्थान व गार्डन लोड हो रहे हैं...' },
    { path: '/api/programs', label: 'कार्यक्रम लोड हो रहे हैं...' },
  ];
  let done = 0;
  onProgress(35, 'डेटा और पेज लोड हो रहे हैं...');
  await Promise.all(
    routes.map(async (r) => {
      await httpGetOk(port, r.path, 20000);
      done += 1;
      const pct = 35 + Math.round((done / routes.length) * 60);
      onProgress(pct, r.label);
    })
  );
  onProgress(100, 'तैयार है! शुरू हो रहा है...');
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

  ipcMain.handle('print:preview-pdf', async (_event, options) => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return { ok: false, error: 'Main window not available' };
    }
    try {
      const landscape = Boolean(options?.landscape);
      const pdfData = await mainWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        landscape,
        preferCSSPageSize: true,
      });

      const tmpFile = path.join(
        app.getPath('temp'),
        `karyakram-suchi-preview-${Date.now()}.pdf`
      );
      fs.writeFileSync(tmpFile, pdfData);

      const previewWin = new BrowserWindow({
        width: landscape ? 1180 : 940,
        height: 820,
        title: `प्रिंट प्रीव्यू (A4 ${landscape ? 'Landscape' : 'Portrait'}) — कार्यक्रम सूची`,
        parent: mainWindow,
        autoHideMenuBar: true,
        backgroundColor: '#323639',
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
        },
      });
      previewWin.setMenuBarVisibility(false);
      await previewWin.loadFile(tmpFile);
      previewWin.on('closed', () => {
        try {
          if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
        } catch {
          // ignore cleanup failure
        }
      });

      return { ok: true };
    } catch (err) {
      appendLog(`ERROR: print:preview-pdf failed: ${err?.message || String(err)}`);
      return { ok: false, error: err?.message || String(err) };
    }
  });
}

function getLoadingHtml() {
  return `<!doctype html>
<html lang="hi">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Nirmala UI", system-ui, -apple-system, sans-serif;
    background: linear-gradient(160deg, #f5f5f2 0%, #e9eef5 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100vh;
    color: #1e3a5f;
  }
  .card {
    width: 360px;
    background: #ffffff;
    border: 2px solid #cbd5e1;
    border-top: 5px solid #1e3a5f;
    border-radius: 18px;
    padding: 36px 32px 30px;
    text-align: center;
    box-shadow: 0 18px 40px -20px rgba(30, 58, 95, 0.25);
  }
  .ring {
    width: 48px;
    height: 48px;
    border: 4px solid #e2e8f0;
    border-top-color: #1e3a5f;
    border-radius: 50%;
    margin: 0 auto 18px;
    animation: spin 0.85s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  h1 { font-size: 28px; margin: 0 0 6px; letter-spacing: 0.2px; }
  .sub { font-size: 13px; font-weight: 600; color: #64748b; margin: 0 0 20px; }
  .track {
    width: 100%;
    height: 8px;
    background: #e2e8f0;
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 12px;
  }
  .fill {
    height: 100%;
    width: 12%;
    background: linear-gradient(90deg, #1e3a5f, #2b5284);
    border-radius: 999px;
    transition: width 0.25s ease;
  }
  #status {
    font-size: 14px;
    font-weight: 600;
    color: #334155;
    margin: 0;
    min-height: 20px;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="ring"></div>
    <h1>कार्यक्रम सूची</h1>
    <p class="sub">KaryaKram Suchi</p>
    <div class="track"><div id="bar" class="fill"></div></div>
    <p id="status">सर्वर शुरू हो रहा है...</p>
  </div>
</body>
</html>`;
}

function updateLoaderProgress(win, pct, text) {
  if (!win || win.isDestroyed()) return;
  const safeText = JSON.stringify(text);
  win.webContents
    .executeJavaScript(
      `(() => {
        const b = document.getElementById('bar');
        const s = document.getElementById('status');
        if (b) b.style.width = '${Math.min(100, Math.max(5, Number(pct) || 5))}%';
        if (s) s.textContent = ${safeText};
      })();`
    )
    .catch(() => {});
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
  updateLoaderProgress(mainWindow, 15, 'सर्वर की जांच हो रही है...');

  const oursAlreadyUp = await isOurServerRunning(PREFERRED_PORT);
  if (oursAlreadyUp) {
    activePort = PREFERRED_PORT;
    localUrl = `http://127.0.0.1:${activePort}`;
    updateLoaderProgress(mainWindow, 30, 'डेटा लोड किया जा रहा है...');
  } else {
    activePort = isDev ? PREFERRED_PORT : await pickFreePort(PREFERRED_PORT);
    localUrl = `http://127.0.0.1:${activePort}`;
    updateLoaderProgress(mainWindow, 22, 'लोकल सर्वर शुरू हो रहा है...');
    await startEmbeddedNextServer(activePort);
  }

  const ready = await waitForServer(activePort, 45000);
  if (ready) {
    await warmupCoreRoutes(activePort, (pct, msg) => updateLoaderProgress(mainWindow, pct, msg));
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
