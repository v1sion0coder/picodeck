// Renders the PicoDeck window with sample data and saves screenshots to docs/
// Run with: electron tools/screenshot.js
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

// Sample deck: key 1 mutes the mic (light glows while muted), key 2 runs OBS, key 3 is volume.
const SETUP = `
  const k = cfg.profiles[0].keys;
  k.B1.actions.TAP = { type: 'mic', value: 'toggle', name: 'Mute Microphone', icon: 'mic-off' };
  k.B1.icon = 'mic'; k.B1.color = 'red'; k.B1.light = 'mic';
  k.B2.actions.TAP = { type: 'obs', value: 'stream', name: 'Start/Stop Streaming', icon: 'broadcast' };
  k.B2.actions.DOUBLE = { type: 'obs', value: 'scene:Gaming', name: 'Switch Scene', icon: 'scene' };
  k.B2.icon = 'broadcast'; k.B2.color = 'indigo'; k.B2.light = 'press';
  window.__mic && window.__mic({ muted: true });
  window.__leds && window.__leds({ B1: 60 });
  renderAll();`;
const SHOTS = [
  { file: 'screenshot.png', js: SETUP + `document.querySelector('#keys .key[data-key="B1"]').click();` },
  { file: 'screenshot-codes.png', js: SETUP + `document.querySelector('#viewSwitch button[data-v="codes"]').click();
      document.querySelector('.code-row[data-id="c1"]').click();` },
];

app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  for (const shot of SHOTS) {
    const win = new BrowserWindow({ width: 1280, height: 800, show: false, frame: false, backgroundColor: '#161616' });
    await win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
    await win.webContents.executeJavaScript(`new Promise(r => setTimeout(() => { ${shot.js} r(); }, 500))`);
    await new Promise((r) => setTimeout(r, 250));
    const img = await win.webContents.capturePage();
    const out = path.join(__dirname, '..', 'docs', shot.file);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, img.toPNG());
    console.log('saved', shot.file, img.getSize());
    win.destroy();
  }
  app.quit();
});
