// Clouds close over the page when a menu link is tapped, then part on the next page.
// Same look as the cloud wipe between sections on the home page. Loaded in <head>, not deferred, so the next page never flashes first.
(() => {
  const KEY = 'fly-clouds', root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches || !root.animate;
  let arriving = false;
  try { arriving = Date.now() - sessionStorage.getItem(KEY) < 15000; sessionStorage.removeItem(KEY); } catch (e) {}
  if (still) return;
  const css = document.createElement('style');
  // The cover fades by itself after 2.5 seconds, so a page can never stay hidden
  css.textContent = '#sky{position:fixed;inset:0;z-index:90;pointer-events:none;overflow:hidden;visibility:hidden}#sky b{position:absolute;inset:0;background:#f3e4dc;opacity:0}#sky img{position:absolute;width:110vmax;max-width:none;left:50%;top:50%;margin:-55vmax;opacity:0}html.fog::after{content:"";position:fixed;inset:0;z-index:89;background:#f3e4dc;pointer-events:none;animation:fogout .5s 2.5s forwards}@keyframes fogout{to{opacity:0}}html.fog{animation:fogsky 3s}html.fog body{animation:fogbody 3s}@keyframes fogsky{0%,99%{background:#f3e4dc}}@keyframes fogbody{0%,99%{background:transparent}}';
  document.head.append(css);
  if (arriving) root.classList.add('fog');

  let sky, back, puffs, busy = false;
  const at = i => [Math.cos(i * 1.05) * 38, Math.sin(i * 1.05) * 30];
  const mid = i => { const [x, y] = at(i); return { transform: `translate(${x * .7}vw,${y * .7}vh) scale(1.25)`, opacity: 1 }; };
  const build = () => {
    if (sky) return;
    sky = document.createElement('div'); sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML = '<b></b>' + [0, 1, 2, 0, 1, 2].map(k => `<img src="/img/puff${k}.webp" alt="">`).join('');
    document.body.append(sky);
    back = sky.firstChild; puffs = [...sky.querySelectorAll('img')];
  };
  const reset = () => { if (sky) { sky.getAnimations({ subtree: true }).forEach(a => a.cancel()); sky.style.visibility = 'hidden'; } root.classList.remove('fog'); busy = false; };
  const close = () => {
    sky.style.visibility = 'visible';
    puffs.forEach((p, i) => { const [x, y] = at(i); p.animate([{ transform: `translate(${x * 1.8}vw,${y * 1.8}vh) scale(.25)`, opacity: 0 }, mid(i)], { fill: 'forwards', easing: 'cubic-bezier(.5,0,.7,.4)', duration: 480, delay: i * 18 }); });
    return back.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { fill: 'forwards', easing: 'cubic-bezier(.5,0,.7,.4)', duration: 580 }).finished;
  };
  const part = () => {
    sky.style.visibility = 'visible';
    puffs.forEach((p, i) => { const [x, y] = at(i); p.animate([mid(i), { transform: `translate(${x * 4}vw,${y * 4}vh) scale(3.2)`, opacity: 0 }], { fill: 'both', easing: 'cubic-bezier(.2,.5,.3,1)', duration: 950 }); });
    back.animate([{ opacity: 1 }, { opacity: 0 }], { fill: 'both', duration: 620 });
    root.classList.remove('fog');
    setTimeout(reset, 980);
  };

  document.addEventListener('DOMContentLoaded', () => {
    if (!arriving) { (window.requestIdleCallback || setTimeout)(build); return; }
    busy = true; build();
    const hero = document.querySelector('.hero>img');
    const ready = [...puffs.slice(0, 3), hero].filter(Boolean).map(i => i.decode().catch(() => {}));
    Promise.race([Promise.all(ready), new Promise(r => setTimeout(r, 900))]).then(part);
  });
  // Coming back with the Back button must never show a covered page
  addEventListener('pageshow', e => { if (e.persisted) reset(); });

  const target = e => {
    const a = e.target.closest && e.target.closest('#bar a[href]');
    if (!a || a.target || a.getAttribute('href')[0] === '#' || a.origin !== location.origin) return null;
    return a;
  };
  const warmed = new Set();
  const warm = e => {
    const a = target(e); if (!a || a.pathname === location.pathname || warmed.has(a.pathname)) return;
    warmed.add(a.pathname);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; document.head.append(l);
  };
  addEventListener('pointerover', warm, { passive: true });
  addEventListener('touchstart', warm, { passive: true });

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = target(e); if (!a) return;
    e.preventDefault();
    if (busy) return;
    busy = true; build();
    const menu = a.closest('details'); if (menu) menu.open = false;
    const go = () => {
      if (a.pathname === location.pathname) {
        const spot = a.hash && document.getElementById(a.hash.slice(1));
        if (a.hash !== location.hash) history.pushState(null, '', a.href);
        if (spot) spot.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' });
        part(); return;
      }
      try { sessionStorage.setItem(KEY, Date.now()); } catch (err) {}
      location.href = a.href;
      setTimeout(reset, 6000);
    };
    close().then(go, go);
  });
})();
