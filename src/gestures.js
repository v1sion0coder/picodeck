// Turns raw button presses into a sequence of tokens, e.g. ["1.", "1.", "3-"]
//   "1." = short press on key 1,  "3-" = long press on key 3.
//
// Speed rules: the recognizer never waits when nothing else could follow.
//   - A key whose only action is Tap (or that repeats while held) fires on PRESS.
//   - A hold fires the moment the hold time is reached, while still held.
//   - A tap fires on release unless a double tap or tap code could still follow.
//   - Pressing a key that cannot continue a waiting sequence ends it right away.
// The planner (from main.js) answers what could follow, based on the profile.
const { EventEmitter } = require('events');

const TIMING = {
  fast: { longMs: 300, gapMs: 220 },
  normal: { longMs: 400, gapMs: 320 },
  relaxed: { longMs: 550, gapMs: 480 },
};
const LONG_MS = TIMING.normal.longMs;
const GAP_MS = TIMING.normal.gapMs;

class Recognizer extends EventEmitter {
  // planner: { timing(), canExtend(tokens), continues(tokens, key), instant(key) }
  constructor(planner) {
    super();
    this.planner = planner;
    this.tokens = [];
    this.down = {};      // key -> { at, timer, done, instant }
    this.timer = null;
  }

  anyDown() { return Object.keys(this.down).length > 0; }

  onDown(key) {
    if (this.down[key]) return;
    clearTimeout(this.timer);
    if (this.tokens.length && !this.anyDown() && !this.planner.continues(this.tokens, key)) this.finish();

    const t = { at: Date.now(), timer: null, done: false, instant: false };
    this.down[key] = t;
    if (!this.tokens.length && Object.keys(this.down).length === 1 && this.planner.instant(key)) {
      t.done = t.instant = true;
      this.emit('press', key);
      return;
    }
    t.timer = setTimeout(() => this.longReached(key), this.planner.timing().longMs);
  }

  longReached(key) {
    const t = this.down[key];
    if (!t || t.done) return;
    const next = [...this.tokens, key.slice(1) + '-'];
    if (this.planner.canExtend(next)) return;          // a tap code may go on: wait for release
    t.done = true;
    this.tokens = next;
    this.emit('token', [...next]);
    if (Object.keys(this.down).length === 1) this.finish();
  }

  onUp(key) {
    const t = this.down[key];
    if (!t) return;
    delete this.down[key];
    clearTimeout(t.timer);
    if (t.instant) { this.emit('release', key); return; }
    if (!t.done) {
      this.tokens.push(key.slice(1) + (Date.now() - t.at >= this.planner.timing().longMs ? '-' : '.'));
      this.emit('token', [...this.tokens]);
    }
    if (this.anyDown() || !this.tokens.length) return;
    clearTimeout(this.timer);
    if (this.planner.canExtend(this.tokens)) this.timer = setTimeout(() => this.finish(), this.planner.timing().gapMs);
    else this.finish();
  }

  // Forget everything (used when the Pico is unplugged).
  reset() {
    clearTimeout(this.timer);
    for (const k of Object.keys(this.down)) {
      clearTimeout(this.down[k].timer);
      if (this.down[k].instant) this.emit('release', k);
    }
    this.down = {};
    this.tokens = [];
  }

  finish() {
    clearTimeout(this.timer);
    const seq = this.tokens;
    this.tokens = [];
    if (seq.length) this.emit('sequence', seq);
  }
}

const startsWith = (a, b) => b.length <= a.length && b.every((x, i) => a[i] === x);

// Splits a finished sequence into things to run, so no press is ever lost:
// the longest tap code wins, then double taps, then single taps and holds.
// hasDouble(key) says whether that key has a double tap action.
function resolve(seq, codes, hasDouble) {
  const out = [];
  let i = 0;
  while (i < seq.length) {
    const rest = seq.slice(i);
    let best = null;
    for (const c of codes) if (startsWith(rest, c.pattern) && (!best || c.pattern.length > best.pattern.length)) best = c;
    if (best) {
      out.push({ code: best, pattern: rest.slice(0, best.pattern.length) });
      i += best.pattern.length;
      continue;
    }
    const tok = seq[i];
    const key = 'B' + tok[0];
    if (tok.endsWith('.') && seq[i + 1] === tok && hasDouble(key)) {
      out.push({ key, gesture: 'DOUBLE' });
      i += 2;
      continue;
    }
    out.push({ key, gesture: tok.endsWith('-') ? 'HOLD' : 'TAP' });
    i++;
  }
  // A long rhythm that started like a tap code but matched none is a typo, not single presses.
  const typo = seq.length >= 3 && !out.some((o) => o.code) && codes.some((c) => startsWith(c.pattern, seq.slice(0, 2)));
  return typo ? null : out;
}

// What a sequence means when it is not a tap code (kept for older callers).
function classic(seq) {
  if (seq.length === 1) return { key: 'B' + seq[0][0], gesture: seq[0].endsWith('-') ? 'HOLD' : 'TAP' };
  if (seq.length === 2 && seq[0] === seq[1] && seq[0].endsWith('.')) return { key: 'B' + seq[0][0], gesture: 'DOUBLE' };
  return null;
}

module.exports = { Recognizer, resolve, classic, startsWith, TIMING, LONG_MS, GAP_MS };
