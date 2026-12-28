// Voice call with the Fly Cruzio assistant. Audio goes from this browser straight to Google's Gemini Live API,
// using a single-use token from ask.cruzio.in. Nothing is recorded or stored by Fly Cruzio.
const LIVE = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=';
const CSS = `#fcall{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;background:#430d1c;padding:20px 18px calc(16px + env(safe-area-inset-bottom,0px))}#fcall h2{font:400 26px/1.2 "Bodoni Moda",Didot,Georgia,serif;margin:0 0 10px}#fcall p{margin:0 0 12px;max-width:none}#fcall .soft{color:#dcc3bd;font-size:15px}#fcall .soft a{color:inherit}
#fcall .orb{width:92px;height:92px;margin:10px auto 14px;border-radius:50%;border:3px solid #e3c9a4;background:linear-gradient(#2c0711 58%,#e3c9a4 58%);box-shadow:0 0 0 calc(var(--l,0)*26px) #e3c9a433;flex:none}#fcall .st{text-align:center;font-weight:600;min-height:26px;margin-bottom:10px}
#fcall .cap{flex:1;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:10px;margin-bottom:12px}#fcall .row{display:flex;gap:10px}#fcall .row>*{flex:1;display:flex;align-items:center;justify-content:center;min-height:50px;padding:8px 12px;border:1px solid #e3c9a4;background:none;color:#f3ebe7;font:inherit;font-weight:600;text-decoration:none;cursor:pointer}#fcall .row .go{background:#e3c9a4;color:#2c0711}#fcall .row .end{background:#a81f43;border-color:#a81f43;color:#fff}#fcall .wa2{display:flex;align-items:center;justify-content:center;min-height:48px;margin-bottom:10px;background:#e3c9a4;color:#2c0711;font-weight:600;text-decoration:none}#fcall [hidden]{display:none!important}`;
// Turns the microphone into 16 kHz, 16-bit chunks of about 0.1 s, whatever rate the device uses
const WORKLET = `registerProcessor('mic',class extends AudioWorkletProcessor{constructor(){super();this.k=sampleRate/16000;this.p=0;this.s=0;this.n=0;this.b=new Int16Array(1600);this.i=0}
process(I){const c=I[0][0];if(!c)return true;for(let j=0;j<c.length;j++){this.s+=c[j];this.n++;this.p++;if(this.p>=this.k){this.p-=this.k;const v=Math.max(-1,Math.min(1,this.s/this.n));this.s=0;this.n=0;this.b[this.i++]=v*32767;if(this.i===1600){this.port.postMessage(this.b.slice());this.i=0}}}return true}})`;
const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };

export function openCall({ box, api, el, onTrip, onEstimate, onEnd, live = LIVE }) {
  if (!document.getElementById('fcall-css')) { const c = el('style'); c.id = 'fcall-css'; c.textContent = CSS; document.head.append(c); }
  const ui = el('div'); ui.id = 'fcall'; ui.setAttribute('role', 'region'); ui.setAttribute('aria-label', 'Voice call');
  let ws, mic, inCtx, outCtx, timer, over = false, muted = false, ready = false, next = 0, turn = { user: null, assistant: null };
  const turns = [], playing = new Set(), post = o => fetch(api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o), signal: AbortSignal.timeout(12000) });

  const stopAudio = () => { playing.forEach(n => { try { n.stop(); } catch (e) {} }); playing.clear(); next = 0; };
  const end = () => {
    if (over) return; over = true; clearTimeout(timer); stopAudio();
    try { ws && ws.close(1000); } catch (e) {}
    mic && mic.getTracks().forEach(t => t.stop()); [inCtx, outCtx].forEach(c => c && c.state !== 'closed' && c.close());
    document.removeEventListener('visibilitychange', wake); ui.remove(); onEnd(turns.filter(t => t.content.trim()));
  };
  const wake = () => { if (!document.hidden && outCtx && outCtx.state === 'suspended') outCtx.resume(); };

  // Step 1: say what happens to the voice before the microphone is used
  ui.append(el('h2', '', 'Talk to our AI assistant'), el('p', '', 'Ask about aircraft, prices and empty legs in English, Hindi, Tamil and other Indian languages.'));
  const fine = el('p', 'soft', 'You will be speaking with an AI, not a person. Your voice is sent to Google, whose AI answers you. We do not record the call. Please do not share ID, payment or medical details. '), a = el('a', '', 'Privacy'); a.href = '/privacy/'; fine.append(a);
  const row = el('div', 'row'), no = el('button', '', 'Cancel'), yes = el('button', 'go', 'Start call'); no.type = yes.type = 'button'; row.append(no, yes);
  const note = el('p'); note.setAttribute('role', 'alert'); note.hidden = true; ui.append(fine, note, row); box.append(ui); yes.focus(); no.onclick = end;
  const problem = t => { if (over) return; note.textContent = t; note.hidden = false; };

  yes.onclick = async () => {
    yes.disabled = true; yes.textContent = 'Connecting…'; note.hidden = true;
    outCtx = outCtx || new AudioContext(); outCtx.resume(); // must start inside the tap on iPhone
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); }
    catch (e) { yes.disabled = false; yes.textContent = 'Try again'; return problem(e.name === 'NotFoundError' ? 'No microphone was found on this device.' : 'The microphone is blocked. Allow it in your browser’s site settings, then try again.'); }
    if (over) return mic.getTracks().forEach(t => t.stop());
    try {
      const r = await post({ action: 'start' }), o = await r.json(); if (!r.ok || !o.token) throw r.status;
      if (over) return; await connect(o);
    } catch (e) { mic && mic.getTracks().forEach(t => t.stop()); if (over) return; yes.disabled = false; yes.textContent = 'Try again'; problem(e === 429 ? 'Too many calls just now. Please wait a minute.' : 'The call could not connect. You can type your question or message us on WhatsApp.'); }
  };

  // Step 2: the call
  let orb, st, cap, wa, mute, stop;
  const status = t => { st.textContent = t; };
  const screen = () => {
    ui.textContent = ''; orb = el('div', 'orb'); orb.setAttribute('aria-hidden', 'true'); st = el('p', 'st'); st.setAttribute('role', 'status'); cap = el('div', 'cap');
    wa = el('a', 'wa2', 'Send my trip on WhatsApp'); wa.target = '_blank'; wa.rel = 'noopener'; wa.hidden = true;
    const r = el('div', 'row'); mute = el('button', '', 'Mute'); stop = el('button', 'end', 'End call'); mute.type = stop.type = 'button'; mute.setAttribute('aria-pressed', 'false');
    mute.onclick = () => { muted = !muted; mute.textContent = muted ? 'Unmute' : 'Mute'; mute.setAttribute('aria-pressed', muted); status(muted ? 'You are muted' : 'Listening'); if (muted && ready) ws.send('{"realtimeInput":{"audioStreamEnd":true}}'); };
    stop.onclick = end; r.append(mute, stop); ui.append(orb, st, cap, wa, r); status('Connecting…'); stop.focus();
  };
  const caption = (role, text) => {
    if (!text) return;
    let t = turn[role]; if (!t) { t = turn[role] = { role, content: '', node: el('div', 'm ' + (role === 'user' ? 'u' : 'a')) }; cap.append(t.node); turns.push(t); }
    t.content = (t.content + text).slice(0, 800); t.node.textContent = t.content.trim(); cap.scrollTop = cap.scrollHeight;
  };
  const table = (title, items, foot) => { const c = el('div', 'est'), dl = el('dl'); c.append(el('b', '', title)); items.forEach(([h, s, v]) => { const d = el('div'), dt = el('dt', '', h + ' '); dt.append(el('span', '', s)); d.append(dt, el('dd', '', v)); dl.append(d); }); c.append(dl, el('p', '', foot)); cap.append(c); cap.scrollTop = cap.scrollHeight; };
  const play = data => {
    const raw = atob(data), n = raw.length >> 1, buf = outCtx.createBuffer(1, n, 24000), ch = buf.getChannelData(0); let sum = 0;
    for (let i = 0; i < n; i++) { const v = ((raw.charCodeAt(2 * i) | raw.charCodeAt(2 * i + 1) << 8) << 16 >> 16) / 32768; ch[i] = v; sum += v * v; }
    const s = outCtx.createBufferSource(); s.buffer = buf; s.connect(outCtx.destination); next = Math.max(next, outCtx.currentTime + .06); s.start(next); next += buf.duration; playing.add(s);
    if (!muted) status('Speaking'); orb.style.setProperty('--l', Math.min(1, Math.sqrt(sum / n) * 5));
    s.onended = () => { playing.delete(s); if (!playing.size && !over) { orb.style.setProperty('--l', 0); if (!muted) status('Listening'); } };
  };
  const tool = async call => {
    const functionResponses = await Promise.all((call.functionCalls || []).map(async f => {
      let result = { error: 'That did not work. Offer the WhatsApp team instead.' };
      try {
        const r = await post({ action: 'tool', name: f.name, args: f.args || {} }), o = await r.json();
        if (r.ok && !over) {
          result = o.result;
          if (o.trip) { wa.href = onTrip(o.trip); wa.hidden = !(o.trip.departure_city || o.trip.destination_city) && wa.hidden; }
          if (o.estimate) { wa.href = onEstimate(o.estimate); wa.hidden = false; table('Estimate for your trip', o.estimate.options.map(x => [x.name, `${x.type}, ${x.seats} seats, about ${x.time.trim()} flying`, x.price]), o.estimate.note); }
          if (o.legs) table('Empty legs listed now', o.legs.map(l => [l.route, `${l.day}. ${l.info}`, l.price]), 'We confirm availability before you pay.');
        }
      } catch (e) {}
      return { id: f.id, name: f.name, response: { result } };
    }));
    if (!over && ws.readyState === 1) ws.send(JSON.stringify({ toolResponse: { functionResponses } }));
  };
  const connect = o => new Promise((ok, bad) => {
    ws = new WebSocket(live + encodeURIComponent(o.token)); ws.binaryType = 'arraybuffer';
    const slow = setTimeout(() => { bad('slow'); try { ws.close(); } catch (e) {} }, 12000);
    ws.onopen = () => ws.send(JSON.stringify({ setup: { model: o.model } }));
    ws.onmessage = async e => {
      const m = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data)); if (over) return;
      if (m.setupComplete && !ready) {
        clearTimeout(slow); ready = true; screen(); await listen();
        ws.send('{"realtimeInput":{"text":"(The visitor has just joined the call. Greet them.)"}}');
        timer = setTimeout(() => { caption('assistant', ' This call has reached its time limit.'); end(); }, o.seconds * 1000); ok();
      }
      const c = m.serverContent;
      if (c) {
        if (c.interrupted) { stopAudio(); turn.assistant = null; status('Listening'); }
        if (c.inputTranscription) caption('user', c.inputTranscription.text);
        if (c.outputTranscription) { turn.user = null; caption('assistant', c.outputTranscription.text); }
        for (const p of (c.modelTurn && c.modelTurn.parts) || []) if (p.inlineData && p.inlineData.data) play(p.inlineData.data);
        if (c.turnComplete) turn = { user: null, assistant: null };
      }
      if (m.toolCall) tool(m.toolCall);
    };
    ws.onclose = () => { clearTimeout(slow); if (!ready) return bad('closed'); if (!over) { status('The call has ended'); setTimeout(end, 1500); } };
    ws.onerror = () => {};
  });
  const listen = async () => {
    inCtx = new AudioContext(); const u = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })); await inCtx.audioWorklet.addModule(u); URL.revokeObjectURL(u);
    if (over) return; const n = new AudioWorkletNode(inCtx, 'mic', { numberOfOutputs: 1 }), quiet = inCtx.createGain(); quiet.gain.value = 0;
    inCtx.createMediaStreamSource(mic).connect(n); n.connect(quiet).connect(inCtx.destination);
    n.port.onmessage = e => { if (!muted && !over && ws.readyState === 1 && ws.bufferedAmount < 2e5) ws.send(JSON.stringify({ realtimeInput: { audio: { data: b64(e.data), mimeType: 'audio/pcm;rate=16000' } } })); };
    status('Listening');
  };
  document.addEventListener('visibilitychange', wake);
  return { end };
}
