// Renders the PicoDeck window with sample data and saves docs/screenshot.png
// Run with: npx electron tools/screenshot.js
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1280, height: 800, show: false, frame: false, backgroundColor: '#161616', webPreferences: { offscreen: false } });
  await win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  await win.webContents.executeJavaScript(`new Promise(r => setTimeout(() => {
    document.querySelector('#keys .key[data-key="B1"]').click();
    r();
  }, 500))`);
  await new Promise((r) => setTimeout(r, 250));
  const img = await win.webContents.capturePage();
  const out = path.join(__dirname, '..', 'docs', 'screenshot.png');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, img.toPNG());
  console.log('saved', out, img.getSize());
  app.quit();
});
