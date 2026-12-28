// Return to the cover along a single, interruptible flight: a paper plane by day, a shooting star at night.
(() => {
  const button = document.getElementById('toTop');
  const ring = document.getElementById('read');
  const nav = document.querySelector('.nav');
  const cover = document.querySelector('.cover');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;

  function progress() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const fraction = Math.min(1, Math.max(0, scrollY / max));
    ring.setAttribute('stroke-dashoffset', 100 * (1 - fraction));
    // Show the plane when the sticky navigation covers the last of the photo.
    const visible = cover.getBoundingClientRect().bottom <= nav.offsetHeight + 4;
    button.classList.toggle('show', visible);
    button.tabIndex = visible ? 0 : -1;
  }
  addEventListener('scroll', progress, { passive: true });
  addEventListener('resize', progress);
  if ('ResizeObserver' in window) new ResizeObserver(progress).observe(document.body);
  progress();

  function home() {
    scrollTo({ top: 0, behavior: 'instant' });
    if (document.activeElement === button || document.activeElement === document.body) {
      nav.tabIndex = -1;
      nav.focus({ preventScroll: true });
    }
  }

  button.addEventListener('click', () => {
    if (active) return;
    // Replace the current address without loading another document or firing
    // a hash change. Local previews must keep their file path.
    const cleanURL = location.protocol === 'file:' ? location.pathname + location.search : '/';
    history.replaceState(history.state, '', cleanURL);
    if (motion.matches || !window.AbortController) return home();

    const origin = button.getBoundingClientRect();
    const startY = scrollY;
    const w = innerWidth, h = innerHeight, mobile = w <= 640;
    const x = origin.left + origin.width / 2, y = origin.top + origin.height / 2;
    // Aim the loop at the mountains, below the name and above the bio.
    const height = Math.min(cover.offsetHeight, h - nav.offsetHeight);
    const horizon = nav.offsetHeight + height * (mobile ? .66 : .70);
    const r = Math.min(height * .165, w * .094, 85);
    const cx = w * (mobile ? .67 : .69);
    const night = getComputedStyle(document.documentElement).colorScheme === 'dark';
    const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    // The star and the plane fly the same way: up, once around over the mountains, and off to the left.
    curve.setAttribute('d', [
      'M', x, y,
      'C', x - r, horizon + r*.8, cx + r*.6, horizon - r*1.8, cx - r*1.25, horizon,
      'C', cx - r*3, horizon + r*1.7, cx + r*1.4, horizon + r*1.45, cx, horizon - r*.1,
      'C', cx - r*1.3, horizon - r*1.55, w*.35, horizon, -65, horizon - r
    ].join(' '));
    const total = curve.getTotalLength();
    const trail = Array.from({length: Math.ceil(total/5)}, (_, i) => {
      const p = curve.getPointAtLength(i * 5);
      return p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    });
    const scene = document.createElementNS(curve.namespaceURI, 'svg');
    scene.setAttribute('aria-hidden', 'true');
    scene.setAttribute('class', 'flight');
    scene.innerHTML = night ? '<path fill="none" stroke="#5fe0b8" stroke-width="5" stroke-linecap="round" style="filter:blur(3px)"/>' +
      '<path fill="none" stroke="#f2fffa" stroke-width="1.7" stroke-linecap="round"/>' +
      '<use href="#star" x="-20" y="-20" width="40" height="40"/>'
      : '<path fill="none" stroke="#fff9ec" stroke-width="3.5"/>' +
      '<path fill="none" stroke="#254969" stroke-width="1.6" stroke-dasharray="5 6"/>' +
      '<use href="#glider" x="-50" y="-36" width="100" height="72"/>';
    document.body.append(scene);
    const plane = scene.querySelector('use');
    const strokes = scene.querySelectorAll('path');
    const controller = new AbortController();
    const start = performance.now();
    let frame;
    active = true;
    button.classList.add('flying');

    function stop() {
      controller.abort();
      cancelAnimationFrame(frame);
      scene.remove();
      active = false;
      button.classList.remove('flying');
      progress();
    }
    const options = {passive: true, signal: controller.signal};
    for (const event of ['wheel','touchstart','keydown','pointerdown','pagehide']) {
      // The second click of a double click is not a wish to stop
      addEventListener(event, () => { if (!/pointer|touch/.test(event) || performance.now() - start > 400) stop(); }, options);
    }
    // Mobile browser chrome can resize the viewport as the page scrolls.
    addEventListener('resize', () => { if (innerWidth !== w) stop(); }, options);
    motion.addEventListener('change', () => { stop(); home(); }, options);

    function animate(now) {
      const t = Math.max(0, Math.min(1, (now-start)/1450));
      const travel = Math.min(1, t/.64);
      scrollTo({top: Math.round(startY*(1-travel)**3), behavior:'instant'});
      const distance = total*(.15*t + .85*t*t*(3-2*t));
      const pos = curve.getPointAtLength(distance);
      const prev = curve.getPointAtLength(distance - 2);
      const angle = Math.atan2(pos.y-prev.y, pos.x-prev.x)*180/Math.PI;
      const scale = (mobile ? .44 : .64)*(night ? .8 + .2*Math.sin(Math.PI*t) : .45 + .55*Math.sin(Math.PI*t));
      plane.setAttribute('transform', 'translate('+pos.x+' '+pos.y+') rotate('+(night ? t*160 : angle)+') scale('+scale+')');

      const from = Math.max(0, Math.floor((distance - total*.32)/5));
      const to = Math.max(0, Math.ceil((distance - (night ? 0 : 17*scale))/5));
      const line = to > from ? 'M' + trail.slice(from, to).join(' L') : '';
      strokes.forEach((path, i) => {
        path.setAttribute('d', line);
        path.setAttribute('stroke-dashoffset', from * 5);
        path.style.opacity = Math.min(1,(1-t)*6) * (i ? .9 : night ? .5 : .64);
      });
      if (t < 1) frame = requestAnimationFrame(animate);
      else { stop(); home(); }
    }
    frame = requestAnimationFrame(animate);
  });
})();
