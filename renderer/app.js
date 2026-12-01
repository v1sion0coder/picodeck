/* PicoDeck - window logic */
'use strict';

// ------------------------------------------------------------------ data
const KEY_IDS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'];
const PINS = ['Pin 20 (GP15)', 'Pin 17 (GP13)', 'Pin 16 (GP12)', 'Pin 15 (GP11)',
  'Pin 14 (GP10)', 'Pin 12 (GP9)', 'Pin 11 (GP8)', 'Pin 10 (GP7)'];
const GESTURES = [{ id: 'TAP', name: 'Tap' }, { id: 'DOUBLE', name: 'Double tap' }, { id: 'HOLD', name: 'Hold' }];
const COLORS = ['gray', 'black', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink'];
const TYPES = [['hotkey', 'Hotkey'], ['media', 'Media key'], ['mic', 'Mute microphone'], ['volume', 'Set volume'], ['sound', 'Play sound'],
  ['obs', 'OBS Studio'], ['website', 'Open website'], ['app', 'Open app or file'],
  ['folder', 'Open folder'], ['text', 'Type text'], ['profile', 'Switch profile'], ['multi', 'Multi action']];
const STEP_TYPES = [['hotkey', 'Hotkey'], ['media', 'Media key'], ['mic', 'Mute microphone'], ['volume', 'Set volume'], ['sound', 'Play sound'],
  ['obs', 'OBS Studio'], ['website', 'Open website'], ['app', 'Open app or file'],
  ['folder', 'Open folder'], ['text', 'Type text'], ['delay', 'Wait']];
const TYPE_ICONS = { hotkey: 'keyboard', media: 'music', mic: 'mic-off', volume: 'volume-up', sound: 'music', obs: 'broadcast', website: 'globe', app: 'app', folder: 'folder', text: 'text', profile: 'layers', multi: 'list', delay: 'timer' };
const OBS_KINDS = [['stream', 'Start / stop streaming'], ['record', 'Start / stop recording'], ['pause', 'Pause / resume recording'],
  ['replay', 'Save replay'], ['scene', 'Switch to scene…'], ['mute', 'Mute / unmute source…']];
const OBS_TIP = 'Works directly with OBS, no hotkeys needed. In OBS open Tools > WebSocket Server Settings, tick Enable, and type the password into PicoDeck Settings > OBS.';
const LIGHT_MODES = [
  ['off', 'Off', 'No light'],
  ['press', 'Press', 'glows while you hold the button'],
  ['mic', 'Mic', 'glows while your microphone is muted'],
  ['on', 'Always', 'always on'],
  ['toggle', 'Toggle', 'each press turns it on or off'],
];
const LED_PINS = ['GP2', 'GP3', 'GP4', 'GP5', 'GP6', 'GP14', 'GP16', 'GP17'];
const MIC_MODES = [['toggle', 'Mute / unmute (toggle)'], ['mute', 'Mute'], ['unmute', 'Unmute']];
const MEDIA = [['play_pause', 'Play / Pause'], ['next', 'Next track'], ['previous', 'Previous track'],
  ['volume_up', 'Volume up'], ['volume_down', 'Volume down'], ['mute', 'Mute'], ['stop', 'Stop']];

const CATEGORIES = [
  { id: 'PicoDeck', icon: 'layers', color: 'gray' },
  { id: 'Discord', icon: 'chat', color: 'indigo' },
  { id: 'OBS Studio', icon: 'record', color: 'black' },
  { id: 'Media', icon: 'music', color: 'green' },
  { id: 'System', icon: 'monitor', color: 'gray' },
  { id: 'Open', icon: 'globe', color: 'blue' },
  { id: 'Custom', icon: 'keyboard', color: 'gray' },
];
const CATALOG = [
  { cat: 'PicoDeck', icon: 'swap', color: 'gray', name: 'Next Profile', a: { type: 'profile', value: '__next__' }, tip: 'Cycles through your profiles. Put this on a hold gesture to get more actions out of three buttons.' },
  { cat: 'PicoDeck', icon: 'layers', color: 'gray', name: 'Switch to Profile', a: { type: 'profile', value: '' } },
  { cat: 'PicoDeck', icon: 'list', color: 'orange', name: 'Multi Action', a: { type: 'multi', value: '' }, tip: 'Runs each step from top to bottom. Add a wait between steps if an app needs time to react.' },
  { cat: 'Discord', icon: 'mic-off', color: 'indigo', name: 'Toggle Mute', a: { type: 'hotkey', value: 'ctrl+shift+m' }, tip: 'In Discord, open Settings > Keybinds, add Toggle Mute and press Ctrl+Shift+M so it works while you are in a game.' },
  { cat: 'Discord', icon: 'headphones-off', color: 'indigo', name: 'Toggle Deafen', a: { type: 'hotkey', value: 'ctrl+shift+d' }, tip: 'In Discord, open Settings > Keybinds, add Toggle Deafen and press Ctrl+Shift+D.' },
  { cat: 'OBS Studio', icon: 'broadcast', color: 'black', name: 'Start/Stop Streaming', a: { type: 'obs', value: 'stream' }, tip: OBS_TIP },
  { cat: 'OBS Studio', icon: 'record', color: 'black', name: 'Start/Stop Recording', a: { type: 'obs', value: 'record' }, tip: OBS_TIP },
  { cat: 'OBS Studio', icon: 'pause', color: 'black', name: 'Pause Recording', a: { type: 'obs', value: 'pause' }, tip: OBS_TIP },
  { cat: 'OBS Studio', icon: 'scene', color: 'black', name: 'Switch Scene', a: { type: 'obs', value: 'scene:' }, tip: OBS_TIP },
  { cat: 'OBS Studio', icon: 'mic-off', color: 'black', name: 'Mute OBS Source', a: { type: 'obs', value: 'mute:' }, tip: OBS_TIP },
  { cat: 'OBS Studio', icon: 'video', color: 'black', name: 'Save Replay', a: { type: 'obs', value: 'replay' }, tip: 'Saves the last seconds of gameplay. Turn on the Replay Buffer in OBS first. ' + OBS_TIP },
  { cat: 'Media', icon: 'play-pause', color: 'green', name: 'Play / Pause', a: { type: 'media', value: 'play_pause' } },
  { cat: 'Media', icon: 'next', color: 'green', name: 'Next Track', a: { type: 'media', value: 'next' } },
  { cat: 'Media', icon: 'previous', color: 'green', name: 'Previous Track', a: { type: 'media', value: 'previous' } },
  { cat: 'Media', icon: 'volume-up', color: 'blue', name: 'Volume Up', a: { type: 'media', value: 'volume_up' } },
  { cat: 'Media', icon: 'volume-down', color: 'blue', name: 'Volume Down', a: { type: 'media', value: 'volume_down' } },
  { cat: 'Media', icon: 'volume-mute', color: 'blue', name: 'Mute Sound', a: { type: 'media', value: 'mute' } },
  { cat: 'Media', icon: 'volume-down', color: 'blue', name: 'Set Volume', a: { type: 'volume', value: '30' }, tip: 'Sets your speakers to exactly this volume. Great on a hold: one press for "quiet mode".' },
  { cat: 'Media', icon: 'music', color: 'pink', name: 'Play Sound', a: { type: 'sound', value: '' }, tip: 'A soundboard key: click Browse and pick a sound file (mp3, wav, ogg). Pressing again while it plays starts it over.' },
  { cat: 'System', icon: 'mic-off', color: 'red', name: 'Mute Microphone', a: { type: 'mic', value: 'toggle' }, tip: 'Mutes your microphone in Windows itself, so it is muted in every app at once: Discord, OBS, games and calls. The key glows red in PicoDeck while the mic is muted.' },
  { cat: 'System', icon: 'crop', color: 'teal', name: 'Screenshot', a: { type: 'hotkey', value: 'win+shift+s' } },
  { cat: 'System', icon: 'lock', color: 'gray', name: 'Lock PC', a: { type: 'hotkey', value: 'win+l' } },
  { cat: 'System', icon: 'monitor', color: 'gray', name: 'Show Desktop', a: { type: 'hotkey', value: 'win+d' } },
  { cat: 'System', icon: 'activity', color: 'gray', name: 'Task Manager', a: { type: 'hotkey', value: 'ctrl+shift+esc' } },
  { cat: 'System', icon: 'copy', color: 'gray', name: 'Copy', a: { type: 'hotkey', value: 'ctrl+c' } },
  { cat: 'System', icon: 'clipboard', color: 'gray', name: 'Paste', a: { type: 'hotkey', value: 'ctrl+v' } },
  { cat: 'Open', icon: 'video', color: 'red', name: 'YouTube', a: { type: 'website', value: 'https://www.youtube.com' } },
  { cat: 'Open', icon: 'chat', color: 'purple', name: 'Twitch', a: { type: 'website', value: 'https://www.twitch.tv' } },
  { cat: 'Open', icon: 'folder', color: 'yellow', name: 'File Explorer', a: { type: 'app', value: 'explorer' } },
  { cat: 'Open', icon: 'folder', color: 'orange', name: 'Open Folder', a: { type: 'folder', value: '' }, tip: 'Click Browse and pick a folder, for example your Downloads or your OBS recordings.' },
  { cat: 'Open', icon: 'calculator', color: 'gray', name: 'Calculator', a: { type: 'app', value: 'calc' } },
  { cat: 'Custom', icon: 'globe', color: 'blue', name: 'Website', a: { type: 'website', value: 'https://' } },
  { cat: 'Custom', icon: 'app', color: 'orange', name: 'Open App or File', a: { type: 'app', value: '' } },
  { cat: 'Custom', icon: 'text', color: 'teal', name: 'Type Text', a: { type: 'text', value: '' } },
  { cat: 'Custom', icon: 'keyboard', color: 'gray', name: 'Hotkey', a: { type: 'hotkey', value: '' } },
];

// old (v1) emoji icons / colour names -> new ones
const OLD_ICONS = { '🎙️': 'mic', '🔇': 'volume-mute', '🎧': 'headphones', '🔊': 'volume-up', '🔉': 'volume-down', '⏯️': 'play-pause',
  '⏭️': 'next', '⏮️': 'previous', '🎵': 'music', '🎶': 'music', '⏺️': 'record', '📡': 'broadcast', '🎬': 'scene', '🎥': 'video',
  '📸': 'camera', '🖥️': 'monitor', '💻': 'monitor', '⌨️': 'keyboard', '🎮': 'gamepad', '🕹️': 'gamepad', '💬': 'chat', '⭐': 'star',
  '⚡': 'zap', '🔒': 'lock', '📁': 'folder', '📝': 'text', '🌐': 'globe', '▶️': 'video', '💜': 'chat', '📋': 'copy', '📌': 'clipboard',
  '🧮': 'calculator', '🛠️': 'activity', '🌙': 'moon', '☀️': 'sun', '❤️': 'heart', '✅': 'check', '🚀': 'app', '⏸️': 'pause' };
const OLD_COLORS = { violet: 'indigo', cyan: 'teal', emerald: 'green', amber: 'yellow', rose: 'red', slate: 'gray' };

// ------------------------------------------------------------------ api (real app or browser preview)
const api = window.deck || previewApi();

function previewApi() {
  const k = (label, icon, color, t, d, h) => ({ label, icon, color, auto: true, actions: { TAP: t, DOUBLE: d, HOLD: h } });
  const a = (type, value, name, icon) => ({ type, value, name, icon });
  const cfg = {
    version: 2, buttons: 3, activeProfile: 'p1', settings: { closeToTray: true, startWithWindows: false, welcomed: !/welcome/.test(location.search), ledBrightness: 60, soundVolume: 80, obs: { host: '127.0.0.1', port: 4455, password: '' } },
    profiles: [
      { id: 'p1', name: 'Streaming', apps: ['obs64.exe'], codes: [
        { id: 'c1', name: 'Go live', pattern: ['1.', '1.', '3-'], action: a('hotkey', 'f14', 'Start/Stop Streaming', 'broadcast') },
        { id: 'c2', name: 'Lock PC', pattern: ['2-', '2.'], action: a('hotkey', 'win+l', 'Lock PC', 'lock') },
        { id: 'c3', name: 'Open YouTube', pattern: ['1.', '2.', '3.'], action: a('website', 'https://www.youtube.com', 'YouTube', 'video') },
      ], keys: {
        B1: k('', 'mic-off', 'indigo', a('hotkey', 'ctrl+shift+m', 'Toggle Mute', 'mic-off'), a('media', 'play_pause', 'Play / Pause', 'play-pause'), a('hotkey', 'f11', 'Hotkey', 'keyboard')),
        B2: k('', 'next', 'green', a('media', 'next', 'Next Track', 'next'), a('media', 'previous', 'Previous Track', 'previous'), a('hotkey', 'f14', 'Start/Stop Streaming', 'broadcast')),
        B3: k('', 'volume-up', 'blue', a('media', 'volume_up', 'Volume Up', 'volume-up'), a('media', 'volume_down', 'Volume Down', 'volume-down'), a('media', 'mute', 'Mute Sound', 'volume-mute')),
      } },
      { id: 'p2', name: 'Gaming', apps: [], keys: {} },
    ],
  };
  return {
    init: async () => ({ config: cfg, status: { connected: true, text: 'Connected · USB (COM14)', via: 'usb' }, version: '1.8.0' }),
    save: async () => true,
    test: async (act) => ({ ok: true, result: describe(act) }),
    pickFile: async () => 'C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe',
    exportProfile: async () => true,
    importProfile: async () => null,
    listApps: async () => [{ exe: 'discord.exe', title: 'Discord' }, { exe: 'obs64.exe', title: 'OBS 30' }, { exe: 'spotify.exe', title: 'Spotify' }],
    recordCode: () => new Promise((res) => {
      const seq = ['3.', '3.', '1-', '2.'];
      seq.forEach((_, i) => setTimeout(() => window.__live && window.__live(seq.slice(0, i + 1)), 400 * (i + 1)));
      window.__recRes = res;
      setTimeout(() => res(seq), 2200);
    }),
    cancelRecord: async () => { if (window.__recRes) window.__recRes(null); return true; },
    info: async () => ({ rawFirmware: true }),
    onLive(cb) { window.__live = cb; },
    onDown() {},
    onStatus() {}, onWinState() {}, onActive(cb) { window.__active = cb; },
    onEvent(cb) { window.__press = (key, gesture) => cb({ key, gesture, ok: true, result: 'preview', time: Date.now() }); },
    win: { min() {}, max() {}, close() {} },
    checkUpdate: async () => ({ current: '1.3.0', version: '1.4.0', title: 'PicoDeck 1.4: Updates in the app', notes: '- Update PicoDeck from inside the app\n- No more downloading from the website', available: true, canInstall: true, size: 160000000 }),
    installUpdate: () => new Promise((res) => {
      let p = 0;
      const t = setInterval(() => { p += 0.1; window.__updProg && window.__updProg(Math.min(1, p)); if (p >= 1) { clearInterval(t); window.__updProg('installing'); res({ ok: true }); } }, 200);
    }),
    onUpdate(cb) { if (/update/.test(location.search)) setTimeout(async () => cb(await this.checkUpdate()), 800); },
    onUpdateProgress(cb) { window.__updProg = cb; },
    btScan: () => new Promise((res) => {
      const devs = [{ address: 'A22A09070DF0', name: 'PicoDeck', paired: false, present: true }, { address: '784405D71A02', name: 'JBL GO', paired: true, present: false }, { address: 'B894E795EC0E', name: 'POCO X3 Pro', paired: true, present: true }];
      devs.forEach((d, i) => setTimeout(() => window.__btDev && window.__btDev(d), 300 * (i + 1)));
      setTimeout(() => res({ ok: true }), 1500);
    }),
    btPair: (d) => new Promise((res) => setTimeout(() => res({ ok: true, port: 'COM15', bt: { address: d.address, name: d.name } }), 1200)),
    btForget: async () => ({ ok: true }),
    onBtDevice(cb) { window.__btDev = cb; },
    pickFolder: async () => 'C:\\Users\\you\\Videos',
    pickImage: async () => null,
    micState: async () => ({ muted: false, name: 'Microphone' }),
    onMic(cb) { window.__mic = cb; },
    ledState: async () => ({}),
    onLeds(cb) { window.__leds = cb; },
    pickSound: async () => 'C:\\Users\\you\\Music\\airhorn.mp3',
    obsLists: async () => ({ ok: true, scenes: ['Starting soon', 'Gaming', 'Just chatting'], inputs: ['Mic/Aux', 'Desktop Audio'] }),
    onSound() {},
  };
}

// ------------------------------------------------------------------ state
let cfg = null;
let sel = null;
let gest = 'TAP';
let status = { connected: false, text: '' };
let saveTimer = null;
let clipKey = null;
let recording = null;
let view = 'keys';      // 'keys' | 'codes'
let selCode = null;
let codeRec = null;     // { tokens, target } while a tap code is being recorded
const closedCats = new Set();
const history = { list: [], idx: -1, last: 0 };

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const profile = () => cfg.profiles.find((p) => p.id === cfg.activeProfile) || cfg.profiles[0];
const blankAction = () => ({ type: 'none', value: '', name: '', icon: '' });
const blankKey = () => ({ label: '', icon: '', color: 'gray', auto: true, actions: { TAP: blankAction(), DOUBLE: blankAction(), HOLD: blankAction() } });

function catalogFor(act) { return CATALOG.find((c) => c.a.type === act.type && c.a.value === act.value && c.a.value); }
function actionIcon(act) {
  if (act.icon && ICONS[act.icon]) return act.icon;
  if (OLD_ICONS[act.icon]) return OLD_ICONS[act.icon];
  const c = catalogFor(act);
  return c ? c.icon : TYPE_ICONS[act.type] || 'star';
}
function profileName(id) { const p = cfg.profiles.find((x) => x.id === id); return p ? p.name : 'missing profile'; }
function describe(act) {
  if (!act || act.type === 'none') return 'No action';
  if (act.type === 'media') return (MEDIA.find((m) => m[0] === act.value) || [0, act.value])[1];
  if (act.type === 'profile') return act.value === '__next__' || !act.value ? 'Next profile' : 'Profile: ' + profileName(act.value);
  if (act.type === 'multi') { const n = (act.steps || []).length; return `${n} step${n === 1 ? '' : 's'}`; }
  if (act.type === 'delay') return `Wait ${act.value || 0} ms`;
  if (act.type === 'volume') return `Volume ${act.value || 0} %`;
  if (act.type === 'sound') return act.value ? 'Sound: ' + act.value.split(/[\\/]/).pop() : 'Play sound';
  if (act.type === 'obs') {
    const [k, ...n] = String(act.value || '').split(':');
    const kind = (OBS_KINDS.find((x) => x[0] === k) || [0, 'OBS'])[1].replace('…', '');
    return n.join(':') ? `OBS: ${kind.replace(/^Switch to scene$/, 'scene')} ${n.join(':')}` : 'OBS: ' + kind;
  }
  if (act.type === 'mic') return (MIC_MODES.find((m) => m[0] === act.value) || MIC_MODES[0])[1].replace(' (toggle)', '') + ' microphone';
  if (!act.value) return (TYPES.find((t) => t[0] === act.type) || [0, act.type])[1];
  return act.value;
}
function isEmpty(key) { return !key.icon && !key.label && !key.image && GESTURES.every((g) => key.actions[g.id].type === 'none'); }

function migrate(p) {
  p.keys = p.keys || {};
  p.apps = Array.isArray(p.apps) ? p.apps : [];
  p.codes = Array.isArray(p.codes) ? p.codes : [];
  p.codes.forEach((c) => {
    c.action = Object.assign(blankAction(), c.action || {});
    if (c.action.type === 'multi' && !Array.isArray(c.action.steps)) c.action.steps = [];
  });
  KEY_IDS.forEach((id) => {
    const key = Object.assign(blankKey(), p.keys[id] || {});
    key.actions = Object.assign(blankKey().actions, key.actions || {});
    if (key.icon && !ICONS[key.icon]) key.icon = OLD_ICONS[key.icon] || 'star';
    key.color = OLD_COLORS[key.color] || (COLORS.includes(key.color) ? key.color : 'gray');
    GESTURES.forEach((g) => {
      const a = key.actions[g.id];
      if (a.icon && !ICONS[a.icon]) a.icon = OLD_ICONS[a.icon] || '';
      if (a.type !== 'none' && !a.icon) a.icon = actionIcon(a);
      if (a.type === 'multi' && !Array.isArray(a.steps)) a.steps = [];
    });
    p.keys[id] = key;
  });
  delete p.icon;
}

// ------------------------------------------------------------------ saving + undo
function snapshot() { return JSON.stringify({ profiles: cfg.profiles, buttons: cfg.buttons }); }
function pushHistory() {
  const snap = snapshot();
  if (snap === history.list[history.idx]) return;
  history.list = history.list.slice(0, history.idx + 1);
  if (Date.now() - history.last < 600 && history.idx > 0) history.list[history.idx] = snap;
  else { history.list.push(snap); history.idx++; }
  history.last = Date.now();
  if (history.list.length > 100) { history.list.shift(); history.idx--; }
}
function save(record = true) {
  if (record) pushHistory();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => api.save(cfg), 250);
}
function restore(step) {
  const target = history.idx + step;
  if (target < 0 || target >= history.list.length) { toast(step < 0 ? 'Nothing to undo' : 'Nothing to redo'); return; }
  history.idx = target;
  history.last = 0;
  const s = JSON.parse(history.list[target]);
  cfg.profiles = s.profiles; cfg.buttons = s.buttons;
  if (!cfg.profiles.find((p) => p.id === cfg.activeProfile)) cfg.activeProfile = cfg.profiles[0].id;
  save(false); renderAll();
  toast(step < 0 ? 'Undone' : 'Redone');
}

// ------------------------------------------------------------------ title bar + menus
function renderTitlebar() {
  $('#profileName').textContent = profile().name;
  $('#status').classList.toggle('on', status.connected);
  $('#statusText').textContent = status.connected ? status.text.replace(/^Connected · (USB|Bluetooth) \((COM\d+)\)$/, 'Connected · $1 · $2') : (status.text || 'Not connected');
  $$('#btnCount button').forEach((b) => b.classList.toggle('on', +b.dataset.n === cfg.buttons));
  $('#setTray').checked = !!cfg.settings.closeToTray;
  $('#setStartup').checked = !!cfg.settings.startWithWindows;
  const sp = cfg.settings.speed || 'normal';
  $$('#speed button').forEach((b) => b.classList.toggle('on', b.dataset.s === sp));
  $('#speedHint').textContent = SPEED_HINTS[sp];
}

// Same timings as src/gestures.js
const TIMING = { fast: { longMs: 300, gapMs: 220 }, normal: { longMs: 400, gapMs: 320 }, relaxed: { longMs: 550, gapMs: 480 } };
const SPEED_HINTS = {
  fast: 'Hold = 0.3 s. Double taps must be quick.',
  normal: 'Hold = 0.4 s. Good for most people.',
  relaxed: 'Hold = 0.55 s. More time for double taps and tap codes.',
};

// How fast a key reacts, worked out the same way the app decides it.
function keySpeed(id) {
  const key = profile().keys[id];
  const has = (a) => a && a.type !== 'none';
  const n = id.slice(1);
  if (key.repeat && has(key.actions.TAP)) return { instant: true, text: 'Fires the moment you press it and repeats while you hold it.' };
  const codeStart = profile().codes.some((c) => c.pattern[0] && c.pattern[0][0] === n);
  if (!has(key.actions.DOUBLE) && !has(key.actions.HOLD) && !codeStart) return { instant: true, text: 'Fires the moment you press it.' };
  const t = TIMING[cfg.settings.speed] || TIMING.normal;
  const why = [];
  if (has(key.actions.DOUBLE)) why.push('double tap');
  if (has(key.actions.HOLD)) why.push('hold');
  if (codeStart) why.push('tap codes');
  const wait = has(key.actions.DOUBLE) || codeStart ? `waits ${(t.gapMs / 1000).toFixed(2).replace(/0$/, '')} s after release` : 'fires on release';
  return { instant: false, text: `Tap ${wait} because this key also has ${why.join(' and ')}. Remove those for instant taps.` };
}

function renderProfileMenu() {
  const m = $('#profileMenu');
  m.innerHTML = cfg.profiles.map((p) => `<div class="menu-item" data-id="${p.id}"><span class="tick">${p.id === cfg.activeProfile ? icon('check', 14) : ''}</span><span class="grow">${esc(p.name)}</span>${p.apps.length ? `<span class="hint">${esc(p.apps[0])}${p.apps.length > 1 ? ' +' + (p.apps.length - 1) : ''}</span>` : ''}</div>`).join('')
    + `<div class="menu-sep"></div>
       <div class="menu-item" data-act="new"><span class="tick">${icon('plus', 14)}</span>New profile</div>
       <div class="menu-item" data-act="settings"><span class="tick">${icon('gear', 14)}</span>Profile settings…</div>
       <div class="menu-item" data-act="import"><span class="tick">${icon('download', 14)}</span>Import profile…</div>
       <div class="menu-item" data-act="export"><span class="tick">${icon('upload', 14)}</span>Export profile…</div>
       <div class="menu-sep"></div>
       <div class="menu-item danger ${cfg.profiles.length < 2 ? 'disabled' : ''}" data-act="delete"><span class="tick">${icon('trash', 14)}</span>Delete profile</div>`;
  $$('.menu-item', m).forEach((it) => it.addEventListener('click', async () => {
    closeMenus();
    if (it.dataset.id) { activate(it.dataset.id); return; }
    const act = it.dataset.act;
    if (act === 'new') {
      const p = { id: 'p' + Date.now().toString(36), name: 'Profile ' + (cfg.profiles.length + 1), apps: [], keys: {} };
      migrate(p); cfg.profiles.push(p); cfg.activeProfile = p.id; sel = null; save(); renderAll(); openProfileSettings();
    } else if (act === 'settings') {
      openProfileSettings();
    } else if (act === 'export') {
      if (await api.exportProfile(clone(profile()))) toast(`Exported "${profile().name}"`);
    } else if (act === 'import') {
      try {
        const p = await api.importProfile();
        if (!p) return;
        p.id = 'p' + Date.now().toString(36);
        p.name = (p.name || 'Imported') + (cfg.profiles.some((x) => x.name === p.name) ? ' (copy)' : '');
        migrate(p); cfg.profiles.push(p); cfg.activeProfile = p.id; sel = null; save(); renderAll();
        toast(`Imported "${p.name}"`);
      } catch (e) { toast('Import failed: ' + e.message, true); }
    } else if (act === 'delete' && confirm(`Delete the profile "${profile().name}"? You can undo this with Ctrl+Z.`)) {
      cfg.profiles = cfg.profiles.filter((p) => p.id !== cfg.activeProfile);
      cfg.activeProfile = cfg.profiles[0].id; sel = null; save(); renderAll();
    }
  }));
}

function activate(id) {
  if (cfg.activeProfile === id) return;
  cfg.activeProfile = id; sel = null; selCode = null; save(false); renderAll();
}

function closeMenus() {
  $$('.menu.open').forEach((m) => m.classList.remove('open'));
  $$('.profile-btn.open, .tb-btn.open').forEach((b) => b.classList.remove('open'));
  $('#ctx').classList.remove('open');
}
function toggleMenu(btn, menu, before) {
  const open = !menu.classList.contains('open');
  closeMenus();
  if (open) { if (before) before(); menu.classList.add('open'); btn.classList.add('open'); }
}

// ------------------------------------------------------------------ profile settings dialog
function openProfileSettings() {
  const p = profile();
  const modal = $('#modal');
  const draw = (apps) => {
    modal.innerHTML = `<div class="dialog" role="dialog" aria-label="Profile settings">
      <div class="dlg-head">Profile settings<button class="tb-btn" data-close title="Close">${icon('x', 14)}</button></div>
      <div class="dlg-body">
        <label class="lbl">Name</label>
        <input class="field" id="pName" value="${esc(p.name)}" maxlength="32">
        <label class="lbl" style="margin-top:16px">Switch to this profile automatically when one of these apps is in front</label>
        <div class="app-list" id="appList">${p.apps.length ? p.apps.map((a) => `<span class="app-chip">${esc(a)}<button data-rm="${esc(a)}" title="Remove">${icon('x', 11)}</button></span>`).join('') : '<span class="sub">No apps yet. PicoDeck stays on this profile until you switch.</span>'}</div>
        <div class="row" style="margin-top:8px">
          <select class="field" id="appPick"><option value="">${apps ? 'Choose an open app…' : 'Loading open apps…'}</option>${(apps || []).map((x) => `<option value="${esc(x.exe)}">${esc(x.exe)}  ·  ${esc(x.title.slice(0, 40))}</option>`).join('')}</select>
          <input class="field" id="appManual" placeholder="or type, e.g. game.exe" style="width:180px">
          <button class="btn" id="appAdd">Add</button>
        </div>
        <div class="sub" style="margin-top:6px">When you leave the app, PicoDeck goes back to the profile you were using before.</div>
      </div>
      <div class="dlg-foot"><button class="btn primary" data-close>Done</button></div>
    </div>`;
    $('#pName', modal).addEventListener('input', (e) => { p.name = e.target.value || p.name; save(); renderTitlebar(); });
    $$('[data-rm]', modal).forEach((b) => b.addEventListener('click', () => { p.apps = p.apps.filter((a) => a !== b.dataset.rm); save(); draw(apps); }));
    $('#appAdd', modal).addEventListener('click', () => {
      let v = ($('#appManual', modal).value || $('#appPick', modal).value).trim().toLowerCase();
      if (!v) return;
      if (!v.endsWith('.exe')) v += '.exe';
      const other = cfg.profiles.find((x) => x !== p && x.apps.includes(v));
      if (other) other.apps = other.apps.filter((a) => a !== v);
      if (!p.apps.includes(v)) p.apps.push(v);
      save(); draw(apps);
      if (other) toast(`${v} moved from "${other.name}" to this profile`);
    });
    $$('[data-close]', modal).forEach((b) => b.addEventListener('click', closeModal));
  };
  modal.classList.add('open');
  draw(null);
  api.listApps().then((apps) => { if (modal.classList.contains('open')) draw(apps); });
}
function closeModal() { $('#modal').classList.remove('open'); $('#modal').innerHTML = ''; renderAll(); }

// ------------------------------------------------------------------ keys
function keyHTML(id, key, extra = '') {
  if (isEmpty(key)) return `<div class="key empty ${extra}" data-key="${id}" draggable="true">${icon('plus')}</div>`;
  const marks = ['DOUBLE', 'HOLD'].filter((g) => key.actions[g].type !== 'none').map(() => '<i></i>').join('');
  const title = key.label ? `<span class="k-title">${esc(key.label)}</span>` : '';
  const muted = micMuted && GESTURES.some((g) => key.actions[g.id].type === 'mic');
  // A Mute Microphone key shows mic / mic-off by itself, unless the user picked another icon.
  let ic = key.icon || actionIcon(key.actions.TAP);
  if (key.actions.TAP.type === 'mic' && (ic === 'mic' || ic === 'mic-off')) ic = micMuted ? 'mic-off' : 'mic';
  const face = key.image ? `<img class="k-img" src="${key.image}" alt="" draggable="false">` : icon(ic);
  const led = key.light && key.light !== 'off' ? `<span class="k-led ${ledLevels[id] ? 'lit' : ''}" title="Button light"></span>` : '';
  return `<div class="key c-${key.color} ${key.label ? 'has-title' : ''} ${key.image ? 'has-img' : ''} ${muted ? 'mic-muted' : ''} ${extra}" data-key="${id}" draggable="true">
    <span class="k-marks">${marks}</span>${face}${title}${led}</div>`;
}
let ledLevels = {};     // key -> LED brightness the Pico shows right now
let micMuted = false;   // Windows microphone mute state, shown as a red glow on Mute Microphone keys

// Shrinks a picture to a small square (cover crop) so it fits on a key and keeps the settings file small.
function shrinkImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const S = 160;
      const c = document.createElement('canvas'); c.width = S; c.height = S;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, S, S);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('That file is not a picture PicoDeck can read'));
    img.src = dataUrl;
  });
}

function renderKeys() {
  const p = profile();
  const ids = KEY_IDS.slice(0, cfg.buttons);
  if (sel && !ids.includes(sel)) sel = null;
  const box = $('#keys');
  box.classList.toggle('cols-2', cfg.buttons === 8);
  box.innerHTML = ids.map((id) => keyHTML(id, p.keys[id], id === sel ? 'sel' : '')).join('');
  $$('.key', box).forEach((el) => {
    const id = el.dataset.key;
    el.title = tooltip(id, p.keys[id]);
    el.addEventListener('click', (e) => { e.stopPropagation(); select(id); });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); select(id); openCtx(e.clientX, e.clientY, id); });
    el.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', 'key:' + id));
    dropZone(el, (data) => (data.startsWith('key:') ? swap(data.slice(4), id) : assign(id, gest, CATALOG[+data.slice(4)])));
  });
}

function select(id) { sel = id; renderKeys(); renderInspector(); }

function tooltip(id, key) {
  const n = KEY_IDS.indexOf(id) + 1;
  const lines = GESTURES.filter((g) => key.actions[g.id].type !== 'none').map((g) => `${g.name}: ${key.actions[g.id].name || describe(key.actions[g.id])}`);
  return `Key ${n}${lines.length ? '\n' + lines.join('\n') : ' (empty)'}\nRight-click for more`;
}

function dropZone(el, onDrop) {
  el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('drop'); });
  el.addEventListener('dragleave', () => el.classList.remove('drop'));
  el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('drop'); const d = e.dataTransfer.getData('text/plain'); if (d) onDrop(d); });
}

function swap(a, b) {
  if (a === b) return;
  const p = profile();
  [p.keys[a], p.keys[b]] = [p.keys[b], p.keys[a]];
  sel = b; save(); renderKeys(); renderInspector();
}

function newAction(item) {
  const a = { type: item.a.type, value: item.a.value, name: item.name, icon: item.icon };
  if (a.type === 'multi') a.steps = [];
  if (a.type === 'profile' && !a.value) {
    const other = cfg.profiles.find((p) => p.id !== cfg.activeProfile);
    a.value = other ? other.id : '__next__';
  }
  return a;
}

function assign(id, g, item) {
  if (!item) return;
  if (view === 'codes') {
    const code = profile().codes.find((c) => c.id === selCode);
    if (!code) { toast('Select or record a tap code first.'); return; }
    code.action = newAction(item);
    if (!code.name) code.name = item.name;
    save(); renderCodes(); renderInspector();
    return;
  }
  if (!id) { toast('Select a key first.'); return; }
  const key = profile().keys[id];
  const wasEmpty = isEmpty(key);
  key.actions[g] = newAction(item);
  if ((g === 'TAP' && key.auto) || wasEmpty) { key.icon = item.icon; key.color = item.color; key.label = ''; key.auto = true; }
  sel = id; gest = g;
  save(); renderKeys(); renderInspector();
}

// context menu
function openCtx(x, y, id) {
  closeMenus();
  const m = $('#ctx');
  const key = profile().keys[id];
  m.innerHTML = `<div class="menu-item" data-a="copy"><span class="tick">${icon('copy', 14)}</span><span class="grow">Copy</span><span class="hint">Ctrl+C</span></div>
    <div class="menu-item ${clipKey ? '' : 'disabled'}" data-a="paste"><span class="tick">${icon('clipboard', 14)}</span><span class="grow">Paste</span><span class="hint">Ctrl+V</span></div>
    <div class="menu-sep"></div>
    <div class="menu-item danger ${isEmpty(key) ? 'disabled' : ''}" data-a="clear"><span class="tick">${icon('trash', 14)}</span><span class="grow">Clear key</span><span class="hint">Del</span></div>`;
  m.style.left = Math.min(x, innerWidth - 230) + 'px';
  m.style.top = Math.min(y, innerHeight - 130) + 'px';
  m.classList.add('open');
  $$('.menu-item', m).forEach((it) => it.addEventListener('click', (e) => { e.stopPropagation(); closeMenus(); keyCommand(it.dataset.a, id); }));
}

function keyCommand(cmd, id = sel) {
  if (!id) return;
  const p = profile();
  if (cmd === 'copy') { clipKey = clone(p.keys[id]); toast(`Copied key ${KEY_IDS.indexOf(id) + 1}`); }
  if (cmd === 'paste' && clipKey) { p.keys[id] = clone(clipKey); save(); renderKeys(); renderInspector(); }
  if (cmd === 'clear') { p.keys[id] = blankKey(); save(); renderKeys(); renderInspector(); }
}

// ------------------------------------------------------------------ inspector
function renderInspector() {
  const box = $('#inspector');
  if (view === 'codes') { renderCodeInspector(box); return; }
  if (!sel) { box.innerHTML = '<div class="insp-empty">Select a key to configure its actions.</div>'; return; }
  const key = profile().keys[sel];
  const n = KEY_IDS.indexOf(sel) + 1;
  const act = key.actions[gest];
  const curIcon = key.icon || (isEmpty(key) ? '' : actionIcon(key.actions.TAP));

  const tabs = GESTURES.map((g) => `<button class="tab ${g.id === gest ? 'on' : ''}" data-g="${g.id}">${g.name}${key.actions[g.id].type !== 'none' ? '<span class="dot"></span>' : ''}</button>`).join('');

  let body;
  if (act.type === 'none') {
    body = `<div class="drop-target" id="actDrop"><div>No action for ${GESTURES.find((g) => g.id === gest).name.toLowerCase()}.</div><div>Drag one here from the list on the right, or click it in the list.</div></div>`;
  } else {
    const cat = catalogFor(act) || CATALOG.find((c) => c.a.type === act.type && ['profile', 'multi'].includes(c.a.type));
    body = `<div class="action-head" id="actDrop">
        <div class="a-ico c-${cat ? cat.color : key.color}">${icon(actionIcon(act))}</div>
        <div><div class="a-name">${esc(act.name || 'Action')}</div><div class="a-cat">${esc(cat ? cat.cat : 'Custom')}</div></div>
        <div class="spacer"></div>
        <button class="btn primary" id="testBtn">${icon('playsm')}Test</button>
        <button class="btn ghost" id="removeBtn">Remove</button>
      </div>
      <div class="grid2">
        <label class="lbl">Type</label>
        <select class="field" id="actType">${TYPES.map(([v, t]) => `<option value="${v}" ${v === act.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${act.type === 'multi' ? '' : valueRow(act, 'actValue')}
      </div>
      ${act.type === 'multi' ? stepsEditor(act) : ''}
      ${cat && cat.tip ? `<div class="tip">${esc(cat.tip)}</div>` : ''}`;
  }
  const repeatOn = key.repeat && key.actions.TAP.type !== 'none';
  if (repeatOn && gest !== 'TAP') body = `<div class="tip warn">Repeat while held is on for this key, so ${gest === 'DOUBLE' ? 'double tap' : 'hold'} is off. Turn it off on the Tap tab to use it.</div>` + body;
  const speed = keySpeed(sel);
  const foot = `<div class="key-foot">
      ${gest === 'TAP' && act.type !== 'none' ? `<label class="menu-row check repeat-row"><input type="checkbox" id="kRepeat" ${key.repeat ? 'checked' : ''}><i class="box"></i><span>Repeat while held<small>Great for volume and scrolling. Turns off double tap and hold.</small></span></label>` : ''}
      <div class="speed-note ${speed.instant ? 'fast' : ''}">${icon('zap', 14)}<span>${esc(speed.text)}</span></div>
    </div>`;

  box.innerHTML = `
    <div class="insp-left">
      <div class="insp-id">
        ${keyHTML(sel, key)}
        <div style="flex:1;min-width:0">
          <label class="lbl">Title</label>
          <input class="field" id="kTitle" maxlength="12" placeholder="None" value="${esc(key.label)}">
          <div class="sub">Key ${n} · ${PINS[n - 1]}</div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;min-height:0;flex:1">
        <div class="row" style="justify-content:space-between"><label class="lbl">Icon</label>
          <span class="row">${key.image ? '<button class="btn small ghost" id="kImgDel">Remove picture</button>' : ''}<button class="btn small" id="kImg">${icon('upload', 12)}${key.image ? 'Change picture' : 'Use a picture'}</button></span></div>
        <div class="icon-grid" id="icons">${KEY_ICON_IDS.map((i) => `<button data-i="${i}" class="${i === curIcon ? 'on' : ''}" title="${i}">${icon(i)}</button>`).join('')}</div>
      </div>
      <div>
        <label class="lbl">Background</label>
        <div class="colors" id="colors">${COLORS.map((c) => `<button class="c-${c} ${c === key.color && !isEmpty(key) ? 'on' : ''}" data-c="${c}" title="${c}"></button>`).join('')}</div>
      </div>
      <div>
        <label class="lbl">Button light <span class="lbl-hint">LED on ${LED_PINS[n - 1]}</span></label>
        <div class="light-modes" id="lightModes">${LIGHT_MODES.map(([v, t, tip]) => `<button data-l="${v}" class="${(key.light || 'off') === v ? 'on' : ''}" title="${esc(tip)}">${t}</button>`).join('')}</div>
      </div>
    </div>
    <div class="insp-right">
      <div class="tabs">${tabs}</div>
      <div class="tab-body">${body}</div>
      ${foot}
    </div>`;

  const rep = $('#kRepeat');
  if (rep) rep.addEventListener('change', () => { key.repeat = rep.checked; save(); renderKeys(); renderInspector(); });
  $$('.tab', box).forEach((t) => t.addEventListener('click', () => { gest = t.dataset.g; renderInspector(); }));
  $('#kTitle').addEventListener('input', (e) => { key.label = e.target.value; key.auto = false; save(); renderKeys(); refreshPreview(); });
  $$('#icons button', box).forEach((b) => b.addEventListener('click', () => { key.icon = b.dataset.i; key.image = ''; key.auto = false; save(); renderKeys(); renderInspector(); }));
  $('#kImg').addEventListener('click', async () => {
    try {
      const raw = await api.pickImage();
      if (!raw) return;
      key.image = await shrinkImage(raw);
      key.auto = false;
      save(); renderKeys(); renderInspector();
      toast('Picture added to the key');
    } catch (e) { toast(e.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), true); }
  });
  $$('#lightModes button', box).forEach((b) => b.addEventListener('click', () => {
    key.light = b.dataset.l;
    save(); renderKeys(); renderInspector();
    const m = LIGHT_MODES.find((x) => x[0] === key.light);
    if (key.light !== 'off') toast(`Light: ${m[2]}`);
  }));
  const imgDel = $('#kImgDel');
  if (imgDel) imgDel.addEventListener('click', () => { key.image = ''; save(); renderKeys(); renderInspector(); });
  $$('#colors button', box).forEach((b) => b.addEventListener('click', () => {
    key.color = b.dataset.c; key.auto = false;
    if (!key.icon) key.icon = isEmpty(key) ? 'star' : actionIcon(key.actions.TAP);
    save(); renderKeys(); renderInspector();
  }));
  dropZone($('#actDrop'), (d) => { if (d.startsWith('cat:')) assign(sel, gest, CATALOG[+d.slice(4)]); });

  const test = $('#testBtn');
  if (test) test.addEventListener('click', async () => {
    hitKey(sel, gest);
    const r = await api.test(act);
    toast(r.ok ? r.result : 'Could not run: ' + r.result, !r.ok);
  });
  const remove = $('#removeBtn');
  if (remove) remove.addEventListener('click', () => {
    key.actions[gest] = blankAction();
    if (gest === 'TAP' && key.auto) { key.icon = ''; key.color = 'gray'; }
    save(); renderKeys(); renderInspector();
  });
  const type = $('#actType');
  if (type) type.addEventListener('change', () => {
    const t = type.value;
    const fresh = { type: t, value: t === 'media' ? 'play_pause' : t === 'profile' ? '__next__' : t === 'mic' ? 'toggle' : t === 'obs' ? 'stream' : t === 'volume' ? '30' : '', name: TYPES.find((x) => x[0] === t)[1], icon: TYPE_ICONS[t] };
    if (t === 'multi') fresh.steps = [];
    key.actions[gest] = fresh;
    save(); renderKeys(); renderInspector();
  });
  bindValue(box, 'actValue', act, () => { if (act.type === 'media') act.name = MEDIA.find((m) => m[0] === act.value)[1]; renderKeys(); });
  if (act.type === 'multi') bindSteps(box, act);
}

function refreshPreview() {
  const holder = $('.insp-id .key');
  if (holder) holder.outerHTML = keyHTML(sel, profile().keys[sel]);
}

// value editors (shared by actions and multi-action steps)
function valueRow(act, id) {
  return `<label class="lbl">${valueLabel(act.type)}</label>${valueControl(act, id, true)}`;
}
function valueLabel(t) { return { media: 'Key', hotkey: 'Keys', website: 'Address', app: 'App or file', folder: 'Folder', mic: 'Do', volume: 'Volume', sound: 'Sound file', obs: 'Do', text: 'Text', profile: 'Profile', delay: 'Wait' }[t] || 'Value'; }
function valueControl(act, id, withHint) {
  const t = act.type;
  if (t === 'volume') return `<div class="row"><input class="field" id="${id}" type="number" min="0" max="100" step="5" value="${esc(act.value || '30')}" style="width:90px"><span class="sub">%</span></div>`;
  if (t === 'obs') {
    const [k0, ...n] = String(act.value || 'stream').split(':');
    const k = OBS_KINDS.some((x) => x[0] === k0) ? k0 : 'stream';
    const named = k === 'scene' || k === 'mute';
    return `<div data-obs="${id}"><input type="hidden" id="${id}" value="${esc(act.value || 'stream')}">
      <div class="row"><select class="field obs-k">${OBS_KINDS.map(([v, l]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      ${named ? `<input class="field obs-n" list="${id}-list" spellcheck="false" placeholder="${k === 'scene' ? 'Scene name' : 'Source name, e.g. Mic/Aux'}" value="${esc(n.join(':'))}"><datalist id="${id}-list"></datalist><button class="btn obs-load">Load from OBS</button>` : ''}</div>
      ${withHint ? `<div class="sub">${esc(OBS_TIP)}</div>` : ''}</div>`;
  }
  if (t === 'mic') {
    return `<div><select class="field" id="${id}">${MIC_MODES.map(([v, n]) => `<option value="${v}" ${v === (act.value || 'toggle') ? 'selected' : ''}>${n}</option>`).join('')}</select>${withHint ? '<div class="sub">Mutes the microphone in Windows, so every app hears silence.</div>' : ''}</div>`;
  }
  if (t === 'media') return `<select class="field" id="${id}">${MEDIA.map(([v, n]) => `<option value="${v}" ${v === act.value ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  if (t === 'profile') {
    return `<select class="field" id="${id}"><option value="__next__" ${act.value === '__next__' ? 'selected' : ''}>Next profile</option>${cfg.profiles.map((p) => `<option value="${p.id}" ${p.id === act.value ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`;
  }
  if (t === 'delay') return `<div class="row"><input class="field" id="${id}" type="number" min="0" max="60000" step="50" value="${esc(act.value || '500')}" style="width:110px"><span class="sub">milliseconds</span></div>`;
  const hint = {
    hotkey: 'Click Record and press the keys, or type them separated by +. F13 to F24 are unused by most apps, which makes them good for OBS and games.',
    website: 'Opens in your default browser.',
    app: 'Browse for a program or file, or type a program name such as notepad.',
    folder: 'Opens this folder in File Explorer.',
    sound: 'Plays through your speakers. Change the sound volume in Settings.',
    text: 'Typed wherever the cursor is.',
  }[t];
  const ph = { hotkey: 'ctrl+shift+m', website: 'https://www.example.com', app: 'notepad', folder: 'C:\\Users\\you\\Videos', sound: 'C:\\Users\\you\\Music\\airhorn.mp3', text: 'Text to type' }[t];
  const extra = t === 'hotkey' ? `<button class="btn rec" data-rec="${id}">${icon('dot')}Record</button>`
    : t === 'app' ? `<button class="btn" data-browse="${id}">Browse…</button>`
    : t === 'folder' ? `<button class="btn" data-browse-folder="${id}">Browse…</button>`
    : t === 'sound' ? `<button class="btn" data-browse-sound="${id}">Browse…</button><button class="btn ghost" data-play="${id}" title="Listen">${icon('playsm')}</button>` : '';
  return `<div><div class="row"><input class="field" id="${id}" spellcheck="false" placeholder="${esc(ph)}" value="${esc(act.value)}">${extra}</div>${withHint ? `<div class="sub">${esc(hint)}</div>` : ''}</div>`;
}
function bindValue(root, id, act, after) {
  const el = $('#' + CSS.escape(id), root);
  if (!el) return;
  const commit = () => { act.value = el.value; save(); if (after) after(); };
  el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', commit);
  const rec = $(`[data-rec="${id}"]`, root);
  if (rec) rec.addEventListener('click', () => startRecording(el, rec, commit));
  const browse = $(`[data-browse="${id}"]`, root);
  if (browse) browse.addEventListener('click', async () => { const f = await api.pickFile(); if (f) { el.value = f; commit(); } });
  const browseDir = $(`[data-browse-folder="${id}"]`, root);
  if (browseDir) browseDir.addEventListener('click', async () => { const f = await api.pickFolder(); if (f) { el.value = f; commit(); } });
  const browseSnd = $(`[data-browse-sound="${id}"]`, root);
  if (browseSnd) browseSnd.addEventListener('click', async () => { const f = await api.pickSound(); if (f) { el.value = f; commit(); } });
  const play = $(`[data-play="${id}"]`, root);
  if (play) play.addEventListener('click', async () => { const r = await api.test({ type: 'sound', value: el.value }); if (!r.ok) toast(r.result, true); });
  const obsBox = $(`[data-obs="${id}"]`, root);
  if (obsBox) {
    const kSel = $('.obs-k', obsBox);
    const nIn = $('.obs-n', obsBox);
    const setVal = () => { const k = kSel.value; el.value = k === 'scene' || k === 'mute' ? `${k}:${nIn ? nIn.value.trim() : ''}` : k; commit(); };
    kSel.addEventListener('change', () => { setVal(); renderInspector(); });
    if (nIn) nIn.addEventListener('input', setVal);
    const load = $('.obs-load', obsBox);
    if (load) load.addEventListener('click', async () => {
      load.disabled = true; load.textContent = 'Loading…';
      const r = await api.obsLists();
      load.disabled = false; load.textContent = 'Load from OBS';
      if (!r.ok) { toast(r.error, true); return; }
      const names = kSel.value === 'scene' ? r.scenes : r.inputs;
      $('datalist', obsBox).innerHTML = names.map((x) => `<option value="${esc(x)}">`).join('');
      toast(`Found ${names.length} ${kSel.value === 'scene' ? 'scenes' : 'audio sources'}. Click the box to pick one.`);
      nIn.focus();
    });
  }
}

// multi-action steps
function stepsEditor(act) {
  const rows = act.steps.map((s, i) => `<div class="step" data-i="${i}">
      <span class="step-n">${i + 1}</span>
      <select class="field step-type" data-i="${i}">${STEP_TYPES.map(([v, t]) => `<option value="${v}" ${v === s.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <div class="step-val">${valueControl(s, 'step' + i, false)}</div>
      <button class="tb-btn" data-mv="${i}" data-d="-1" title="Move up" ${i === 0 ? 'disabled' : ''}>${icon('up', 14)}</button>
      <button class="tb-btn" data-mv="${i}" data-d="1" title="Move down" ${i === act.steps.length - 1 ? 'disabled' : ''}>${icon('down', 14)}</button>
      <button class="tb-btn" data-del="${i}" title="Remove step">${icon('x', 14)}</button>
    </div>`).join('');
  return `<div class="steps">${rows || '<div class="sub" style="padding:8px 0">No steps yet.</div>'}
    <div class="row"><button class="btn" id="addStep">${icon('plus')}Add step</button><button class="btn ghost" id="addWait">${icon('timer')}Add wait</button></div></div>`;
}
function bindSteps(root, act) {
  act.steps.forEach((s, i) => bindValue(root, 'step' + i, s, () => { renderKeys(); }));
  $$('.step-type', root).forEach((sel2) => sel2.addEventListener('change', () => {
    const i = +sel2.dataset.i;
    const t = sel2.value;
    act.steps[i] = { type: t, value: t === 'media' ? 'play_pause' : t === 'delay' ? '500' : t === 'mic' ? 'toggle' : t === 'obs' ? 'stream' : t === 'volume' ? '30' : '' };
    save(); renderInspector();
  }));
  $$('[data-mv]', root).forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.mv; const j = i + +b.dataset.d;
    [act.steps[i], act.steps[j]] = [act.steps[j], act.steps[i]];
    save(); renderInspector();
  }));
  $$('[data-del]', root).forEach((b) => b.addEventListener('click', () => { act.steps.splice(+b.dataset.del, 1); save(); renderInspector(); renderKeys(); }));
  $('#addStep', root).addEventListener('click', () => { act.steps.push({ type: 'hotkey', value: '' }); save(); renderInspector(); renderKeys(); });
  $('#addWait', root).addEventListener('click', () => { act.steps.push({ type: 'delay', value: '500' }); save(); renderInspector(); renderKeys(); });
}

// hotkey recorder
const CODE_NAMES = { Space: 'space', Enter: 'enter', NumpadEnter: 'enter', Tab: 'tab', Escape: 'esc', Backspace: 'backspace',
  Delete: 'delete', Insert: 'insert', Home: 'home', End: 'end', PageUp: 'pageup', PageDown: 'pagedown', ArrowUp: 'up',
  ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', PrintScreen: 'printscreen', Minus: 'minus', Equal: 'equals',
  Comma: 'comma', Period: 'period', Slash: 'slash', Pause: 'pause', CapsLock: 'capslock' };
function keyName(e) {
  const c = e.code;
  if (/^Key[A-Z]$/.test(c)) return c.slice(3).toLowerCase();
  if (/^Digit\d$/.test(c)) return c.slice(5);
  if (/^Numpad\d$/.test(c)) return c.slice(6);
  if (/^F\d{1,2}$/.test(c)) return c.toLowerCase();
  return CODE_NAMES[c] || null;
}
function startRecording(input, btn, commit) {
  if (recording) { stopRecording(); return; }
  const before = input.value;
  input.value = '';
  input.placeholder = 'Press the keys now…';
  input.classList.add('recording');
  btn.classList.add('on');
  btn.lastChild.textContent = 'Stop';
  const onKey = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
      input.placeholder = [e.ctrlKey && 'ctrl', e.shiftKey && 'shift', e.altKey && 'alt', e.metaKey && 'win'].filter(Boolean).join('+') + '+…';
      return;
    }
    const k = keyName(e);
    if (!k) return;
    input.value = [e.ctrlKey && 'ctrl', e.shiftKey && 'shift', e.altKey && 'alt', e.metaKey && 'win', k].filter(Boolean).join('+');
    stopRecording(true);
    commit();
  };
  recording = { input, btn, before, onKey };
  window.addEventListener('keydown', onKey, true);
}
function stopRecording(keep) {
  if (!recording) return;
  const { input, btn, before, onKey } = recording;
  window.removeEventListener('keydown', onKey, true);
  if (!keep) input.value = before;
  input.classList.remove('recording');
  input.placeholder = 'ctrl+shift+m';
  btn.classList.remove('on');
  btn.lastChild.textContent = 'Record';
  recording = null;
}

// ------------------------------------------------------------------ tap codes
function patternHTML(seq, big) {
  const keys = profile().keys;
  return `<div class="pattern ${big ? 'big' : ''}">${seq.map((t) => {
    const k = keys['B' + t[0]];
    const color = k && !isEmpty(k) ? k.color : 'gray';
    return `<span class="tok" title="Key ${t[0]}, ${t.endsWith('-') ? 'long' : 'short'} press"><b class="c-${color}">${t[0]}</b><i class="${t.endsWith('-') ? 'dash' : 'dot'}"></i></span>`;
  }).join('')}</div>`;
}

function setView(v) {
  if (view === v) return;
  if (codeRec) cancelCodeRecording();
  view = v;
  $$('#viewSwitch button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  $('#canvas').classList.toggle('codes-view', v === 'codes');
  renderKeys(); renderCodes(); renderInspector();
}

function renderCodes() {
  const box = $('#codes');
  if (view !== 'codes') { box.innerHTML = ''; return; }
  const p = profile();
  if (selCode && !p.codes.find((c) => c.id === selCode)) selCode = null;
  const recorder = codeRec ? `<div class="recorder">
      <div class="rec-title"><span class="rec-dot"></span>Tap your code on the PicoDeck</div>
      <div class="sub">Use short and long presses on any keys. Stop for a moment when you are done.</div>
      ${codeRec.tokens.length ? patternHTML(codeRec.tokens, true) : '<div class="pattern"><span class="sub">Waiting for the first press…</span></div>'}
      <button class="btn ghost" id="cancelRec">Cancel</button>
    </div>` : '';
  const rows = p.codes.map((c) => `<div class="code-row ${c.id === selCode ? 'sel' : ''}" data-id="${c.id}">
      ${patternHTML(c.pattern)}
      <div class="code-name">${esc(c.name || 'Untitled code')}</div>
      <div class="code-act">${c.action.type === 'none' ? 'No action' : esc(c.action.name || describe(c.action))}</div>
    </div>`).join('');
  box.innerHTML = `<div class="codes-head">
      <div><div class="codes-title">Tap codes</div><div class="sub">Tap a rhythm of short and long presses across your keys to run an action. Codes are separate from each key's tap, double tap and hold.</div></div>
      <button class="btn primary" id="newCode" ${codeRec ? 'disabled' : ''}>${icon('plus')}New tap code</button>
    </div>
    ${recorder}
    <div class="code-list">${rows || `<div class="code-empty">No tap codes in this profile yet.<br>Click <b>New tap code</b> and tap a rhythm, for example two quick taps on key 1 and a long press on key 3.</div>`}</div>
    <div class="legend"><span><span class="tok"><i class="dot"></i></span>short press</span><span><span class="tok"><i class="dash"></i></span>long press (about half a second)</span></div>`;
  $('#newCode', box).addEventListener('click', () => startCodeRecording(null));
  const cancel = $('#cancelRec', box);
  if (cancel) cancel.addEventListener('click', cancelCodeRecording);
  $$('.code-row', box).forEach((row) => {
    row.addEventListener('click', () => { selCode = row.dataset.id; renderCodes(); renderInspector(); });
    dropZone(row, (d) => { if (d.startsWith('cat:')) { selCode = row.dataset.id; assign(null, null, CATALOG[+d.slice(4)]); } });
  });
}

async function startCodeRecording(targetId) {
  if (codeRec) return;
  codeRec = { tokens: [], target: targetId };
  renderCodes(); renderInspector();
  const seq = await api.recordCode();
  const rec = codeRec;
  codeRec = null;
  if (!rec) return;
  if (!seq || seq.error) { if (seq && seq.error) toast(seq.error, true); renderCodes(); renderInspector(); return; }
  const problem = codeProblem(seq, rec.target);
  if (problem) { toast(problem, true); renderCodes(); renderInspector(); return; }
  const p = profile();
  let code = p.codes.find((c) => c.id === rec.target);
  if (code) code.pattern = seq;
  else { code = { id: 'c' + Date.now().toString(36), name: '', pattern: seq, action: blankAction() }; p.codes.push(code); }
  selCode = code.id;
  save(); renderCodes(); renderInspector();
  toast(code.action.type === 'none' ? 'Code saved. Now pick an action for it from the list on the right.' : 'Code updated.');
}

function codeProblem(seq, ignoreId) {
  if (seq.length < 2) return 'A tap code needs at least two presses. One press is a normal tap or hold.';
  if (seq.length === 2 && seq[0] === seq[1] && seq[0].endsWith('.')) return 'Two quick taps on one key is the double tap gesture. Try a different rhythm.';
  if (seq.some((t) => +t[0] > cfg.buttons)) return 'That code uses a key that is not set up.';
  const same = profile().codes.find((c) => c.id !== ignoreId && c.pattern.join(' ') === seq.join(' '));
  if (same) return `"${same.name || 'Another code'}" already uses that rhythm.`;
  return '';
}

function cancelCodeRecording() {
  codeRec = null;
  api.cancelRecord();
  renderCodes(); renderInspector();
}

function renderCodeInspector(box) {
  const p = profile();
  const code = p.codes.find((c) => c.id === selCode);
  if (!code) { box.innerHTML = `<div class="insp-empty">${codeRec ? 'Recording a tap code…' : 'Select a tap code, or record a new one.'}</div>`; return; }
  const act = code.action;
  let body;
  if (act.type === 'none') {
    body = `<div class="drop-target" id="actDrop"><div>No action for this code yet.</div><div>Drag one here from the list on the right, or click it in the list.</div></div>`;
  } else {
    const cat = catalogFor(act) || CATALOG.find((c) => c.a.type === act.type && ['profile', 'multi'].includes(c.a.type));
    body = `<div class="action-head" id="actDrop">
        <div class="a-ico c-${cat ? cat.color : 'gray'}">${icon(actionIcon(act))}</div>
        <div><div class="a-name">${esc(act.name || 'Action')}</div><div class="a-cat">${esc(cat ? cat.cat : 'Custom')}</div></div>
        <div class="spacer"></div>
        <button class="btn primary" id="testBtn">${icon('playsm')}Test</button>
        <button class="btn ghost" id="removeBtn">Remove</button>
      </div>
      <div class="grid2">
        <label class="lbl">Type</label>
        <select class="field" id="actType">${TYPES.map(([v, t]) => `<option value="${v}" ${v === act.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${act.type === 'multi' ? '' : valueRow(act, 'actValue')}
      </div>
      ${act.type === 'multi' ? stepsEditor(act) : ''}
      ${cat && cat.tip ? `<div class="tip">${esc(cat.tip)}</div>` : ''}`;
  }
  box.innerHTML = `
    <div class="insp-left">
      <div>
        <label class="lbl">Name</label>
        <input class="field" id="cName" maxlength="32" placeholder="Untitled code" value="${esc(code.name)}">
      </div>
      <div>
        <label class="lbl">Rhythm</label>
        ${patternHTML(code.pattern, true)}
        <div class="sub" style="margin-top:6px">${code.pattern.length} presses</div>
      </div>
      <div class="row" style="margin-top:auto">
        <button class="btn" id="reRec">${icon('dot')}Record again</button>
        <button class="btn ghost" id="delCode">${icon('trash')}Delete</button>
      </div>
    </div>
    <div class="insp-right">
      <div class="tabs"><button class="tab on">Action</button></div>
      <div class="tab-body">${body}</div>
    </div>`;

  $('#cName').addEventListener('input', (e) => { code.name = e.target.value; save(); $$('.code-row.sel .code-name').forEach((n) => { n.textContent = code.name || 'Untitled code'; }); });
  $('#reRec').addEventListener('click', () => startCodeRecording(code.id));
  $('#delCode').addEventListener('click', () => { p.codes = p.codes.filter((c) => c !== code); selCode = null; save(); renderCodes(); renderInspector(); toast('Tap code deleted. Ctrl+Z brings it back.'); });
  dropZone($('#actDrop'), (d) => { if (d.startsWith('cat:')) assign(null, null, CATALOG[+d.slice(4)]); });
  const test = $('#testBtn');
  if (test) test.addEventListener('click', async () => { flashCode(code.id); const r = await api.test(act); toast(r.ok ? r.result : 'Could not run: ' + r.result, !r.ok); });
  const remove = $('#removeBtn');
  if (remove) remove.addEventListener('click', () => { code.action = blankAction(); save(); renderCodes(); renderInspector(); });
  const type = $('#actType');
  if (type) type.addEventListener('change', () => {
    const t = type.value;
    code.action = { type: t, value: t === 'media' ? 'play_pause' : t === 'profile' ? '__next__' : t === 'mic' ? 'toggle' : t === 'obs' ? 'stream' : t === 'volume' ? '30' : '', name: TYPES.find((x) => x[0] === t)[1], icon: TYPE_ICONS[t] };
    if (t === 'multi') code.action.steps = [];
    save(); renderCodes(); renderInspector();
  });
  bindValue(box, 'actValue', act, () => { if (act.type === 'media') act.name = MEDIA.find((m) => m[0] === act.value)[1]; renderCodes(); });
  if (act.type === 'multi') bindSteps(box, act);
}

function flashCode(id) {
  const row = $(`.code-row[data-id="${id}"]`);
  if (row) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
}

// ------------------------------------------------------------------ library
function renderLibrary() {
  const q = $('#search').value.trim().toLowerCase();
  let html = '';
  CATEGORIES.forEach((c) => {
    const items = CATALOG.map((it, i) => [it, i]).filter(([it]) => it.cat === c.id && (!q || (it.name + ' ' + it.cat).toLowerCase().includes(q)));
    if (!items.length) return;
    const closed = closedCats.has(c.id) && !q;
    html += `<div class="cat ${closed ? 'closed' : ''}" data-cat="${c.id}"><span class="chev">${icon('chevron')}</span><span class="cat-ico c-${c.color}">${icon(c.icon)}</span>${c.id}<span class="n">${items.length}</span></div>
      <div class="cat-items ${closed ? 'closed' : ''}">${items.map(([it, i]) => `<div class="item" draggable="true" data-i="${i}" title="Drag onto a key">${icon(it.icon)}<span>${esc(it.name)}</span></div>`).join('')}</div>`;
  });
  const box = $('#library');
  box.innerHTML = html || '<div class="lib-empty">No matching actions</div>';
  $$('.cat', box).forEach((h) => h.addEventListener('click', () => {
    const id = h.dataset.cat; closedCats.has(id) ? closedCats.delete(id) : closedCats.add(id); renderLibrary();
  }));
  $$('.item', box).forEach((el) => {
    el.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', 'cat:' + el.dataset.i));
    el.addEventListener('click', () => assign(sel, gest, CATALOG[+el.dataset.i]));
  });
}

// ------------------------------------------------------------------ feedback
function hitKey(id, g) {
  const el = $(`#keys .key[data-key="${id}"]`);
  if (!el) return;
  el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  if (g) {
    const old = $('.k-gesture', el);
    if (old) old.remove();
    const tag = document.createElement('span');
    tag.className = 'k-gesture';
    tag.textContent = GESTURES.find((x) => x.id === g).name;
    el.appendChild(tag);
    setTimeout(() => tag.remove(), 1100);
  }
}

let toastTimer = null;
function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg; t.classList.toggle('err', !!err); t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ------------------------------------------------------------------ welcome screen (first start)
let welcomeRedraw = null;   // redraws the welcome window when the connection status changes

function openWelcome() {
  const modal = $('#modal');
  let step = 0;
  const STEPS = 4;
  const finish = () => {
    welcomeRedraw = null;
    cfg.settings.welcomed = true;
    save(false);
    closeModal();
  };
  const draw = () => {
    const dots = Array.from({ length: STEPS }, (_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('');
    let body = '';
    if (step === 0) {
      body = `<div class="wl-hero">${icon('zap', 34)}</div>
        <h2 class="wl-title">Welcome to PicoDeck</h2>
        <p class="wl-text">Your Raspberry Pi Pico buttons can now mute Discord, start OBS, control music and anything else on your PC. This takes about a minute to set up.</p>`;
    } else if (step === 1) {
      const ok = status.connected;
      body = `<h2 class="wl-title">Connect your PicoDeck</h2>
        <div class="wl-status ${ok ? 'ok' : ''}">${icon(ok ? 'check' : 'dot', 18)}<span>${ok ? esc(status.text) : 'Plug your PicoDeck into a USB port…'}</span></div>
        <p class="wl-text">${ok ? 'Found it. You can go on.' : 'PicoDeck finds it by itself as soon as it is plugged in. The Pico needs the PicoDeck firmware (main.py) on it.'}</p>
        <div class="row" style="justify-content:center;gap:8px">
          ${ok ? '' : '<button class="btn" id="wlBt">Use Bluetooth instead</button>'}
        </div>`;
    } else if (step === 2) {
      body = `<h2 class="wl-title">How many buttons do you have?</h2>
        <div class="wl-count">${[1, 3, 8].map((n) => `<button class="${cfg.buttons === n ? 'on' : ''}" data-n="${n}"><b>${n}</b><span>${n === 1 ? 'button' : 'buttons'}</span></button>`).join('')}</div>
        <p class="wl-text">You can change this later in Settings.</p>`;
    } else {
      body = `<h2 class="wl-title">How it works</h2>
        <div class="wl-tips">
          <div>${icon('layers', 18)}<span><b>Drag an action</b> from the list on the right onto a key.</span></div>
          <div>${icon('zap', 18)}<span>Every key has a <b>tap</b>, a <b>double tap</b> and a <b>hold</b>, so three actions per button.</span></div>
          <div>${icon('mic-off', 18)}<span>Try <b>Mute Microphone</b>: it mutes you in every app, and the key glows red.</span></div>
          <div>${icon('star', 18)}<span>Click a key to give it an icon, a colour or <b>your own picture</b>.</span></div>
        </div>`;
    }
    modal.innerHTML = `<div class="dialog welcome" role="dialog" aria-label="Welcome to PicoDeck">
      <div class="dlg-body">${body}</div>
      <div class="dlg-foot">
        <button class="btn ghost" id="wlSkip">${step === STEPS - 1 ? '' : 'Skip'}</button>
        <span class="wl-dots">${dots}</span>
        <span class="spacer"></span>
        ${step > 0 ? '<button class="btn" id="wlBack">Back</button>' : ''}
        <button class="btn primary" id="wlNext">${step === STEPS - 1 ? 'Start using PicoDeck' : step === 1 && !status.connected ? 'Later' : 'Next'}</button>
      </div>
    </div>`;
    const skip = $('#wlSkip', modal);
    if (step === STEPS - 1) skip.style.visibility = 'hidden'; else skip.addEventListener('click', finish);
    const back = $('#wlBack', modal);
    if (back) back.addEventListener('click', () => { step--; draw(); });
    $('#wlNext', modal).addEventListener('click', () => { if (step === STEPS - 1) finish(); else { step++; draw(); } });
    const bt = $('#wlBt', modal);
    if (bt) bt.addEventListener('click', () => { welcomeRedraw = null; cfg.settings.welcomed = true; save(false); openBluetooth(); });
    $$('.wl-count button', modal).forEach((b) => b.addEventListener('click', () => { cfg.buttons = +b.dataset.n; save(); renderAll(); draw(); }));
  };
  welcomeRedraw = () => { if (step === 1 && modal.classList.contains('open')) draw(); };
  modal.classList.add('open');
  draw();
}

// ------------------------------------------------------------------ wireless (Bluetooth)
const BT_LIKELY = /picodeck|jdy|^hc-?\d|^bt\d|spp|^hm-?\d|linvor/i;

function renderWireless() {
  const bt = cfg.settings.bt;
  const st = $('#btState');
  if (!st) return;
  st.textContent = bt ? `Bluetooth: ${bt.name}` : 'Bluetooth not set up';
  $('#btSetup').textContent = bt ? 'Change' : 'Set up';
  $('#btHint').textContent = !bt ? 'Use PicoDeck without a cable. You need a Bluetooth module on the Pico.'
    : status.via === 'bt' && status.connected ? 'Connected without a cable.'
    : status.via === 'usb' ? 'Using the USB cable now. Unplug it to switch to Bluetooth.'
    : 'Turn on your PicoDeck and it connects by itself.';
}

function openBluetooth() {
  closeMenus();
  const modal = $('#modal');
  const found = new Map();
  let showAll = false;
  let scanning = false;
  let busy = null;          // address being paired
  let msg = '';
  const draw = () => {
    const list = [...found.values()]
      .filter((d) => showAll || BT_LIKELY.test(d.name || '') || (cfg.settings.bt && d.address === cfg.settings.bt.address))
      .sort((a, b) => (BT_LIKELY.test(b.name) - BT_LIKELY.test(a.name)) || (b.present - a.present) || String(a.name).localeCompare(String(b.name)));
    const cur = cfg.settings.bt;
    modal.innerHTML = `<div class="dialog" role="dialog" aria-label="Wireless PicoDeck">
      <div class="dlg-head">Wireless PicoDeck<button class="tb-btn" data-close title="Close">${icon('x', 14)}</button></div>
      <div class="dlg-body">
        <ol class="bt-steps">
          <li>Power your PicoDeck: a power bank or the USB cable.</li>
          <li>The light on its Bluetooth module blinks. That means it is ready.</li>
          <li>Pick it below. PicoDeck pairs it and connects by itself.</li>
        </ol>
        <div class="bt-list">${list.length ? list.map((d) => {
          const mine = cur && cur.address === d.address;
          const tag = mine ? '<span class="bt-tag good">In use</span>' : d.paired ? '<span class="bt-tag">Paired</span>' : '';
          const label = busy === d.address ? 'Pairing…' : mine ? 'Connected' : 'Use this';
          return `<div class="bt-row ${BT_LIKELY.test(d.name || '') ? 'likely' : ''}">
            <div class="bt-name"><b>${esc(d.name || 'Unnamed device')}</b><span>${d.address.match(/../g).join(':')}${d.present ? '' : ' · not in range'}</span></div>
            ${tag}<button class="btn small ${mine ? '' : 'primary'}" data-use="${d.address}" ${busy || mine ? 'disabled' : ''}>${label}</button></div>`;
        }).join('') : `<div class="bt-empty">${scanning ? 'Searching for Bluetooth devices…' : 'Nothing found. Check that the module is blinking, then search again.'}</div>`}</div>
        <div class="bt-foot">
          <label><input type="checkbox" id="btAll" ${showAll ? 'checked' : ''}>Show all devices</label>
          <span class="spacer"></span>
          <label>PIN <input class="field" id="btPin" value="1234" maxlength="8"></label>
        </div>
        ${msg ? `<div class="sub" style="margin-top:10px">${msg}</div>` : ''}
      </div>
      <div class="dlg-foot">
        ${cur ? '<button class="btn ghost" id="btForget">Forget wireless deck</button><span class="spacer"></span>' : ''}
        <button class="btn" id="btRescan" ${scanning ? 'disabled' : ''}>${scanning ? 'Searching…' : 'Search again'}</button>
        <button class="btn primary" data-close>Done</button>
      </div>
    </div>`;
    const pin = $('#btPin', modal);
    pin.value = modal.dataset.pin || '1234';
    pin.addEventListener('input', () => { modal.dataset.pin = pin.value; });
    $$('[data-close]', modal).forEach((b) => b.addEventListener('click', () => { if (!busy) closeModal(); }));
    $('#btAll', modal).addEventListener('change', (e) => { showAll = e.target.checked; draw(); });
    $('#btRescan', modal).addEventListener('click', search);
    const forget = $('#btForget', modal);
    if (forget) forget.addEventListener('click', async () => {
      await api.btForget();
      cfg.settings.bt = null;
      msg = 'Wireless deck forgotten.';
      renderWireless(); draw();
    });
    $$('[data-use]', modal).forEach((b) => b.addEventListener('click', async () => {
      const d = found.get(b.dataset.use);
      busy = d.address; msg = 'Pairing… this can take up to 20 seconds.'; draw();
      const r = await api.btPair({ address: d.address, name: d.name, pin: modal.dataset.pin || '1234' });
      busy = null;
      if (r.ok) {
        cfg.settings.bt = r.bt;
        d.paired = true;
        msg = `Paired with ${esc(r.bt.name)} on ${esc(r.port)}. PicoDeck now connects to it whenever the USB cable is not plugged in.`;
        toast('Wireless PicoDeck is set up');
      } else {
        msg = `Could not pair: ${esc(r.error)}`;
      }
      renderWireless(); draw();
    }));
  };
  async function search() {
    if (scanning) return;
    scanning = true; draw();
    const r = await api.btScan();
    scanning = false;
    if (r && r.ok === false) msg = 'Bluetooth search failed: ' + esc(r.error);
    if (modal.classList.contains('open')) draw();
  }
  onBtDevice = (d) => {
    const old = found.get(d.address);
    found.set(d.address, Object.assign({}, old, d, { name: d.name || (old && old.name) || '', present: d.present || (old && old.present) }));
    if (modal.classList.contains('open') && !busy) draw();
  };
  modal.classList.add('open');
  search();
}
let onBtDevice = null;   // the open Bluetooth window's handler for found devices

// ------------------------------------------------------------------ updates
let upd = null;            // newest release info from the main process
let appVersion = '';
let updBusy = false;

function showUpdate(u) {
  if (u && !u.error) upd = u;
  const pill = $('#updateBtn');
  pill.hidden = !(upd && upd.available);
  if (upd && upd.available && !updBusy) pill.textContent = `Update to ${upd.version}`;
  $('#updState').textContent = !upd ? `Version ${appVersion}`
    : upd.available ? `Version ${upd.version} is ready` : `Version ${appVersion} · up to date`;
}

function openUpdate() {
  if (!upd || !upd.available) return;
  closeMenus();
  const modal = $('#modal');
  const mb = upd.size ? ` · ${Math.round(upd.size / 1048576)} MB` : '';
  modal.innerHTML = `<div class="dialog" role="dialog" aria-label="Update PicoDeck">
    <div class="dlg-head">${esc(upd.title)}<button class="tb-btn" data-close title="Close">${icon('x', 14)}</button></div>
    <div class="dlg-body">
      <div class="sub">You have ${esc(upd.current)}. The new version is ${esc(upd.version)}${mb}.</div>
      ${upd.notes ? `<div class="upd-notes">${esc(upd.notes.replace(/\r/g, ''))}</div>` : ''}
      <div id="updMsg" class="sub" style="margin-top:12px">${upd.canInstall
        ? 'PicoDeck downloads the update, closes for a moment and opens again by itself. Your keys and profiles stay the same.'
        : 'PicoDeck cannot update itself in this folder. Download the new version from the website instead.'}</div>
      <div class="upd-bar" id="updBar" hidden><i></i></div>
    </div>
    <div class="dlg-foot"><button class="btn ghost" data-close>Later</button><button class="btn primary" id="updGo" ${upd.canInstall ? '' : 'disabled'}>Update now</button></div>
  </div>`;
  modal.classList.add('open');
  $$('[data-close]', modal).forEach((b) => b.addEventListener('click', () => { if (!updBusy) closeModal(); }));
  $('#updGo', modal).addEventListener('click', async () => {
    updBusy = true;
    $('#updGo', modal).disabled = true;
    $$('[data-close]', modal).forEach((b) => { b.disabled = true; });
    $('#updBar', modal).hidden = false;
    $('#updMsg', modal).textContent = 'Downloading…';
    const r = await api.installUpdate();
    if (r && r.error) {
      updBusy = false;
      $('#updMsg', modal).textContent = 'Update failed: ' + r.error;
      $('#updGo', modal).disabled = false;
      $$('[data-close]', modal).forEach((b) => { b.disabled = false; });
    }
  });
}

function onUpdateProgress(p) {
  const pill = $('#updateBtn');
  const msg = $('#updMsg');
  const bar = $('#updBar i');
  if (p === 'installing') {
    pill.textContent = 'Restarting…';
    if (msg) msg.textContent = 'Installing. PicoDeck will open again in a few seconds.';
    if (bar) bar.style.width = '100%';
    return;
  }
  const pct = Math.round(p * 100);
  pill.textContent = `Downloading ${pct}%`;
  if (msg) msg.textContent = `Downloading… ${pct}%`;
  if (bar) bar.style.width = pct + '%';
}

async function manualCheck() {
  const b = $('#updCheck');
  b.disabled = true; b.textContent = 'Checking…';
  const r = await api.checkUpdate();
  b.disabled = false; b.textContent = 'Check now';
  if (r.error) { toast('Could not check for updates: ' + r.error, true); return; }
  showUpdate(r);
  if (r.available) openUpdate(); else toast(`PicoDeck ${appVersion} is the newest version.`);
}

function renderAll() { renderTitlebar(); renderKeys(); renderCodes(); renderInspector(); renderLibrary(); }

// ------------------------------------------------------------------ startup
function isTyping(e) { return ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName); }

function bind() {
  $('#profileChev').innerHTML = icon('chevron', 14);
  $('#settingsBtn').innerHTML = icon('sliders', 16);
  $('#searchIco').innerHTML = icon('search');
  $('#profileBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleMenu($('#profileBtn'), $('#profileMenu'), renderProfileMenu); });
  $('#settingsBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleMenu($('#settingsBtn'), $('#settingsMenu')); });
  $$('.menu').forEach((m) => m.addEventListener('click', (e) => e.stopPropagation()));
  document.addEventListener('click', closeMenus);
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('.key')) e.preventDefault(); });
  $('#modal').addEventListener('mousedown', (e) => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeMenus(); if ($('#modal').classList.contains('open')) closeModal(); return; }
    if (isTyping(e) || recording || $('#modal').classList.contains('open')) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); restore(-1); }
    else if (ctrl && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); restore(1); }
    else if (view === 'codes') { /* key shortcuts only apply to the Keys view */ }
    else if (ctrl && e.key.toLowerCase() === 'c' && sel) { e.preventDefault(); keyCommand('copy'); }
    else if (ctrl && e.key.toLowerCase() === 'v' && sel) { e.preventDefault(); keyCommand('paste'); }
    else if (e.key === 'Delete' && sel) { e.preventDefault(); keyCommand('clear'); }
    else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const ids = KEY_IDS.slice(0, cfg.buttons);
      const step = cfg.buttons === 8 ? { ArrowUp: -2, ArrowDown: 2, ArrowLeft: -1, ArrowRight: 1 }[e.key] : { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      const i = sel ? ids.indexOf(sel) : -1;
      select(ids[Math.max(0, Math.min(ids.length - 1, i + step))]);
    }
  });
  $('#canvas').addEventListener('click', (e) => {
    if (view === 'keys' && (e.target.id === 'canvas' || e.target.id === 'canvasNote')) { sel = null; renderKeys(); renderInspector(); }
  });
  $$('#viewSwitch button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); setView(b.dataset.v); }));
  $('#wMin').addEventListener('click', () => api.win.min());
  $('#wMax').addEventListener('click', () => api.win.max());
  $('#wClose').addEventListener('click', () => api.win.close());
  $('#search').addEventListener('input', renderLibrary);
  $$('#btnCount button').forEach((b) => b.addEventListener('click', () => { cfg.buttons = +b.dataset.n; save(); renderAll(); }));
  $('#setTray').addEventListener('change', (e) => { cfg.settings.closeToTray = e.target.checked; save(false); });
  $('#setStartup').addEventListener('change', (e) => { cfg.settings.startWithWindows = e.target.checked; save(false); });
  $$('#speed button').forEach((b) => b.addEventListener('click', () => { cfg.settings.speed = b.dataset.s; save(false); renderTitlebar(); renderInspector(); }));
  $('#updateBtn').addEventListener('click', openUpdate);
  $('#updCheck').addEventListener('click', manualCheck);
  $('#btSetup').addEventListener('click', openBluetooth);
  const sv = $('#sndVol');
  sv.value = cfg.settings.soundVolume ?? 80;
  $('#sndVolVal').textContent = sv.value + ' %';
  sv.addEventListener('input', () => { cfg.settings.soundVolume = +sv.value; $('#sndVolVal').textContent = sv.value + ' %'; save(false); });
  const o = cfg.settings.obs || {};
  $('#obsHost').value = o.host || '127.0.0.1';
  $('#obsPort').value = o.port || 4455;
  $('#obsPass').value = o.password || '';
  const saveObs = () => { cfg.settings.obs = { host: $('#obsHost').value.trim() || '127.0.0.1', port: +$('#obsPort').value || 4455, password: $('#obsPass').value }; save(false); };
  ['#obsHost', '#obsPort', '#obsPass'].forEach((s) => $(s).addEventListener('change', saveObs));
  $('#obsTest').addEventListener('click', async () => {
    saveObs();
    const b = $('#obsTest'); b.disabled = true; b.textContent = '…';
    await new Promise((r) => setTimeout(r, 300));
    const r = await api.obsLists();
    b.disabled = false; b.textContent = 'Test';
    toast(r.ok ? `Connected to OBS: ${r.scenes.length} scenes, ${r.inputs.length} sources` : r.error, !r.ok);
  });
  const lb = $('#ledBright');
  lb.value = cfg.settings.ledBrightness || 60;
  $('#ledBrightVal').textContent = lb.value + ' %';
  lb.addEventListener('input', () => { cfg.settings.ledBrightness = +lb.value; $('#ledBrightVal').textContent = lb.value + ' %'; save(false); });
}

async function start() {
  const init = await api.init();
  cfg = init.config;
  cfg.profiles.forEach(migrate);
  status = init.status;
  appVersion = init.version;
  $('#version').textContent = 'PicoDeck ' + init.version;
  bind();
  showUpdate(null);
  api.onUpdate((u) => { const first = !upd || !upd.available; showUpdate(u); if (first && u.available) toast(`PicoDeck ${u.version} is ready. Click Update at the bottom right.`); });
  api.onUpdateProgress(onUpdateProgress);
  api.onBtDevice((d) => { if (onBtDevice) onBtDevice(d); });
  renderWireless();
  api.onMic((m) => { if (m.muted !== micMuted) { micMuted = m.muted; renderKeys(); } });
  const showLeds = (l) => {
    if (JSON.stringify(l) === JSON.stringify(ledLevels)) return;
    ledLevels = l || {};
    $$('#keys .key').forEach((el) => { const d = $('.k-led', el); if (d) d.classList.toggle('lit', !!ledLevels[el.dataset.key]); });
  };
  api.onLeds(showLeds);
  let sound = null;   // the sound playing now (a new press restarts it)
  api.onSound(({ url, volume }) => {
    if (sound) sound.pause();
    sound = new Audio(url);
    sound.volume = Math.max(0, Math.min(1, volume));
    sound.play().catch((e) => toast('Could not play the sound: ' + e.message, true));
  });
  api.ledState().then(showLeds);
  api.micState().then((m) => { if (m && m.muted !== micMuted) { micMuted = m.muted; renderKeys(); } });
  if (!cfg.settings.welcomed) openWelcome();
  renderAll();
  pushHistory();
  save(false);
  api.onStatus((s) => { status = s; renderTitlebar(); renderWireless(); if (welcomeRedraw) welcomeRedraw(); });
  api.onActive(({ id, reason }) => {
    if (!cfg.profiles.find((p) => p.id === id)) return;
    cfg.activeProfile = id; sel = null; selCode = null;
    renderAll();
    toast(reason);
  });
  api.onLive((tokens) => { if (codeRec) { codeRec.tokens = tokens; renderCodes(); } });
  api.onDown(({ key }) => { const el = $(`#keys .key[data-key="${key}"]`); if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } });
  api.onEvent((ev) => {
    const t = new Date(ev.time).toLocaleTimeString();
    const sb = $('#lastEvent');
    sb.className = ev.ok ? '' : 'err';
    if (ev.code) {
      const pat = ev.pattern.map((x) => x[0] + (x.endsWith('-') ? '—' : '·')).join(' ');
      if (ev.id) flashCode(ev.id);
      sb.textContent = ev.id
        ? `${t}   Tap code ${pat} "${ev.name || 'Untitled'}": ${ev.ok ? ev.result : 'failed (' + ev.result + ')'}`
        : `${t}   ${pat}: ${ev.result}`;
      if (ev.id) toast(`${ev.name || 'Tap code'}: ${ev.ok ? ev.result : ev.result}`, !ev.ok);
      return;
    }
    hitKey(ev.key, ev.gesture);
    const g = GESTURES.find((x) => x.id === ev.gesture).name;
    sb.textContent = `${t}   Key ${ev.key.slice(1)}, ${g.toLowerCase()}: ${ev.ok ? ev.result : 'failed (' + ev.result + ')'}`;
  });
}

start();
