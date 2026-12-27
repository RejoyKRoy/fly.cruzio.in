// The header logo works like an aircraft's attitude indicator.
// With a motion sensor, the gold horizon stays level as the phone tilts. Without one, the wings bank gently.
(() => {
  const img = document.querySelector('.logo img');
  if (!img || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const box = document.createElement('span');
  box.setAttribute('style', 'display:block;width:46px;height:46px;flex:none');
  box.innerHTML = '<svg viewBox="0 0 100 100" width="46" height="46" aria-hidden="true" style="display:block"><style>#hz,#wg{transform-origin:50px 50px}#wg.sw{animation:bank 11s ease-in-out infinite}@keyframes bank{0%,100%{transform:rotate(0)}18%{transform:rotate(-13deg)}34%{transform:rotate(-5deg)}48%{transform:rotate(3deg)}66%{transform:rotate(14deg)}84%{transform:rotate(5deg)}}</style><circle cx="50" cy="50" r="44" fill="none" stroke="#e3c9a4" stroke-width="4.5"/><path id="hz" d="M7 60h31l12 12 12-12h31A44 44 0 0 1 7 60z" fill="#e3c9a4"/><g id="wg" fill="none"><path d="M12 46h30l8 8 8-8h30" stroke="#2c0711" stroke-width="13"/><path d="M14 46h28l8 8 8-8h28" stroke="#f3ebe7" stroke-width="5.5"/></g></svg>';
  img.replaceWith(box);
  const hz = box.querySelector('#hz'), wg = box.querySelector('#wg');
  let to = 0, at = 0, raf = 0, live = false;
  const step = () => {
    at += (to - at) * .14;
    if (Math.abs(to - at) < .05) { at = to; raf = 0; } else raf = requestAnimationFrame(step);
    hz.style.transform = `rotate(${at.toFixed(2)}deg)`;
    wg.style.transform = `rotate(${(at * .68).toFixed(2)}deg)`; // wings follow part way, so they never cut into the horizon
  };
  const sway = setTimeout(() => wg.classList.add('sw'), 900);
  // Where the sensor is blocked (iPhones need a pop-up first), no events arrive and the gentle bank carries on
  addEventListener('devicemotion', e => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x == null || g.y == null) return;
    if (!live) { live = true; clearTimeout(sway); wg.classList.remove('sw'); }
    const turn = screen.orientation ? screen.orientation.angle : 0;
    let r = Math.atan2(g.x, g.y) * 180 / Math.PI - turn;
    r = ((r + 540) % 360 + 360) % 360 - 180;
    r *= Math.min(1, Math.hypot(g.x, g.y) / 3); // settle level when the phone lies flat
    r = Math.max(-40, Math.min(40, r));
    if (Math.abs(r - to) > .4) { to = r; if (!raf) raf = requestAnimationFrame(step); }
  });
})();
