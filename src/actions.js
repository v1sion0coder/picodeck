// Runs one key action: hotkey, media key, website, app/file, typed text,
// profile switch or a multi action (several steps in a row).
const { shell, clipboard } = require('electron');
const { spawn, execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const keys = require('./keys');

const MIC_HELPER = path.join(__dirname, '..', 'bin', 'micmute.exe').replace('app.asar', 'app.asar.unpacked');

// Mutes the Windows microphone (every app hears silence). cmd: toggle | mute | unmute | get | volume N
function mic(cmd, ...args) {
  return new Promise((resolve, reject) => {
    // generous timeout: Windows Defender scans a new helper the first time it runs
    execFile(MIC_HELPER, [cmd, ...args], { windowsHide: true, timeout: 30000 }, (err, out) => {
      try {
        const r = JSON.parse(String(out).trim().split(/\r?\n/).pop());
        if (r.ok) return resolve(r);
        reject(new Error(r.error));
      } catch { reject(new Error(err ? err.message : 'Microphone helper did not answer')); }
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run(action, ctx = {}) {
  const type = (action && action.type) || 'none';
  const value = ((action && action.value) || '').trim();
  switch (type) {
    case 'none':
      return 'No action';
    case 'hotkey':
      await keys.hotkey(value);
      return `Pressed ${value}`;
    case 'media':
      await keys.media(value);
      return value.replace('_', ' ');
    case 'website': {
      if (!value || value === 'https://') throw new Error('No address set');
      const url = /^[a-z]+:\/\//i.test(value) ? value : 'https://' + value;
      await shell.openExternal(url);
      return `Opened ${url}`;
    }
    case 'app': {
      if (!value) throw new Error('No app or file set');
      if (fs.existsSync(value)) {
        const err = await shell.openPath(value);
        if (err) throw new Error(err);
      } else {
        spawn('cmd.exe', ['/c', 'start', '', value], { detached: true, windowsHide: true }).unref();
      }
      return `Started ${value}`;
    }
    case 'mic': {
      const r = await mic(['mute', 'unmute'].includes(value) ? value : 'toggle');
      if (ctx.onMic) ctx.onMic(r.muted);
      return r.muted ? 'Microphone muted' : 'Microphone on';
    }
    case 'volume': {
      const n = Math.max(0, Math.min(100, parseInt(value, 10)));
      if (!Number.isFinite(n)) throw new Error('Pick a volume from 0 to 100');
      const r = await mic('volume', String(n));
      return `Volume ${r.volume} %`;
    }
    case 'sound': {
      if (!value) throw new Error('No sound file set');
      if (!fs.existsSync(value)) throw new Error('Sound file not found: ' + value);
      if (!ctx.playSound) throw new Error('Sounds not available');
      ctx.playSound(value);
      return `Playing ${path.basename(value)}`;
    }
    case 'obs': {
      if (!ctx.obs) throw new Error('OBS control not available');
      return await ctx.obs.run(value);
    }
    case 'folder': {
      if (!value) throw new Error('No folder set');
      if (!fs.existsSync(value)) throw new Error('Folder not found: ' + value);
      const err = await shell.openPath(value);
      if (err) throw new Error(err);
      return `Opened ${value}`;
    }
    case 'text': {
      if (!value) throw new Error('No text set');
      const old = clipboard.readText();
      clipboard.writeText(value);
      await keys.hotkey('ctrl+v');
      await sleep(250);
      clipboard.writeText(old);
      return `Typed "${value}"`;
    }
    case 'delay': {
      const ms = Math.max(0, Math.min(60000, parseInt(value, 10) || 0));
      await sleep(ms);
      return `Waited ${ms} ms`;
    }
    case 'profile': {
      if (!ctx.switchProfile) throw new Error('Profiles not available');
      return ctx.switchProfile(value);
    }
    case 'multi': {
      const steps = Array.isArray(action.steps) ? action.steps : [];
      if (!steps.length) throw new Error('Multi action has no steps');
      for (const step of steps) {
        if (step.type === 'multi') continue;
        await run(step, ctx);
        await sleep(40);
      }
      return `Ran ${steps.length} step${steps.length === 1 ? '' : 's'}`;
    }
    default:
      throw new Error(`Unknown action type "${type}"`);
  }
}

module.exports = { run, mic, MIC_HELPER };
