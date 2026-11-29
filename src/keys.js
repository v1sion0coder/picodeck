// Sends real key presses to Windows (hotkeys + media keys) via user32.dll.
const koffi = require('koffi');

const user32 = koffi.load('user32.dll');
const keybd_event = user32.func(
  'void __stdcall keybd_event(uint8_t bVk, uint8_t bScan, uint32_t dwFlags, uintptr_t dwExtraInfo)'
);

const KEYUP = 0x0002;
const EXTENDED = 0x0001;

const MODS = { ctrl: 0x11, control: 0x11, shift: 0x10, alt: 0x12, win: 0x5b, windows: 0x5b, cmd: 0x5b };
const NAMED = {
  enter: 0x0d, return: 0x0d, esc: 0x1b, escape: 0x1b, tab: 0x09, space: 0x20, backspace: 0x08,
  delete: 0x2e, del: 0x2e, insert: 0x2d, ins: 0x2d, home: 0x24, end: 0x23,
  pageup: 0x21, pgup: 0x21, page_up: 0x21, pagedown: 0x22, pgdn: 0x22, page_down: 0x22,
  up: 0x26, down: 0x28, left: 0x25, right: 0x27,
  printscreen: 0x2c, print_screen: 0x2c, prtsc: 0x2c, pause: 0x13, capslock: 0x14,
  minus: 0xbd, plus: 0xbb, equals: 0xbb, comma: 0xbc, period: 0xbe, slash: 0xbf,
};
const MEDIA = {
  play_pause: 0xb3, next: 0xb0, previous: 0xb1, stop: 0xb2,
  volume_up: 0xaf, volume_down: 0xae, mute: 0xad,
};
const EXTENDED_KEYS = new Set([0x2e, 0x2d, 0x24, 0x23, 0x21, 0x22, 0x26, 0x28, 0x25, 0x27, 0x5b,
  ...Object.values(MEDIA)]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function toVk(name) {
  const n = name.trim().toLowerCase();
  if (MODS[n]) return MODS[n];
  if (NAMED[n]) return NAMED[n];
  const f = /^f(\d{1,2})$/.exec(n);
  if (f && +f[1] >= 1 && +f[1] <= 24) return 0x6f + +f[1];
  if (/^[a-z0-9]$/.test(n)) return n.toUpperCase().charCodeAt(0);
  throw new Error(`Unknown key "${name.trim()}"`);
}

function press(vk) { keybd_event(vk, 0, EXTENDED_KEYS.has(vk) ? EXTENDED : 0, 0); }
function release(vk) { keybd_event(vk, 0, (EXTENDED_KEYS.has(vk) ? EXTENDED : 0) | KEYUP, 0); }

async function hotkey(combo) {
  const vks = combo.split('+').filter((s) => s.trim()).map(toVk);
  if (!vks.length) throw new Error('Empty hotkey');
  vks.forEach(press);
  await sleep(35);
  [...vks].reverse().forEach(release);
}

async function media(name) {
  const vk = MEDIA[name];
  if (!vk) throw new Error(`Unknown media key "${name}"`);
  press(vk);
  await sleep(20);
  release(vk);
}

module.exports = { hotkey, media, toVk, MEDIA };
