// Loads / saves PicoDeck settings (in %APPDATA%\PicoDeck\config.json).
const fs = require('fs');
const path = require('path');

const KEY_IDS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'];
const GESTURES = ['TAP', 'DOUBLE', 'HOLD'];
// Button light modes: off, glow while pressed, glow while the mic is muted, always on, switch on/off with each press
const LIGHT_MODES = ['off', 'press', 'mic', 'on', 'toggle'];

function emptyKey() {
  return { label: '', icon: '', color: 'gray', auto: true, repeat: false, actions: { TAP: none(), DOUBLE: none(), HOLD: none() } };
}
function none() { return { type: 'none', value: '', name: '', icon: '' }; }

function defaultConfig() {
  const keys = {
    B1: {
      label: '', icon: 'mic-off', color: 'indigo', auto: true,
      actions: {
        TAP: { type: 'hotkey', value: 'ctrl+shift+m', name: 'Toggle Mute', icon: 'mic-off' },
        DOUBLE: { type: 'media', value: 'play_pause', name: 'Play / Pause', icon: 'play-pause' },
        HOLD: { type: 'hotkey', value: 'f11', name: 'Hotkey', icon: 'keyboard' },
      },
    },
    B2: {
      label: '', icon: 'next', color: 'green', auto: true,
      actions: {
        TAP: { type: 'media', value: 'next', name: 'Next Track', icon: 'next' },
        DOUBLE: { type: 'media', value: 'previous', name: 'Previous Track', icon: 'previous' },
        HOLD: { type: 'hotkey', value: 'f14', name: 'Start/Stop Streaming', icon: 'broadcast' },
      },
    },
    B3: {
      label: '', icon: 'volume-up', color: 'blue', auto: true,
      actions: {
        TAP: { type: 'media', value: 'volume_up', name: 'Volume Up', icon: 'volume-up' },
        DOUBLE: { type: 'media', value: 'volume_down', name: 'Volume Down', icon: 'volume-down' },
        HOLD: { type: 'media', value: 'mute', name: 'Mute Sound', icon: 'volume-mute' },
      },
    },
  };
  return {
    version: 2,
    buttons: 3,
    activeProfile: 'p1',
    settings: { closeToTray: true, startWithWindows: false, speed: 'normal' },
    profiles: [{ id: 'p1', name: 'Streaming', keys }],
  };
}

function normalize(cfg) {
  const base = defaultConfig();
  if (!cfg || typeof cfg !== 'object' || !Array.isArray(cfg.profiles) || !cfg.profiles.length) cfg = base;
  cfg.version = 2;
  cfg.buttons = [1, 3, 8].includes(+cfg.buttons) ? +cfg.buttons : 3;
  cfg.settings = Object.assign({}, base.settings, cfg.settings || {});
  if (!['fast', 'normal', 'relaxed'].includes(cfg.settings.speed)) cfg.settings.speed = 'normal';
  cfg.settings.welcomed = !!cfg.settings.welcomed;
  const o = cfg.settings.obs || {};
  cfg.settings.obs = { host: String(o.host || '127.0.0.1').trim() || '127.0.0.1', port: parseInt(o.port, 10) || 4455, password: String(o.password || '') };
  const sv = parseInt(cfg.settings.soundVolume, 10);
  cfg.settings.soundVolume = Number.isFinite(sv) ? Math.max(0, Math.min(100, sv)) : 80;
  const lb = parseInt(cfg.settings.ledBrightness, 10);
  cfg.settings.ledBrightness = Number.isFinite(lb) ? Math.max(5, Math.min(100, lb)) : 60;
  const bt = cfg.settings.bt;
  cfg.settings.bt = bt && /^[0-9A-F]{12}$/.test(String(bt.address)) ? { address: String(bt.address), name: String(bt.name || 'PicoDeck') } : null;
  for (const p of cfg.profiles) {
    p.id = p.id || 'p' + Math.random().toString(36).slice(2, 8);
    p.name = p.name || 'Profile';
    p.apps = Array.isArray(p.apps) ? p.apps.map((a) => String(a).toLowerCase()) : [];
    p.codes = Array.isArray(p.codes)
      ? p.codes.filter((c) => c && Array.isArray(c.pattern) && c.pattern.length).map((c) => ({
        id: c.id || 'c' + Math.random().toString(36).slice(2, 8),
        name: c.name || '',
        pattern: c.pattern.map(String),
        action: Object.assign(none(), c.action || {}),
      }))
      : [];
    p.keys = p.keys || {};
    for (const k of KEY_IDS) {
      const key = Object.assign(emptyKey(), p.keys[k] || {});
      key.actions = Object.assign({}, emptyKey().actions, key.actions || {});
      for (const g of GESTURES) key.actions[g] = Object.assign(none(), key.actions[g] || {});
      key.repeat = !!key.repeat;
      if (!LIGHT_MODES.includes(key.light)) key.light = 'off';
      key.image = typeof key.image === 'string' && key.image.startsWith('data:image/') && key.image.length < 400000 ? key.image : '';
      p.keys[k] = key;
    }
  }
  if (!cfg.profiles.find((p) => p.id === cfg.activeProfile)) cfg.activeProfile = cfg.profiles[0].id;
  return cfg;
}

function load(file) {
  try {
    return normalize(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return normalize(defaultConfig());
  }
}

function save(file, cfg) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2));
  fs.renameSync(tmp, file);
}

module.exports = { load, save, normalize, defaultConfig, KEY_IDS, GESTURES, LIGHT_MODES };
