// Finds the Pico on USB or over Bluetooth, keeps the connection alive and reports button events.
// USB always wins: when the cable is plugged in, PicoDeck uses it and lets go of Bluetooth.
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const { EventEmitter } = require('events');
const bluetooth = require('./bluetooth');

const PICO_VID = '2e8a';
const EVENT_RE = /^B(\d) (TAP|DOUBLE|HOLD|DOWN|UP)$/;
const BT_RETRY_MS = 6000;     // wait between Bluetooth tries when the deck is off or away
const PONG_WAIT_MS = 4000;
const IGNORE_USB = process.env.PICODECK_IGNORE_USB === '1';   // for testing Bluetooth with the cable in

class PicoLink extends EventEmitter {
  // getBt() returns the saved Bluetooth deck { address, name } or null.
  constructor(getBt) {
    super();
    this.getBt = getBt || (() => null);
    this.port = null;
    this.via = null;          // 'usb' | 'bt'
    this.status = { connected: false, text: 'Looking for your PicoDeck…', via: null };
    this.stopped = false;
    this.btNextTry = 0;
    this.busy = false;
  }

  setStatus(connected, text, via = null) {
    if (this.status.connected === connected && this.status.text === text && this.status.via === via) return;
    this.status = { connected, text, via };
    this.emit('status', this.status);
  }

  async start() {
    while (!this.stopped) {
      if (!this.busy) {
        this.busy = true;
        try { await this.tick(); } catch (e) { if (!this.port) this.setStatus(false, 'Connection error: ' + e.message); }
        this.busy = false;
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  // Try again right away (after pairing or forgetting a Bluetooth deck).
  kick() { this.btNextTry = 0; }

  async tick() {
    const list = await SerialPort.list();
    const usb = IGNORE_USB ? null : list.find((d) => (d.vendorId || '').toLowerCase() === PICO_VID);
    if (this.port) {
      if (this.via === 'bt' && usb) this.close();   // cable plugged in: switch to USB
      return;
    }
    if (usb) { await this.open(usb.path, 'usb'); return; }

    const bt = this.getBt();
    if (!bt) { this.setStatus(false, 'Plug in your PicoDeck'); return; }
    if (Date.now() < this.btNextTry) return;
    const path = await bluetooth.findPort(bt.address);
    if (!path) { this.setStatus(false, 'Bluetooth deck not paired. Set it up again in Settings'); this.btNextTry = Date.now() + BT_RETRY_MS; return; }
    this.setStatus(false, `Connecting over Bluetooth (${path})…`, 'bt');
    const ok = await this.open(path, 'bt');
    if (!ok) {
      this.btNextTry = Date.now() + BT_RETRY_MS;
      this.setStatus(false, 'PicoDeck is off or out of range. Trying again…', 'bt');
    }
  }

  // Opens a port. USB counts as connected at once; Bluetooth only after the Pico answers PING.
  open(path, via) {
    return new Promise((resolve) => {
      let done = false;
      let pongTimer = null;
      const finish = (ok) => { if (!done) { done = true; clearTimeout(pongTimer); resolve(ok); } };
      const sp = new SerialPort({ path, baudRate: via === 'bt' ? 9600 : 115200 }, (err) => {
        if (err) {
          if (via === 'usb') this.setStatus(false, `${path} is busy (close other apps using it)`);
          return finish(false);
        }
        this.port = sp;
        this.via = via;
        sp.write('PING\n');
        if (via === 'usb') {
          this.setStatus(true, `Connected · USB (${path})`, 'usb');
          finish(true);
        } else {
          pongTimer = setTimeout(() => { if (this.port === sp) this.close(); finish(false); }, PONG_WAIT_MS);
        }
      });
      const parser = sp.pipe(new ReadlineParser({ delimiter: '\n' }));
      parser.on('data', (raw) => {
        const line = raw.trim();
        if (line.startsWith('PONG STREAMDECK') && via === 'bt' && this.port === sp && !done) {
          this.setStatus(true, `Connected · Bluetooth (${path})`, 'bt');
          finish(true);
          return;
        }
        const m = EVENT_RE.exec(line);
        if (m && this.port === sp) this.emit('button', { key: 'B' + m[1], gesture: m[2] });
      });
      sp.on('close', () => {
        if (this.port === sp) {
          this.port = null;
          this.via = null;
          this.setStatus(false, via === 'bt' ? 'Bluetooth connection lost, reconnecting…' : 'PicoDeck unplugged, waiting…');
        }
        finish(false);
      });
      sp.on('error', () => {});
    });
  }

  // Sends one line to the Pico (for example "LED 1 80"). Ignored when nothing is connected.
  write(line) {
    if (this.port && this.status.connected) {
      try { this.port.write(line + '\n'); } catch { /* port closing */ }
    }
  }

  close() {
    const sp = this.port;
    this.port = null;
    this.via = null;
    if (sp) try { sp.close(() => {}); } catch { /* already closed */ }
  }

  // Let go of a Bluetooth connection (when the deck is forgotten).
  dropBluetooth() {
    if (this.via === 'bt') this.close();
    this.kick();
  }

  stop() {
    this.stopped = true;
    this.close();
  }
}

module.exports = { PicoLink };
