// PicoDeck - Electron main process: window, tray, Pico link, actions, settings.
const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, Notification, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile, spawn } = require('child_process');
const config = require('./src/config');
const actions = require('./src/actions');
const { PicoLink } = require('./src/pico');
const { foregroundExe } = require('./src/foreground');
const { Recognizer, resolve: resolveSequence, startsWith, TIMING } = require('./src/gestures');
const updater = require('./src/updater');
const bluetooth = require('./src/bluetooth');
const { ObsLink } = require('./src/obs');
const { pathToFileURL } = require('url');

const CONFIG_FILE = path.join(app.getPath('userData'), 'config.json');
const ICON = path.join(__dirname, 'assets', 'icon.png');
const startHidden = process.argv.includes('--hidden');

let win = null;
let tray = null;
let quitting = false;
let trayHintShown = false;
let cfg = config.load(CONFIG_FILE);
const pico = new PicoLink(() => cfg.settings.bt);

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
  pico.on('status', (s) => {
    if (!s.connected) { recognizer.reset(); for (const k of Object.keys(pressed)) pressed[k] = false; }
    send('deck:status', s);
    updateTray();
    if (s.connected) setTimeout(() => updateLeds(true), 300);   // fresh connection: send every light again
  });
  pico.on('button', onButton);
  pico.start();
  setInterval(watchForeground, 700);
  startMicWatch();
  setTimeout(autoCheckUpdate, 4000);
  setInterval(autoCheckUpdate, 6 * 60 * 60 * 1000);
}

// ---- OBS (direct control over its WebSocket server) and sounds
const obs = new ObsLink(() => cfg.settings.obs);
function playSound(file) {
  send('sound:play', { url: pathToFileURL(file).href, volume: (cfg.settings.soundVolume || 80) / 100 });
}
ipcMain.handle('obs:lists', async () => {
  try { obs.close(); return { ok: true, ...(await obs.lists()) }; } catch (e) { return { ok: false, error: e.message }; }
});

// ---- microphone mute state (for the Mute Microphone action and glowing keys)
let mic = { muted: false, name: '' };
let micWatch = null;
function onMic(muted) {
  if (mic.muted === muted) return;
  mic = { ...mic, muted };
  send('mic:state', mic);
  updateLeds();
  updateTray();
}
function startMicWatch() {
  if (micWatch || quitting) return;
  try {
    micWatch = spawn(actions.MIC_HELPER, ['watch'], { windowsHide: true });
  } catch { return; }
  let buf = '';
  micWatch.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      try { const r = JSON.parse(line); if (r.ok) { mic = { muted: r.muted, name: r.name }; send('mic:state', mic); updateLeds(); updateTray(); } } catch { /* ignore */ }
    }
  });
  micWatch.on('error', () => {});
  micWatch.on('exit', () => { micWatch = null; if (!quitting) setTimeout(startMicWatch, 5000); });
}
ipcMain.handle('mic:get', () => mic);
ipcMain.handle('leds:get', () => { const l = {}; for (const id of config.KEY_IDS) l[id] = ledSent[id] || 0; return l; });

// ---- updates
let update = null;         // newest release info, once known
let updating = false;
let updateNotified = '';

async function checkUpdate() {
  update = await updater.check();
  if (update.available) send('update:available', update);
  return update;
}

async function autoCheckUpdate() {
  try {
    await checkUpdate();
    if (update.available && updateNotified !== update.version && (!win || !win.isVisible()) && Notification.isSupported()) {
      updateNotified = update.version;
      const n = new Notification({ title: `PicoDeck ${update.version} is ready`, body: 'Open PicoDeck and click Update. It only takes a moment.', icon: ICON });
      n.on('click', showWindow);
      n.show();
    }
  } catch { /* offline: try again later */ }
}

ipcMain.handle('update:check', async () => {
  try { return await checkUpdate(); } catch (e) { return { error: e.message }; }
});

ipcMain.handle('update:install', async () => {
  if (updating) return { error: 'Already updating' };
  updating = true;
  try {
    if (!update || !update.available) await checkUpdate();
    if (!update.available) throw new Error('PicoDeck is already up to date');
    if (!update.canInstall) throw new Error('PicoDeck cannot update itself in this folder. Download it from the website instead.');
    const files = await updater.download(update, (p) => send('update:progress', p));
    send('update:progress', 'installing');
    updater.install(files);
    setTimeout(() => { quitting = true; app.quit(); }, 600);
    return { ok: true };
  } catch (e) {
    updating = false;
    return { error: e.message };
  }
});

// ---- profiles
let autoFrom = null;   // profile that was active before a smart switch
let lastExe = '';
const OWN_EXES = new Set(['picodeck.exe', 'electron.exe']);

function setActive(id, reason) {
  if (!cfg.profiles.find((p) => p.id === id) || cfg.activeProfile === id) return;
  cfg.activeProfile = id;
  config.save(CONFIG_FILE, cfg);
  send('deck:active', { id, reason });
  updateTray();
  updateLeds();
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
  tray.on('click', showWindow);
  updateTray();
}

// Tray menu: status, quick profile switch and the microphone, without opening the window.
function updateTray() {
  if (!tray || tray.isDestroyed()) return;
  const st = pico.status;
  tray.setToolTip(`PicoDeck · ${st.connected ? st.text.replace('Connected · ', '') : 'not connected'}${mic.muted ? ' · mic muted' : ''}`);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: st.connected ? st.text : st.text || 'Not connected', enabled: false },
    { type: 'separator' },
    { label: 'Open PicoDeck', click: showWindow },
    {
      label: 'Profile',
      submenu: cfg.profiles.map((p) => ({ label: p.name, type: 'radio', checked: p.id === cfg.activeProfile, click: () => { autoFrom = null; setActive(p.id, `Profile: ${p.name}`); } })),
    },
    { label: 'Microphone muted', type: 'checkbox', checked: mic.muted, click: () => actions.mic('toggle').then((r) => onMic(r.muted)).catch(() => {}) },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]));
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
let rawFirmware = false;   // true once the Pico sends DOWN/UP (new firmware)
let recording = null;      // { resolve, timer } while the window records a tap code

const has = (a) => !!a && a.type !== 'none';
const keyOf = (id) => activeProfile().keys[id];
const repeats = (id) => !!keyOf(id).repeat && has(keyOf(id).actions.TAP);
const hasDouble = (id) => !repeats(id) && has(keyOf(id).actions.DOUBLE);

// Tells the recognizer what could still follow, so it only waits when it must.
const planner = {
  timing: () => TIMING[cfg.settings.speed] || TIMING.normal,
  canExtend(tokens) {
    if (recording) return true;
    if (activeProfile().codes.some((c) => c.pattern.length > tokens.length && startsWith(c.pattern, tokens))) return true;
    return tokens.length === 1 && tokens[0].endsWith('.') && hasDouble('B' + tokens[0][0]);
  },
  continues(tokens, key) {
    if (recording) return true;
    const n = key.slice(1);
    if (activeProfile().codes.some((c) => c.pattern.length > tokens.length && startsWith(c.pattern, tokens) && c.pattern[tokens.length][0] === n)) return true;
    return tokens.length === 1 && tokens[0] === n + '.' && hasDouble(key);
  },
  instant(key) {
    if (recording) return false;
    if (repeats(key)) return true;
    const a = keyOf(key).actions;
    const n = key.slice(1);
    return !has(a.DOUBLE) && !has(a.HOLD) && !activeProfile().codes.some((c) => c.pattern[0][0] === n);
  },
};

const recognizer = new Recognizer(planner);
recognizer.on('token', (tokens) => { if (recording) send('code:live', tokens); });
recognizer.on('sequence', onSequence);
recognizer.on('press', onInstantPress);
recognizer.on('release', stopRepeat);

// Repeat while held: fire, wait a moment, then fire again and again until release.
const REPEAT_DELAY = 380;
const REPEAT_EVERY = 70;
const repeating = {};   // key -> { timer, until }

function onInstantPress(key) {
  runGesture(key, 'TAP');
  if (!repeats(key)) return;
  const action = keyOf(key).actions.TAP;
  const r = { timer: null, until: Date.now() + 30000 };
  repeating[key] = r;
  const tick = async () => {
    if (repeating[key] !== r || Date.now() > r.until) return stopRepeat(key);
    await runAction(action);
    send('deck:down', { key });   // flashes the key in the window
    if (repeating[key] === r) r.timer = setTimeout(tick, REPEAT_EVERY);
  };
  r.timer = setTimeout(tick, REPEAT_DELAY);
}

function stopRepeat(key) {
  const r = repeating[key];
  if (r) clearTimeout(r.timer);
  delete repeating[key];
}

// ---- button lights: an LED next to each button, set by its key's light mode
const pressed = {};        // key -> true while held down
const toggled = {};        // key -> on/off for the "toggle" light mode
let ledSent = {};          // key -> level last sent to the Pico
function ledLevel(id) {
  const key = keyOf(id);
  const full = cfg.settings.ledBrightness;
  switch (key.light) {
    case 'press': return pressed[id] ? full : 0;
    case 'mic': return mic.muted ? full : 0;
    case 'on': return full;
    case 'toggle': return toggled[id] ? full : 0;
    default: return 0;
  }
}
function updateLeds(force = false) {
  if (force) ledSent = {};
  const levels = {};
  for (const id of config.KEY_IDS) {
    const level = +id.slice(1) <= cfg.buttons ? ledLevel(id) : 0;
    levels[id] = level;
    if (ledSent[id] !== level) {
      pico.write(`LED ${id.slice(1)} ${level}`);
      ledSent[id] = level;
    }
  }
  send('leds:state', levels);
}

function onButton({ key, gesture }) {
  if (+key.slice(1) > cfg.buttons) return;
  if (gesture === 'DOWN' || gesture === 'UP') {
    rawFirmware = true;
    pressed[key] = gesture === 'DOWN';
    if (gesture === 'DOWN') toggled[key] = !toggled[key];
    if (keyOf(key).light === 'press' || keyOf(key).light === 'toggle') updateLeds();
    if (gesture === 'DOWN') send('deck:down', { key });
    return gesture === 'DOWN' ? recognizer.onDown(key) : recognizer.onUp(key);
  }
  if (!rawFirmware) runGesture(key, gesture);   // old firmware without DOWN/UP
}

async function onSequence(seq) {
  if (recording) {
    const { resolve, timer } = recording;
    clearTimeout(timer);
    recording = null;
    return resolve(seq);
  }
  const p = activeProfile();
  const parts = resolveSequence(seq, p.codes, hasDouble);
  if (!parts) {
    send('deck:event', { code: true, pattern: seq, ok: false, result: 'No tap code matches this rhythm', time: Date.now() });
    return;
  }
  for (const part of parts) {
    if (part.code) await runCode(part.code, part.pattern);
    else await runGesture(part.key, part.gesture);
  }
}

async function runAction(action) {
  try {
    return { ok: true, result: await actions.run(action, { switchProfile, onMic, obs, playSound }) };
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
  const bt = cfg.settings.bt;   // only the Bluetooth set-up below changes this
  const obsBefore = JSON.stringify(cfg.settings.obs);
  if (next && next.activeProfile !== cfg.activeProfile) autoFrom = null;
  cfg = config.normalize(next);
  cfg.settings.bt = bt;
  config.save(CONFIG_FILE, cfg);
  if (JSON.stringify(cfg.settings.obs) !== obsBefore) obs.close();   // reconnect with the new OBS settings
  updateLeds();
  updateTray();
  if (before !== cfg.settings.startWithWindows) applyStartup();
  return true;
});
ipcMain.handle('deck:test', async (_e, action) => {
  try {
    return { ok: true, result: await actions.run(action, { switchProfile, onMic, obs, playSound }) };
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

// ---- wireless (Bluetooth) set-up, all inside PicoDeck
let btScanning = null;
ipcMain.handle('bt:scan', async () => {
  if (btScanning) return btScanning;
  btScanning = bluetooth.scan(10, (d) => send('bt:device', d))
    .then(() => ({ ok: true }))
    .catch((e) => ({ ok: false, error: e.message }))
    .finally(() => { btScanning = null; });
  return btScanning;
});

ipcMain.handle('bt:pair', async (_e, { address, name, pin }) => {
  const r = await bluetooth.pair(address, pin);
  if (!r.ok) return r;
  // Windows needs a few seconds to create the COM port for a newly paired device.
  let port = null;
  for (let i = 0; i < 20 && !port; i++) {
    port = await bluetooth.findPort(address);
    if (!port) await new Promise((res) => setTimeout(res, 1000));
  }
  if (!port) return { ok: false, error: 'Paired, but Windows made no COM port for it. Is it a Bluetooth serial module (like JDY-30 or HC-05)?' };
  cfg.settings.bt = { address: bluetooth.clean(address), name: r.name || name || 'PicoDeck' };
  config.save(CONFIG_FILE, cfg);
  pico.kick();
  return { ok: true, port, bt: cfg.settings.bt };
});

ipcMain.handle('bt:forget', async () => {
  const bt = cfg.settings.bt;
  cfg.settings.bt = null;
  config.save(CONFIG_FILE, cfg);
  pico.dropBluetooth();
  if (bt) await bluetooth.unpair(bt.address);
  return { ok: true };
});
ipcMain.handle('dialog:pickFile', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Choose an app or file',
    properties: ['openFile'],
    filters: [{ name: 'Programs', extensions: ['exe', 'lnk', 'bat', 'cmd'] }, { name: 'All files', extensions: ['*'] }],
  });
  return r.canceled ? '' : r.filePaths[0];
});
ipcMain.handle('dialog:pickSound', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Choose a sound', properties: ['openFile'],
    filters: [{ name: 'Sounds', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'webm'] }],
  });
  return r.canceled ? '' : r.filePaths[0];
});
ipcMain.handle('dialog:pickFolder', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Choose a folder', properties: ['openDirectory'] });
  return r.canceled ? '' : r.filePaths[0];
});
ipcMain.handle('dialog:pickImage', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Choose a picture for this key', properties: ['openFile'],
    filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'ico'] }],
  });
  if (r.canceled) return null;
  const file = r.filePaths[0];
  const ext = path.extname(file).slice(1).toLowerCase().replace('jpg', 'jpeg').replace('ico', 'x-icon');
  if (fs.statSync(file).size > 15 * 1024 * 1024) throw new Error('That picture is too big (over 15 MB)');
  return `data:image/${ext};base64,` + fs.readFileSync(file).toString('base64');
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

app.on('before-quit', () => { quitting = true; pico.stop(); if (micWatch) micWatch.kill(); });
app.on('window-all-closed', () => {});
