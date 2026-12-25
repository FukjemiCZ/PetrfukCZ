// Jediný pohybový skript: předává polohu myši (--mx, --my, −1 až 1) a postup
// posouvání sekcí [data-p] (--p, 0 až 1). Všechen pohyb a 3D počítá CSS.
{
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
  let tx = 0, ty = 0, x = 0, y = 0, run = false;
  const step = () => {
    x += (tx - x) * .09; y += (ty - y) * .09;
    root.style.setProperty('--mx', x.toFixed(4)); root.style.setProperty('--my', y.toFixed(4));
    run = Math.abs(tx - x) + Math.abs(ty - y) > .002;
    if (run) requestAnimationFrame(step);
  };
  addEventListener('pointermove', e => {
    if (calm.matches || e.pointerType === 'touch') return;
    tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
    if (!run) { run = true; requestAnimationFrame(step); }
  }, { passive: true });
  const parts = [...document.querySelectorAll('[data-p]')];
  const scroll = () => parts.forEach(el => {
    if (calm.matches) return;
    const r = el.getBoundingClientRect();
    const p = el.dataset.p === 'pin' ? -r.top / (r.height - innerHeight) : -r.top / r.height;
    const v = Math.min(1, Math.max(0, p));
    if (el._p === v) return;
    el._p = v; el.style.setProperty('--p', v.toFixed(5));
    el.dispatchEvent(new CustomEvent('progress', { detail: v }));
  });
  addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll);
  requestAnimationFrame(scroll);
}
