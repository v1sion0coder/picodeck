// Renders the PicoDeck window with sample data and saves screenshots to docs/
// Run with: electron tools/screenshot.js
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const SHOTS = [
  { file: 'screenshot.png', js: `document.querySelector('#keys .key[data-key="B1"]').click();` },
  { file: 'screenshot-codes.png', js: `document.querySelector('#viewSwitch button[data-v="codes"]').click();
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
