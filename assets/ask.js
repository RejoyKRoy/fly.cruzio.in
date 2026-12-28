// "Ask Fly Cruzio" chat window. Replies come from the assistant at ask.cruzio.in. The chat stays in this browser tab
// and nothing reaches the team until the visitor taps the WhatsApp button.
(() => {
  const API = 'https://ask.cruzio.in/', WA = 'https://wa.me/919605370108?text=', KEY = 'fly-ask', MAX = 30;
  let state = { log: [], trip: null, est: null, open: false };
  try { state = { ...state, ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch (e) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };

  const css = el('style');
  css.textContent = `#fchat-b{position:fixed;z-index:35;right:24px;bottom:24px;display:flex;align-items:center;gap:10px;min-height:54px;padding:10px 20px;border:0;border-radius:27px;background:#e3c9a4;color:#2c0711;font:600 17px/1.2 Jost,Futura,Arial,sans-serif;cursor:pointer;box-shadow:0 8px 28px #0009}#fchat-b:hover{background:#f1dfc4}#fchat-b svg{flex:none}
#fchat{position:fixed;z-index:70;right:24px;bottom:24px;width:400px;height:min(660px,calc(100dvh - 48px));display:flex;flex-direction:column;background:#430d1c;color:#f3ebe7;font:400 17px/1.5 Jost,Futura,Arial,sans-serif;box-shadow:0 20px 70px #000b;border:1px solid #74303f}#fchat[hidden]{display:none}
#fchat header{display:flex;align-items:center;gap:12px;padding:14px 10px 12px 18px;background:#2c0711}#fchat header div{flex:1}#fchat header b{display:block;font:400 23px/1.15 "Bodoni Moda",Didot,Georgia,serif}#fchat header small{font-size:14px;color:#dcc3bd}#fchat header button{width:46px;height:46px;border:0;background:none;color:#f3ebe7;font-size:28px;line-height:1;cursor:pointer}
#fchat .lg{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px;display:flex;flex-direction:column;gap:12px}#fchat .m{max-width:86%;padding:10px 14px;white-space:pre-wrap;overflow-wrap:anywhere}#fchat .a{align-self:flex-start;background:#5e2f3b}#fchat .u{align-self:flex-end;background:#e3c9a4;color:#2c0711}
#fchat .est{background:#2c0711;padding:14px 16px;border-top:2px solid #e3c9a4}#fchat .est b{display:block;font-weight:600;margin-bottom:4px}#fchat .est dl{margin:0}#fchat .est dl div{padding:10px 0;border-bottom:1px solid #74303f}#fchat .est dt{font-weight:600}#fchat .est dt span{font-weight:400;color:#dcc3bd;font-size:15px}#fchat .est dd{margin:0;color:#e3c9a4}#fchat .est p{margin:10px 0 0;font-size:14px;color:#dcc3bd}
#fchat .ch{display:flex;flex-wrap:wrap;gap:8px}#fchat .ch button{min-height:44px;padding:8px 14px;border:1px solid #e3c9a4;background:none;color:#f3ebe7;font:inherit;font-size:16px;text-align:left;cursor:pointer}#fchat .ch button:hover{background:#5e2f3b}
#fchat .dots{display:flex;gap:6px;padding:16px 14px}#fchat .dots i{width:7px;height:7px;border-radius:50%;background:#e3c9a4;animation:askd 1.1s infinite}#fchat .dots i:nth-child(2){animation-delay:.18s}#fchat .dots i:nth-child(3){animation-delay:.36s}@keyframes askd{0%,70%,100%{opacity:.25}35%{opacity:1}}
#fchat .wa{display:flex;align-items:center;justify-content:center;min-height:48px;margin:0 14px 10px;padding:8px 14px;background:#a81f43;color:#fff;font-weight:600;text-decoration:none}#fchat .wa:hover{background:#c02a51}#fchat .wa[hidden]{display:none}
#fchat .talk{display:flex;align-items:center;justify-content:center;min-height:46px;margin:0 14px 10px;border:1px solid #e3c9a4;background:none;color:#f3ebe7;font:inherit;font-weight:600;cursor:pointer}#fchat .talk:hover{background:#5e2f3b}#fchat .talk[hidden]{display:none}#fchat .talk:disabled{opacity:.5}
#fchat form{display:flex;gap:8px;padding:0 14px}#fchat textarea{flex:1;min-height:50px;max-height:120px;padding:12px 14px;border:1px solid #a86b78;border-radius:0;background:#2c0711;color:#f3ebe7;font:inherit;resize:none}#fchat textarea::placeholder{color:#c9aaa6}#fchat form button{min-width:74px;border:0;background:#e3c9a4;color:#2c0711;font:inherit;font-weight:600;cursor:pointer}#fchat form button:disabled{opacity:.5;cursor:default}
#fchat .fine{padding:8px 16px calc(12px + env(safe-area-inset-bottom,0px));font-size:13px;line-height:1.4;color:#dcc3bd;margin:0;max-width:none}#fchat .fine a{color:inherit}#fchat :focus-visible,#fchat-b:focus-visible{outline:3px solid #f1dfc4;outline-offset:2px}
@media(max-width:820px){#fchat-b{right:14px;bottom:calc(82px + env(safe-area-inset-bottom,0px));min-height:50px;padding:8px 16px;font-size:16px}}@media(max-width:560px){#fchat{inset:0;width:auto;height:100dvh;border:0}}
@media(prefers-reduced-motion:reduce){#fchat .dots i{animation:none;opacity:.7}}`;
  document.head.append(css);

  const btn = el('button'); btn.id = 'fchat-b'; btn.type = 'button'; btn.setAttribute('aria-haspopup', 'dialog');
  btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H11l-5 4v-4H4z"/></svg>Ask us';
  const box = el('section'); box.id = 'fchat'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ask Fly Cruzio');
  box.innerHTML = '<header><div><b>Ask Fly Cruzio</b><small>AI assistant</small></div><button type="button" aria-label="Close chat">×</button></header><div class="lg" role="log" aria-live="polite"></div><a class="wa" target="_blank" rel="noopener" hidden>Send my trip on WhatsApp</a><form><textarea rows="1" maxlength="600" aria-label="Your message" placeholder="Type your question"></textarea><button>Send</button></form><p class="fine">AI can make mistakes. Your written quote is what counts. Please do not share ID or payment details. <a href="/privacy/">Privacy</a></p>';
  document.body.append(btn, box);
  const lg = box.querySelector('.lg'), wa = box.querySelector('.wa'), form = box.querySelector('form'), ta = form.querySelector('textarea'), send = form.querySelector('button');
  let busy = false;

  const bubble = (role, text) => { const m = el('div', 'm ' + (role === 'user' ? 'u' : 'a'), text); lg.append(m); return m; };
  const down = () => { lg.scrollTop = lg.scrollHeight; };
  const card = e => {
    const c = el('div', 'est'), dl = el('dl'); c.append(el('b', '', 'Estimate for your trip'));
    e.options.forEach(o => { const d = el('div'), dt = el('dt', '', o.name + ' '); dt.append(el('span', '', `${o.type}, ${o.seats} seats, about ${o.time.trim()} flying`)); d.append(dt, el('dd', '', o.price)); dl.append(d); });
    c.append(dl, el('p', '', e.note)); lg.append(c);
  };
  const legCard = L => {
    const c = el('div', 'est'), dl = el('dl'); c.append(el('b', '', 'Empty legs listed now'));
    L.forEach(l => { const d = el('div'), dt = el('dt', '', l.route + ' '); dt.append(el('span', '', `${l.day}. ${l.info}`)); d.append(dt, el('dd', '', l.price)); dl.append(d); });
    const p = el('p', '', 'We confirm availability before you pay. '), a = el('a', '', 'See the full list'); a.href = '/empty-leg-flights-india/#live'; a.style.color = '#e3c9a4'; p.append(a); c.append(dl, p); lg.append(c);
  };
  const link = () => {
    const t = state.trip || {}, r = ['Hi Cruzio, I was chatting with your website assistant.'];
    if (t.departure_city || t.destination_city) r.push(`Trip: ${t.departure_city || '?'} to ${t.destination_city || '?'}`);
    if (t.travel_date) r.push('Date: ' + t.travel_date);
    if (t.passengers) r.push('Passengers: ' + t.passengers);
    if (t.trip_type && t.trip_type !== 'unknown') r.push('Type: ' + t.trip_type);
    if (t.aircraft_type && t.aircraft_type !== 'any') r.push('Aircraft: ' + t.aircraft_type);
    if (t.occasion) r.push('Occasion: ' + t.occasion);
    if (state.est) r.push('Website estimate: ' + state.est.options.map(o => `${o.name} ${o.price}`).join('; '));
    r.push(r.length > 1 ? 'Please send me a written quote.' : 'Please help me with my question.');
    wa.href = WA + encodeURIComponent(r.join('\n'));
    const trip = t.departure_city || t.destination_city;
    wa.textContent = trip ? 'Send my trip on WhatsApp' : 'Talk to the team on WhatsApp';
    wa.hidden = !state.log.length;
  };
  const chips = () => {
    const c = el('div', 'ch');
    ['What does Chennai to Bengaluru cost?', 'Which aircraft suits 8 people?', 'Helicopter for a wedding', 'Any empty legs this week?'].forEach(q => { const b = el('button', '', q); b.type = 'button'; b.onclick = () => ask(q); c.append(b); });
    lg.append(c);
  };
  const draw = () => {
    lg.textContent = '';
    bubble('assistant', 'Hello! I can help you pick an aircraft, give you a price estimate and answer questions about flying private. Where would you like to go?');
    if (!state.log.length) chips();
    state.log.forEach(m => { bubble(m.role, m.content); if (m.est) card(m.est); if (m.legs) legCard(m.legs); });
    link(); down();
  };
  const fail = t => { bubble('assistant', t); wa.hidden = false; down(); };

  async function ask(text) {
    text = text.trim(); if (!text || busy) return;
    if (state.log.filter(m => m.role === 'user').length >= MAX) return fail('This chat has reached its limit. Please carry on with the team on WhatsApp.');
    const first = lg.querySelector('.ch'); if (first) first.remove();
    busy = true; send.disabled = true; ta.value = ''; ta.style.height = '';
    bubble('user', text); const d = el('div', 'm a dots'); d.append(el('i'), el('i'), el('i')); d.setAttribute('aria-label', 'Typing'); lg.append(d); down();
    const msgs = [...state.log.map(({ role, content }) => ({ role, content })), { role: 'user', content: text }];
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: msgs }), signal: AbortSignal.timeout(45000) });
      const o = await r.json().catch(() => ({})); d.remove();
      if (r.status === 429) { ta.value = text; fail('That was a lot of messages at once. Please wait a minute and send it again, or message us on WhatsApp.'); }
      else if (!r.ok || !o.reply) { ta.value = text; fail('I cannot answer right now. Please message the team on WhatsApp, 9 am to 9 pm every day.'); }
      else {
        const seen = JSON.stringify(state.est), fresh = o.estimate && JSON.stringify(o.estimate) !== seen;
        state.log.push({ role: 'user', content: text }, { role: 'assistant', content: o.reply, ...(fresh ? { est: o.estimate } : {}), ...(o.legs ? { legs: o.legs } : {}) });
        state.trip = o.trip; state.est = o.estimate; save();
        bubble('assistant', o.reply); if (fresh) card(o.estimate); if (o.legs) legCard(o.legs); link(); down();
      }
    } catch (e) { d.remove(); ta.value = text; fail('I could not connect. Please try again, or message the team on WhatsApp.'); }
    busy = false; send.disabled = false; if (matchMedia('(hover:hover)').matches) ta.focus();
  }
  // Voice calls: the button appears only when the assistant says calls are switched on. The call code loads on first use.
  let call = null, asked = false, gotEst = false;
  const talk = el('button', 'talk', 'Talk to the assistant'); talk.type = 'button'; talk.hidden = true; box.insertBefore(talk, form);
  const canTalk = window.isSecureContext && navigator.mediaDevices && window.WebSocket && window.AudioWorkletNode;
  const checkVoice = async () => {
    if (asked || !canTalk) return; asked = true;
    try { const o = await (await fetch(API + 'voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"action":"status"}' })).json(); talk.hidden = !o.on; } catch (e) { asked = false; }
  };
  talk.onclick = async () => {
    if (busy || call) return; talk.disabled = true;
    try {
      const { openCall } = await import('/assets/voice.js');
      call = openCall({ box, api: API + 'voice', el,
        onTrip: t => { const o = state.trip || {}; state.trip = Object.fromEntries([...new Set([...Object.keys(o), ...Object.keys(t)])].map(k => [k, t[k] && t[k] !== 'unknown' && t[k] !== 'any' ? t[k] : o[k] || t[k]])); save(); link(); return wa.href; },
        onEstimate: e => { state.est = e; gotEst = true; save(); link(); return wa.href; },
        onEnd: turns => { call = null; talk.disabled = false; const said = turns.map(({ role, content }) => ({ role, content })), last = said.filter(t => t.role === 'assistant').pop(); if (last && gotEst) last.est = state.est; gotEst = false; state.log.push(...said); if (state.log.length > 40) state.log = state.log.slice(-40); save(); draw(); } });
    } catch (e) { call = null; talk.disabled = false; fail('The call could not start. Please type your question, or message the team on WhatsApp.'); }
  };
  const phone = matchMedia('(max-width:560px)');
  const show = (on, focus = true) => {
    state.open = on; save(); box.hidden = !on; btn.hidden = on; btn.style.display = on ? 'none' : '';
    document.documentElement.style.overflow = on && phone.matches ? 'hidden' : '';
    if (!on && call) call.end();
    if (on) { checkVoice(); draw(); if (focus && !phone.matches) ta.focus(); } else if (focus) btn.focus();
  };
  btn.onclick = () => show(true);
  box.querySelector('header button').onclick = () => show(false);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });
  form.onsubmit = e => { e.preventDefault(); ask(ta.value); };
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(ta.value); } });
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight + 2) + 'px'; });
  if (state.open && !phone.matches) show(true, false); // a desktop chat stays open from page to page; on a phone the button brings it back
})();
