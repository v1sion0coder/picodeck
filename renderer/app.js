/* PicoDeck - window logic */
'use strict';

// ------------------------------------------------------------------ data
const KEY_IDS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'];
const PINS = ['Pin 20 (GP15)', 'Pin 17 (GP13)', 'Pin 16 (GP12)', 'Pin 15 (GP11)',
  'Pin 14 (GP10)', 'Pin 12 (GP9)', 'Pin 11 (GP8)', 'Pin 10 (GP7)'];
const GESTURES = [{ id: 'TAP', name: 'Tap' }, { id: 'DOUBLE', name: 'Double tap' }, { id: 'HOLD', name: 'Hold' }];
const COLORS = ['gray', 'black', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink'];
const TYPES = [['hotkey', 'Hotkey'], ['media', 'Media key'], ['website', 'Open website'], ['app', 'Open app or file'],
  ['text', 'Type text'], ['profile', 'Switch profile'], ['multi', 'Multi action']];
const STEP_TYPES = [['hotkey', 'Hotkey'], ['media', 'Media key'], ['website', 'Open website'], ['app', 'Open app or file'],
  ['text', 'Type text'], ['delay', 'Wait']];
const TYPE_ICONS = { hotkey: 'keyboard', media: 'music', website: 'globe', app: 'app', text: 'text', profile: 'layers', multi: 'list', delay: 'timer' };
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
  { cat: 'OBS Studio', icon: 'record', color: 'black', name: 'Start/Stop Recording', a: { type: 'hotkey', value: 'f13' }, tip: 'In OBS, open Settings > Hotkeys, click Start Recording and press this key on your PicoDeck.' },
  { cat: 'OBS Studio', icon: 'broadcast', color: 'black', name: 'Start/Stop Streaming', a: { type: 'hotkey', value: 'f14' }, tip: 'In OBS, open Settings > Hotkeys, click Start Streaming and press this key on your PicoDeck.' },
  { cat: 'OBS Studio', icon: 'scene', color: 'black', name: 'Switch Scene', a: { type: 'hotkey', value: 'f15' }, tip: 'In OBS, open Settings > Hotkeys, find the scene and press this key on your PicoDeck.' },
  { cat: 'OBS Studio', icon: 'pause', color: 'black', name: 'Pause Recording', a: { type: 'hotkey', value: 'f16' }, tip: 'In OBS, open Settings > Hotkeys, click Pause Recording and press this key on your PicoDeck.' },
  { cat: 'Media', icon: 'play-pause', color: 'green', name: 'Play / Pause', a: { type: 'media', value: 'play_pause' } },
  { cat: 'Media', icon: 'next', color: 'green', name: 'Next Track', a: { type: 'media', value: 'next' } },
  { cat: 'Media', icon: 'previous', color: 'green', name: 'Previous Track', a: { type: 'media', value: 'previous' } },
  { cat: 'Media', icon: 'volume-up', color: 'blue', name: 'Volume Up', a: { type: 'media', value: 'volume_up' } },
  { cat: 'Media', icon: 'volume-down', color: 'blue', name: 'Volume Down', a: { type: 'media', value: 'volume_down' } },
  { cat: 'Media', icon: 'volume-mute', color: 'blue', name: 'Mute Sound', a: { type: 'media', value: 'mute' } },
  { cat: 'System', icon: 'crop', color: 'teal', name: 'Screenshot', a: { type: 'hotkey', value: 'win+shift+s' } },
  { cat: 'System', icon: 'lock', color: 'gray', name: 'Lock PC', a: { type: 'hotkey', value: 'win+l' } },
  { cat: 'System', icon: 'monitor', color: 'gray', name: 'Show Desktop', a: { type: 'hotkey', value: 'win+d' } },
  { cat: 'System', icon: 'activity', color: 'gray', name: 'Task Manager', a: { type: 'hotkey', value: 'ctrl+shift+esc' } },
  { cat: 'System', icon: 'copy', color: 'gray', name: 'Copy', a: { type: 'hotkey', value: 'ctrl+c' } },
  { cat: 'System', icon: 'clipboard', color: 'gray', name: 'Paste', a: { type: 'hotkey', value: 'ctrl+v' } },
  { cat: 'Open', icon: 'video', color: 'red', name: 'YouTube', a: { type: 'website', value: 'https://www.youtube.com' } },
  { cat: 'Open', icon: 'chat', color: 'purple', name: 'Twitch', a: { type: 'website', value: 'https://www.twitch.tv' } },
  { cat: 'Open', icon: 'folder', color: 'yellow', name: 'File Explorer', a: { type: 'app', value: 'explorer' } },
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
    version: 2, buttons: 3, activeProfile: 'p1', settings: { closeToTray: true, startWithWindows: false },
    profiles: [
      { id: 'p1', name: 'Streaming', apps: ['obs64.exe'], keys: {
        B1: k('', 'mic-off', 'indigo', a('hotkey', 'ctrl+shift+m', 'Toggle Mute', 'mic-off'), a('media', 'play_pause', 'Play / Pause', 'play-pause'), a('hotkey', 'f11', 'Hotkey', 'keyboard')),
        B2: k('', 'next', 'green', a('media', 'next', 'Next Track', 'next'), a('media', 'previous', 'Previous Track', 'previous'), a('hotkey', 'f14', 'Start/Stop Streaming', 'broadcast')),
        B3: k('', 'volume-up', 'blue', a('media', 'volume_up', 'Volume Up', 'volume-up'), a('media', 'volume_down', 'Volume Down', 'volume-down'), a('media', 'mute', 'Mute Sound', 'volume-mute')),
      } },
      { id: 'p2', name: 'Gaming', apps: [], keys: {} },
    ],
  };
  return {
    init: async () => ({ config: cfg, status: { connected: true, text: 'Connected · COM14' }, version: '1.1.0' }),
    save: async () => true,
    test: async (act) => ({ ok: true, result: describe(act) }),
    pickFile: async () => 'C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe',
    exportProfile: async () => true,
    importProfile: async () => null,
    listApps: async () => [{ exe: 'discord.exe', title: 'Discord' }, { exe: 'obs64.exe', title: 'OBS 30' }, { exe: 'spotify.exe', title: 'Spotify' }],
    onStatus() {}, onWinState() {}, onActive(cb) { window.__active = cb; },
    onEvent(cb) { window.__press = (key, gesture) => cb({ key, gesture, ok: true, result: 'preview', time: Date.now() }); },
    win: { min() {}, max() {}, close() {} },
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
  if (!act.value) return (TYPES.find((t) => t[0] === act.type) || [0, act.type])[1];
  return act.value;
}
function isEmpty(key) { return !key.icon && !key.label && GESTURES.every((g) => key.actions[g.id].type === 'none'); }

function migrate(p) {
  p.keys = p.keys || {};
  p.apps = Array.isArray(p.apps) ? p.apps : [];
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
  $('#statusText').textContent = status.connected ? status.text.replace('Connected · ', 'Connected (') + ')' : (status.text || 'Not connected');
  $$('#btnCount button').forEach((b) => b.classList.toggle('on', +b.dataset.n === cfg.buttons));
  $('#setTray').checked = !!cfg.settings.closeToTray;
  $('#setStartup').checked = !!cfg.settings.startWithWindows;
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
  cfg.activeProfile = id; sel = null; save(false); renderAll();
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
  return `<div class="key c-${key.color} ${key.label ? 'has-title' : ''} ${extra}" data-key="${id}" draggable="true">
    <span class="k-marks">${marks}</span>${icon(key.icon || actionIcon(key.actions.TAP))}${title}</div>`;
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
        <label class="lbl">Icon</label>
        <div class="icon-grid" id="icons">${KEY_ICON_IDS.map((i) => `<button data-i="${i}" class="${i === curIcon ? 'on' : ''}" title="${i}">${icon(i)}</button>`).join('')}</div>
      </div>
      <div>
        <label class="lbl">Background</label>
        <div class="colors" id="colors">${COLORS.map((c) => `<button class="c-${c} ${c === key.color && !isEmpty(key) ? 'on' : ''}" data-c="${c}" title="${c}"></button>`).join('')}</div>
      </div>
    </div>
    <div class="insp-right">
      <div class="tabs">${tabs}</div>
      <div class="tab-body">${body}</div>
    </div>`;

  $$('.tab', box).forEach((t) => t.addEventListener('click', () => { gest = t.dataset.g; renderInspector(); }));
  $('#kTitle').addEventListener('input', (e) => { key.label = e.target.value; key.auto = false; save(); renderKeys(); refreshPreview(); });
  $$('#icons button', box).forEach((b) => b.addEventListener('click', () => { key.icon = b.dataset.i; key.auto = false; save(); renderKeys(); renderInspector(); }));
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
    const fresh = { type: t, value: t === 'media' ? 'play_pause' : t === 'profile' ? '__next__' : '', name: TYPES.find((x) => x[0] === t)[1], icon: TYPE_ICONS[t] };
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
function valueLabel(t) { return { media: 'Key', hotkey: 'Keys', website: 'Address', app: 'App or file', text: 'Text', profile: 'Profile', delay: 'Wait' }[t] || 'Value'; }
function valueControl(act, id, withHint) {
  const t = act.type;
  if (t === 'media') return `<select class="field" id="${id}">${MEDIA.map(([v, n]) => `<option value="${v}" ${v === act.value ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  if (t === 'profile') {
    return `<select class="field" id="${id}"><option value="__next__" ${act.value === '__next__' ? 'selected' : ''}>Next profile</option>${cfg.profiles.map((p) => `<option value="${p.id}" ${p.id === act.value ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`;
  }
  if (t === 'delay') return `<div class="row"><input class="field" id="${id}" type="number" min="0" max="60000" step="50" value="${esc(act.value || '500')}" style="width:110px"><span class="sub">milliseconds</span></div>`;
  const hint = {
    hotkey: 'Click Record and press the keys, or type them separated by +. F13 to F24 are unused by most apps, which makes them good for OBS and games.',
    website: 'Opens in your default browser.',
    app: 'Browse for a program or file, or type a program name such as notepad.',
    text: 'Typed wherever the cursor is.',
  }[t];
  const ph = { hotkey: 'ctrl+shift+m', website: 'https://www.example.com', app: 'notepad', text: 'Text to type' }[t];
  const extra = t === 'hotkey' ? `<button class="btn rec" data-rec="${id}">${icon('dot')}Record</button>`
    : t === 'app' ? `<button class="btn" data-browse="${id}">Browse…</button>` : '';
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
    act.steps[i] = { type: t, value: t === 'media' ? 'play_pause' : t === 'delay' ? '500' : '' };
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

function renderAll() { renderTitlebar(); renderKeys(); renderInspector(); renderLibrary(); }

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
  $('#canvas').addEventListener('click', (e) => { if (e.target.id === 'canvas' || e.target.id === 'canvasNote') { sel = null; renderKeys(); renderInspector(); } });
  $('#wMin').addEventListener('click', () => api.win.min());
  $('#wMax').addEventListener('click', () => api.win.max());
  $('#wClose').addEventListener('click', () => api.win.close());
  $('#search').addEventListener('input', renderLibrary);
  $$('#btnCount button').forEach((b) => b.addEventListener('click', () => { cfg.buttons = +b.dataset.n; save(); renderAll(); }));
  $('#setTray').addEventListener('change', (e) => { cfg.settings.closeToTray = e.target.checked; save(false); });
  $('#setStartup').addEventListener('change', (e) => { cfg.settings.startWithWindows = e.target.checked; save(false); });
}

async function start() {
  const init = await api.init();
  cfg = init.config;
  cfg.profiles.forEach(migrate);
  status = init.status;
  $('#version').textContent = 'PicoDeck ' + init.version;
  bind();
  renderAll();
  pushHistory();
  save(false);
  api.onStatus((s) => { status = s; renderTitlebar(); });
  api.onActive(({ id, reason }) => {
    if (!cfg.profiles.find((p) => p.id === id)) return;
    cfg.activeProfile = id; sel = null;
    renderAll();
    toast(reason);
  });
  api.onEvent((ev) => {
    hitKey(ev.key, ev.gesture);
    const g = GESTURES.find((x) => x.id === ev.gesture).name;
    const t = new Date(ev.time).toLocaleTimeString();
    const sb = $('#lastEvent');
    sb.className = ev.ok ? '' : 'err';
    sb.textContent = `${t}   Key ${ev.key.slice(1)}, ${g.toLowerCase()}: ${ev.ok ? ev.result : 'failed (' + ev.result + ')'}`;
  });
}

start();
