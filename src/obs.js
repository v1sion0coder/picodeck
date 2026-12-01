// Talks to OBS Studio directly through its built-in WebSocket server (OBS 28 or newer,
// Tools > WebSocket Server Settings). No hotkeys needed in OBS.
// Protocol: obs-websocket 5.x (Hello -> Identify -> Identified, then Request / RequestResponse).
const crypto = require('crypto');
const { EventEmitter } = require('events');

const sha256b64 = (s) => crypto.createHash('sha256').update(s).digest('base64');

class ObsLink extends EventEmitter {
  // getSettings() -> { host, port, password }
  constructor(getSettings) {
    super();
    this.getSettings = getSettings;
    this.ws = null;
    this.ready = null;     // Promise resolved once identified
    this.pending = new Map();
    this.nextId = 1;
  }

  close() {
    if (this.ws) try { this.ws.close(); } catch { /* already closed */ }
    this.ws = null;
    this.ready = null;
  }

  connect() {
    if (this.ready) return this.ready;
    const { host = '127.0.0.1', port = 4455, password = '' } = this.getSettings() || {};
    this.ready = new Promise((resolve, reject) => {
      let ws;
      try { ws = new WebSocket(`ws://${host}:${port}`); } catch (e) { reject(e); return; }
      this.ws = ws;
      const fail = (msg) => { this.close(); reject(new Error(msg)); };
      const timer = setTimeout(() => fail('OBS did not answer. Is OBS open with the WebSocket server turned on?'), 4000);
      ws.onerror = () => { clearTimeout(timer); fail('Cannot reach OBS. Open OBS and turn on Tools > WebSocket Server Settings > Enable'); };
      ws.onclose = (ev) => {
        clearTimeout(timer);
        if (ev && ev.code === 4009) fail('Wrong OBS WebSocket password (PicoDeck Settings > OBS)');
        else if (this.ws === ws) { this.ws = null; this.ready = null; }
        for (const p of this.pending.values()) p.reject(new Error('OBS closed the connection'));
        this.pending.clear();
      };
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.op === 0) {                       // Hello
          const d = { rpcVersion: 1, eventSubscriptions: 0 };
          const auth = msg.d && msg.d.authentication;
          if (auth) {
            if (!password) { clearTimeout(timer); fail('OBS needs a password. Type it in PicoDeck Settings > OBS'); return; }
            d.authentication = sha256b64(sha256b64(password + auth.salt) + auth.challenge);
          }
          ws.send(JSON.stringify({ op: 1, d }));
        } else if (msg.op === 2) {                // Identified
          clearTimeout(timer);
          resolve();
        } else if (msg.op === 7) {                // RequestResponse
          const p = this.pending.get(msg.d.requestId);
          if (!p) return;
          this.pending.delete(msg.d.requestId);
          const st = msg.d.requestStatus || {};
          if (st.result) p.resolve(msg.d.responseData || {});
          else p.reject(new Error(st.comment || `OBS refused (${st.code})`));
        }
      };
    });
    this.ready.catch(() => {});
    return this.ready;
  }

  async request(type, data = {}) {
    await this.connect();
    const id = String(this.nextId++);
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ op: 6, d: { requestType: type, requestId: id, requestData: data } }));
      setTimeout(() => { if (this.pending.delete(id)) reject(new Error('OBS did not answer in time')); }, 5000);
    });
  }

  // Runs a PicoDeck OBS action. value examples: "stream", "record", "pause", "scene:Gaming", "mute:Mic/Aux", "replay"
  async run(value) {
    const [what, ...rest] = String(value || '').split(':');
    const arg = rest.join(':').trim();
    switch (what) {
      case 'stream': {
        const r = await this.request('ToggleStream');
        return r.outputActive ? 'OBS: streaming started' : 'OBS: streaming stopped';
      }
      case 'record': {
        const r = await this.request('ToggleRecord');
        return r.outputActive ? 'OBS: recording started' : 'OBS: recording stopped';
      }
      case 'pause': {
        await this.request('ToggleRecordPause');
        return 'OBS: recording paused / resumed';
      }
      case 'replay': {
        await this.request('SaveReplayBuffer');
        return 'OBS: replay saved';
      }
      case 'scene': {
        if (!arg) throw new Error('Pick a scene name');
        await this.request('SetCurrentProgramScene', { sceneName: arg })
          .catch((e) => { throw /No source was found/i.test(e.message) ? new Error(`OBS has no scene called "${arg}"`) : e; });
        return `OBS: scene ${arg}`;
      }
      case 'mute': {
        if (!arg) throw new Error('Pick an audio source name');
        const r = await this.request('ToggleInputMute', { inputName: arg })
          .catch((e) => { throw /No source was found/i.test(e.message) ? new Error(`OBS has no audio source called "${arg}"`) : e; });
        return `OBS: ${arg} ${r.inputMuted ? 'muted' : 'on'}`;
      }
      default:
        throw new Error('Unknown OBS action');
    }
  }

  // Scene and audio source names, for the pickers in the app.
  async lists() {
    const scenes = await this.request('GetSceneList');
    const inputs = await this.request('GetInputList');
    return {
      scenes: (scenes.scenes || []).map((s) => s.sceneName).reverse(),
      inputs: (inputs.inputs || []).map((i) => i.inputName),
    };
  }
}

module.exports = { ObsLink };
