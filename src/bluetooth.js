// Bluetooth set-up for a wireless PicoDeck: search, pair with a PIN and find the COM port
// Windows creates for the module. The work is done by bin/btpair.exe (see native/btpair.cs).
const path = require('path');
const { spawn, execFile } = require('child_process');
const readline = require('readline');
const { SerialPort } = require('serialport');

const HELPER = path.join(__dirname, '..', 'bin', 'btpair.exe').replace('app.asar', 'app.asar.unpacked');

const clean = (a) => String(a || '').replace(/[^0-9a-f]/gi, '').toUpperCase();

// Calls onDevice({address, name, paired, present}) for each device found; resolves when done.
function scan(seconds, onDevice) {
  return new Promise((resolve, reject) => {
    const p = spawn(HELPER, ['scan', String(seconds)], { windowsHide: true });
    const rl = readline.createInterface({ input: p.stdout });
    rl.on('line', (line) => {
      try {
        const d = JSON.parse(line);
        if (d.address) onDevice(d);
        else if (d.ok === false) reject(new Error(d.error));
      } catch { /* ignore */ }
    });
    p.on('error', reject);
    p.on('close', () => resolve());
  });
}

function runHelper(args, timeout) {
  return new Promise((resolve) => {
    execFile(HELPER, args, { windowsHide: true, timeout }, (err, out) => {
      const last = String(out || '').trim().split(/\r?\n/).pop();
      try { return resolve(JSON.parse(last)); } catch { /* fall through */ }
      resolve({ ok: false, error: err ? err.message : 'No answer from the Bluetooth helper' });
    });
  });
}

const pair = (address, pin) => runHelper(['pair', clean(address), String(pin || '1234')], 60000);
const unpair = (address) => runHelper(['unpair', clean(address)], 30000);

// The outgoing COM port Windows made for this Bluetooth address, or null.
async function findPort(address) {
  const want = clean(address);
  if (!want) return null;
  const list = await SerialPort.list();
  const hit = list.find((d) => /^BTHENUM/i.test(d.pnpId || '') && clean(d.pnpId).includes(want));
  return hit ? hit.path : null;
}

module.exports = { scan, pair, unpair, findPort, clean, HELPER };
