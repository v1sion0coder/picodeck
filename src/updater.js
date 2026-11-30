// In-app updates: asks GitHub for the newest release, downloads it and swaps the app folder.
// The swap runs in a small hidden PowerShell script after PicoDeck has closed,
// because Windows does not let a running program overwrite its own files.
const { app } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFile } = require('child_process');

const REPO = 'v1sion0coder/picodeck';
const ASSET = 'PicoDeck-win-x64.zip';
const FOLDER = 'PicoDeck-win32-x64';
const HEADERS = { 'User-Agent': 'PicoDeck-updater', Accept: 'application/vnd.github+json' };

// true when version a is newer than version b ("1.10.0" > "1.9.2")
function isNewer(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

// Where the running PicoDeck.exe lives, or null when updating is not possible here.
function installDir() {
  if (!app.isPackaged) return null;
  const dir = path.dirname(process.execPath);
  try { fs.accessSync(dir, fs.constants.W_OK); return dir; } catch { return null; }
}

async function check() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: HEADERS });
  if (!res.ok) throw new Error(res.status === 403 ? 'GitHub is busy, try again later' : `GitHub answered ${res.status}`);
  const rel = await res.json();
  const asset = (rel.assets || []).find((a) => a.name === ASSET);
  const version = String(rel.tag_name || '').replace(/^v/, '');
  return {
    current: app.getVersion(),
    version,
    title: rel.name || `PicoDeck ${version}`,
    notes: rel.body || '',
    url: asset ? asset.browser_download_url : null,
    size: asset ? asset.size : 0,
    available: !!asset && isNewer(version, app.getVersion()),
    canInstall: !!installDir(),
  };
}

function run(file, args) {
  return new Promise((resolve, reject) => {
    execFile(file, args, { windowsHide: true }, (err, _out, stderr) => (err ? reject(new Error(stderr || err.message)) : resolve()));
  });
}

// Downloads and unpacks the update. onProgress gets a number from 0 to 1.
async function download(info, onProgress) {
  if (!info || !info.url) throw new Error('No update to download');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'picodeck-update-'));
  const zip = path.join(dir, ASSET);
  const res = await fetch(info.url, { headers: { 'User-Agent': HEADERS['User-Agent'] } });
  if (!res.ok || !res.body) throw new Error(`Download failed (${res.status})`);
  const total = Number(res.headers.get('content-length')) || info.size || 0;
  const out = fs.createWriteStream(zip);
  let got = 0;
  let last = 0;
  for await (const chunk of res.body) {
    got += chunk.length;
    if (!out.write(chunk)) await new Promise((r) => out.once('drain', r));
    const now = Date.now();
    if (total && now - last > 120) { last = now; onProgress(Math.min(1, got / total)); }
  }
  await new Promise((r, j) => { out.on('error', j); out.end(r); });
  if (total && got < total) throw new Error('The download stopped early. Check your internet and try again.');
  onProgress(1);

  // Windows 10 and 11 come with tar.exe, which can unpack zip files.
  const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
  await run(tar, ['-xf', zip, '-C', dir]);
  const src = path.join(dir, FOLDER);
  if (!fs.existsSync(path.join(src, 'PicoDeck.exe'))) throw new Error('The update file looks broken');
  return { dir, src };
}

// Starts the hidden script that copies the new files over this folder once PicoDeck has quit,
// then opens PicoDeck again. The caller must quit the app right after this.
function install({ dir, src }) {
  const target = installDir();
  if (!target) throw new Error('PicoDeck cannot update itself in this folder');
  const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
  const log = path.join(app.getPath('userData'), 'update.log');
  const script = [
    '$ErrorActionPreference = "SilentlyContinue"',
    `$log = ${q(log)}`,
    'function Log($m) { Add-Content -LiteralPath $log -Value ("{0:u}  {1}" -f (Get-Date), $m) }',
    `Log "waiting for PicoDeck (${process.pid}) to close"`,
    `Wait-Process -Id ${process.pid} -Timeout 60`,
    'Start-Sleep -Milliseconds 800',
    `robocopy ${q(src)} ${q(target)} /E /R:15 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null`,
    'Log "copied new files, robocopy code $LASTEXITCODE"',
    `Start-Process -FilePath ${q(process.execPath)}`,
    'Log "started PicoDeck again"',
    'Start-Sleep -Seconds 3',
    `Remove-Item -LiteralPath ${q(dir)} -Recurse -Force`,
  ].join('\r\n');
  const file = path.join(dir, 'install.ps1');
  fs.writeFileSync(file, '\ufeff' + script, 'utf8');   // BOM so Windows PowerShell reads any path correctly
  // Started through "cmd start": a direct child of PicoDeck is closed together with PicoDeck.
  const cmd = `"start "" /b powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "${file}""`;
  spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', cmd], {
    detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true,
  }).unref();
}

module.exports = { check, download, install, isNewer };
