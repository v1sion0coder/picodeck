// PicoDeck - Electron main process: window, tray, Pico link, actions, settings.
const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, Notification, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const config = require('./src/config');
const actions = require('./src/actions');
const { PicoLink } = require('./src/pico');
const { foregroundExe } = require('./src/foreground');
const { Recognizer, classic } = require('./src/gestures');

const CONFIG_FILE = path.join(app.getPath('userData'), 'config.json');
const ICON = path.join(__dirname, 'assets', 'icon.png');
const startHidden = process.argv.includes('--hidden');

let win = null;
let tray = null;
let quitting = false;
let trayHintShown = false;
let cfg = config.load(CONFIG_FILE);
const pico = new PicoLink();

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
  app.whenReady().then(init);
}

function init() {
  app.setAppUserModelId('PicoDeck');
  createWindow();
  createTray();
  pico.on('status', (s) => send('deck:status', s));
  pico.on('button', onButton);
  pico.start();
  setInterval(watchForeground, 700);
}

// ---- profiles
let autoFrom = null;   // profile that was active before a smart switch
let lastExe = '';
const OWN_EXES = new Set(['picodeck.exe', 'electron.exe']);

function setActive(id, reason) {
  if (!cfg.profiles.find((p) => p.id === id) || cfg.activeProfile === id) return;
  cfg.activeProfile = id;
  config.save(CONFIG_FILE, cfg);
  send('deck:active', { id, reason });
}

function switchProfile(value) {
  autoFrom = null;
  let target;
  if (value === '__next__' || !value) {
    const i = cfg.profiles.findIndex((p) => p.id === cfg.activeProfile);
    target = cfg.profiles[(i + 1) % cfg.profiles.length];
  } else {
    target = cfg.profiles.find((p) => p.id === value);
  }
  if (!target) throw new Error('That profile no longer exists');
  setActive(target.id, `Profile: ${target.name}`);
  return `Switched to ${target.name}`;
}

function watchForeground() {
  const exe = foregroundExe();
  if (!exe || exe === lastExe) return;
  lastExe = exe;
  if (OWN_EXES.has(exe)) return;
  const match = cfg.profiles.find((p) => p.apps.includes(exe));
  if (match) {
    if (match.id !== cfg.activeProfile) {
      if (!autoFrom) autoFrom = cfg.activeProfile;
      setActive(match.id, `${match.name} (${exe} is open)`);
    }
  } else if (autoFrom) {
    const back = autoFrom;
    autoFrom = null;
    const p = cfg.profiles.find((x) => x.id === back);
    if (p) setActive(back, `Back to ${p.name}`);
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1060,
    minHeight: 660,
    frame: false,
    show: false,
    backgroundColor: '#0A0C12',
    icon: ICON,
    title: 'PicoDeck',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.setMenu(null);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => { if (!startHidden) win.show(); });
  win.on('maximize', () => send('win:state', { maximized: true }));
  win.on('unmaximize', () => send('win:state', { maximized: false }));
  win.on('close', (e) => {
    if (!quitting && cfg.settings.closeToTray) {
      e.preventDefault();
      win.hide();
      if (!trayHintShown && Notification.isSupported()) {
        trayHintShown = true;
        new Notification({ title: 'PicoDeck is still running', body: 'Your buttons keep working. Find PicoDeck in the tray by the clock.', icon: ICON }).show();
      }
    }
  });
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }));
  tray.setToolTip('PicoDeck');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open PicoDeck', click: showWindow },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showWindow);
}

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function send(channel, data) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, data);
}

function activeProfile() {
  return cfg.profiles.find((p) => p.id === cfg.activeProfile) || cfg.profiles[0];
}

// ---- buttons: raw presses -> tap codes or tap / double tap / hold
const recognizer = new Recognizer();
let rawFirmware = false;   // true once the Pico sends DOWN/UP (new firmware)
let recording = null;      // { resolve, timer } while the window records a tap code

recognizer.on('token', (tokens) => { if (recording) send('code:live', tokens); });
recognizer.on('sequence', onSequence);

function onButton({ key, gesture }) {
  if (+key.slice(1) > cfg.buttons) return;
  if (gesture === 'DOWN' || gesture === 'UP') {
    rawFirmware = true;
    if (gesture === 'DOWN') send('deck:down', { key });
    return gesture === 'DOWN' ? recognizer.onDown(key) : recognizer.onUp(key);
  }
  if (!rawFirmware) runGesture(key, gesture);   // old firmware without DOWN/UP
}

function onSequence(seq) {
  if (recording) {
    const { resolve, timer } = recording;
    clearTimeout(timer);
    recording = null;
    return resolve(seq);
  }
  const p = activeProfile();
  const pattern = seq.join(' ');
  const code = p.codes.find((c) => c.pattern.join(' ') === pattern);
  if (code) return runCode(code, seq);
  const g = classic(seq);
  if (g) return runGesture(g.key, g.gesture);
  send('deck:event', { code: true, pattern: seq, ok: false, result: 'No tap code matches this rhythm', time: Date.now() });
}

async function runAction(action) {
  try {
    return { ok: true, result: await actions.run(action, { switchProfile }) };
  } catch (e) {
    return { ok: false, result: e.message };
  }
}

async function runGesture(key, gesture) {
  const r = await runAction(activeProfile().keys[key].actions[gesture]);
  send('deck:event', { key, gesture, ...r, time: Date.now() });
}

async function runCode(code, seq) {
  const r = await runAction(code.action);
  send('deck:event', { code: true, id: code.id, name: code.name, pattern: seq, ...r, time: Date.now() });
}

function applyStartup() {
  app.setLoginItemSettings({ openAtLogin: !!cfg.settings.startWithWindows, args: ['--hidden'] });
}

// ---- IPC from the window
ipcMain.handle('deck:init', () => ({ config: cfg, status: pico.status, version: app.getVersion() }));
ipcMain.handle('deck:save', (_e, next) => {
  const before = cfg.settings.startWithWindows;
  if (next && next.activeProfile !== cfg.activeProfile) autoFrom = null;
  cfg = config.normalize(next);
  config.save(CONFIG_FILE, cfg);
  if (before !== cfg.settings.startWithWindows) applyStartup();
  return true;
});
ipcMain.handle('deck:test', async (_e, action) => {
  try {
    return { ok: true, result: await actions.run(action, { switchProfile }) };
  } catch (e) {
    return { ok: false, result: e.message };
  }
});
ipcMain.handle('code:record', () => new Promise((resolve) => {
  if (recording) { clearTimeout(recording.timer); recording.resolve(null); }
  if (!rawFirmware && !pico.status.connected) return resolve({ error: 'Connect your PicoDeck first' });
  recognizer.tokens = [];
  const timer = setTimeout(() => { recording = null; resolve(null); }, 20000);
  recording = { resolve, timer };
}));
ipcMain.handle('code:cancel', () => {
  if (recording) { clearTimeout(recording.timer); const r = recording.resolve; recording = null; r(null); }
  return true;
});
ipcMain.handle('deck:info', () => ({ rawFirmware }));
ipcMain.handle('dialog:pickFile', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Choose an app or file',
    properties: ['openFile'],
    filters: [{ name: 'Programs', extensions: ['exe', 'lnk', 'bat', 'cmd'] }, { name: 'All files', extensions: ['*'] }],
  });
  return r.canceled ? '' : r.filePaths[0];
});
ipcMain.handle('profile:export', async (_e, profile) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Export profile',
    defaultPath: `${(profile.name || 'Profile').replace(/[\\/:*?"<>|]/g, '')}.picodeck.json`,
    filters: [{ name: 'PicoDeck profile', extensions: ['json'] }],
  });
  if (r.canceled) return false;
  fs.writeFileSync(r.filePath, JSON.stringify({ picodeckProfile: 1, profile }, null, 2));
  return true;
});
ipcMain.handle('profile:import', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Import profile', properties: ['openFile'],
    filters: [{ name: 'PicoDeck profile', extensions: ['json'] }],
  });
  if (r.canceled) return null;
  const data = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
  if (!data || !data.profile || !data.profile.keys) throw new Error('This is not a PicoDeck profile file');
  return data.profile;
});
ipcMain.handle('apps:list', () => new Promise((resolve) => {
  const ps = 'Get-Process | Where-Object { $_.MainWindowTitle } | Select-Object ProcessName, MainWindowTitle | ConvertTo-Json -Compress';
  execFile('powershell.exe', ['-NoProfile', '-Command', ps], { windowsHide: true, timeout: 8000 }, (err, out) => {
    if (err) return resolve([]);
    try {
      let list = JSON.parse(out || '[]');
      if (!Array.isArray(list)) list = [list];
      const seen = new Set();
      resolve(list.map((p) => ({ exe: (p.ProcessName + '.exe').toLowerCase(), title: p.MainWindowTitle }))
        .filter((p) => !OWN_EXES.has(p.exe) && !seen.has(p.exe) && seen.add(p.exe))
        .sort((a, b) => a.exe.localeCompare(b.exe)));
    } catch {
      resolve([]);
    }
  });
}));
ipcMain.on('win:min', () => win && win.minimize());
ipcMain.on('win:max', () => win && (win.isMaximized() ? win.unmaximize() : win.maximize()));
ipcMain.on('win:close', () => win && win.close());

app.on('before-quit', () => { quitting = true; pico.stop(); });
app.on('window-all-closed', () => {});
