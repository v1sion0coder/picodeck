// Turns raw button presses into a sequence of tokens, e.g. ["1.", "1.", "3-"]
//   "1." = short press on key 1,  "3-" = long press on key 3.
// A sequence ends when no key is down and nothing is pressed for GAP_MS.
const { EventEmitter } = require('events');

const LONG_MS = 400;
const GAP_MS = 450;

class Recognizer extends EventEmitter {
  constructor() {
    super();
    this.tokens = [];
    this.down = {};
    this.timer = null;
  }

  onDown(key) {
    clearTimeout(this.timer);
    this.down[key] = Date.now();
  }

  onUp(key) {
    const t = this.down[key];
    if (t == null) return;
    delete this.down[key];
    const token = key.slice(1) + (Date.now() - t >= LONG_MS ? '-' : '.');
    this.tokens.push(token);
    this.emit('token', [...this.tokens]);
    if (!Object.keys(this.down).length) {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.finish(), GAP_MS);
    }
  }

  finish() {
    const seq = this.tokens;
    this.tokens = [];
    if (seq.length) this.emit('sequence', seq);
  }
}

// What a sequence means when it is not a tap code.
function classic(seq) {
  if (seq.length === 1) return { key: 'B' + seq[0][0], gesture: seq[0].endsWith('-') ? 'HOLD' : 'TAP' };
  if (seq.length === 2 && seq[0] === seq[1] && seq[0].endsWith('.')) return { key: 'B' + seq[0][0], gesture: 'DOUBLE' };
  return null;
}

module.exports = { Recognizer, classic, LONG_MS, GAP_MS };
