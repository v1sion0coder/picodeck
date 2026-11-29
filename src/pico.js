// Finds the Pico on USB, keeps the connection alive and reports button events.
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const { EventEmitter } = require('events');

const PICO_VID = '2e8a';
const EVENT_RE = /^B(\d) (TAP|DOUBLE|HOLD|DOWN|UP)$/;

class PicoLink extends EventEmitter {
  constructor() {
    super();
    this.port = null;
    this.status = { connected: false, text: 'Looking for your PicoDeck…' };
    this.stopped = false;
  }

  setStatus(connected, text) {
    if (this.status.connected === connected && this.status.text === text) return;
    this.status = { connected, text };
    this.emit('status', this.status);
  }

  async start() {
    while (!this.stopped) {
      if (!this.port) {
        try {
          const list = await SerialPort.list();
          const dev = list.find((d) => (d.vendorId || '').toLowerCase() === PICO_VID);
          if (dev) await this.open(dev.path);
          else this.setStatus(false, 'Plug in your PicoDeck');
        } catch (e) {
          this.setStatus(false, 'USB error: ' + e.message);
        }
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  open(path) {
    return new Promise((resolve) => {
      const sp = new SerialPort({ path, baudRate: 115200 }, (err) => {
        if (err) {
          this.setStatus(false, `${path} is busy (close other apps using it)`);
          return resolve();
        }
        this.port = sp;
        this.setStatus(true, `Connected · ${path}`);
        sp.write('PING\n');
        resolve();
      });
      const parser = sp.pipe(new ReadlineParser({ delimiter: '\n' }));
      parser.on('data', (raw) => {
        const line = raw.trim();
        const m = EVENT_RE.exec(line);
        if (m) this.emit('button', { key: 'B' + m[1], gesture: m[2] });
      });
      sp.on('close', () => {
        if (this.port === sp) this.port = null;
        this.setStatus(false, 'PicoDeck unplugged, waiting…');
      });
      sp.on('error', () => {});
    });
  }

  stop() {
    this.stopped = true;
    if (this.port) this.port.close(() => {});
  }
}

module.exports = { PicoLink };
