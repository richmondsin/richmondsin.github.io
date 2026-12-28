// A paper glider crosses an illustrated version of the Alps before dusk. At night the same journey is
// a constellation that a wandering light draws from star to star, under the northern lights.
(() => {
  const cover = document.querySelector('.cover');
  const film = cover.querySelector('.opening');
  const canvas = film.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  let storyEnd = 0;
  const captions = Array.from(film.querySelectorAll('.milestone'), element => {
    const start = storyEnd;
    storyEnd += Number(element.dataset.seconds);
    return { element, start, end: storyEnd };
  });
  const byline = film.querySelector('.byline');
  byline.textContent = cover.querySelector('h1').textContent;
  const controls = cover.querySelector('.playback');
  const toggle = controls.querySelector('#playback');
  const skip = controls.querySelector('#skip');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!ctx || !window.ResizeObserver || !window.IntersectionObserver || !window.AbortController) return;
  // Play on a fresh homepage visit or reload, never on a return via history.
  if (reduced.matches || (location.hash && location.hash !== '#top') ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  const duration = storyEnd + 1;
  const H = 450;
  const FADE = 950;   // ms, in step with the colours of the page
  let W, phone, ridges, route, length, trail, yearSize, nodes;
  let night = isNight();   // 0 by day, 1 by night, and in between while the theme changes
  function isNight() {
    return Number(getComputedStyle(film).colorScheme === 'dark');
  }
  function mix(day, dark) {
    if (night === 0 || night === 1) return night ? dark : day;
    const channel = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
    return 'rgb(' + [1, 3, 5].map(i =>
      Math.round(channel(day, i) + (channel(dark, i) - channel(day, i)) * night)) + ')';
  }
  function ease(t, start, end) {
    const x = Math.min(1, Math.max(0, (t - start) / (end - start)));
    return x * x * (3 - 2 * x);
  }

  // Draw the terrain once at display resolution. Subdividing each edge gives
  // the skyline and snow gullies the same broken contours at different scales.
  function landscape(dark) {
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const pen = layer.getContext('2d');
    pen.scale(layer.width / W, layer.height / H);
    let seed = 849;
    function random() {
      seed = seed * 16807 % 2147483647;
      return seed / 2147483647;
    }
    function edge(a, b, roughness) {
      const [x, y] = a, [u, v] = b;
      if (Math.abs(x - u) + Math.abs(y - v) < 4) {
        pen.lineTo(u, v);
        return;
      }
      const jitter = (random() - .5) * roughness;
      const middle = [(x + u) / 2 + (v - y) * jitter, (y + v) / 2 + (x - u) * jitter];
      edge(a, middle, roughness);
      edge(middle, b, roughness);
    }
    function polygon(points, color, roughness = .22) {
      pen.beginPath();
      pen.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) edge(points[i-1], points[i], roughness);
      pen.fillStyle = color;
      pen.fill();
    }
    function range(profile, light, shade) {
      const points = profile.map(([x, y]) => [W * x, phone ? 145 + .71 * y : y]);
      pen.beginPath();
      pen.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) edge(points[i-1], points[i], .22);
      pen.lineTo(W + 100, H + 20);
      pen.lineTo(-100, H + 20);
      pen.fillStyle = light;
      pen.fill();
      if (!shade) return;
      pen.save();
      pen.clip();
      for (let i = 1; i < points.length - 1; i++) {
        const [x,y] = points[i];
        if (y > points[i-1][1] || y > points[i+1][1]) continue;
        const span = Math.max(58, points[i+1][0] - x);
        const depth = H - y + 30;
        // A sunlit face, a shaded face and narrow strips of exposed rock.
        polygon([[x,y], [x - span*.4,y + depth], [x + span*1.8,y + depth],
          [x + span*.96,y + depth*.32], [x + span,y - 10]], shade, .21);
        for (let j = 0; j < 46; j++) {
          const side = random() > .48 ? 1 : -1;
          const dx = side * span * random() * 1.65 - depth*.12;
          const dy = depth * (.4 + random() * .6);
          const start = random() * .54;
          pen.globalAlpha = .25 + random() * .53;
          polygon([[x + dx * start, y + dy * start], [x + dx, y + dy],
            [x + dx + side * random() * span * .1, y + dy]], side > 0 ? light : shade, .23);
        }
        pen.globalAlpha = 1;
      }
      pen.restore();
    }
    const palette = dark
      ? ['#35505e','#33475e','#3d4561','#778aa5','#354461','#283450','#19263f','#0c1627']
      : ['#ecbe9f','#cdbdc0','#a6aec0','#fff7e8','#859db8','#587895','#365575','#1a3552'];
    range([[-.1,330],[.28,285],[.46,318],[.55,288],[.63,316],[.7,300],[.77,322],[.89,268],[1.1,316]], palette[0]);
    range([[-.1,340],[.33,247],[.38,280],[.42,259],[.54,328],[.57,320],[.64,346],[.74,320],[.83,250],[.91,284],[1.1,200]], palette[1], palette[2]);
    range([[-.1,260],[.015,232],[.056,245],[.126,162],[.15,176],[.19,210],[.219,188],[.27,239],[.31,230],[.38,282],[.407,264],[.49,335],[.59,354],[.66,385],[.83,307],[.86,315],[.945,235],[1.05,278]], palette[3], palette[4]);
    range([[-.1,202],[.085,299],[.112,282],[.25,348],[.31,341],[.48,384],[.55,375],[.72,414],[.86,350],[1.08,310]], palette[5]);
    range([[-.1,256],[.08,346],[.18,362],[.39,419],[.58,448],[.71,406],[.86,384],[1.1,288]], palette[6]);

    // Silhouettes of firs in the foreground.
    pen.fillStyle = palette[7];
    for (let x = -5; x < W + 10; x += 1 + random()*4) {
      const rim = Math.pow(Math.abs(x/W - .52) * 2, 2);
      const y = H + 31 - rim*107 + 6*Math.sin(x/38) + random()*10;
      const h = (6 + random()**3 * 49) * (.25 + rim);
      pen.beginPath();
      pen.moveTo(x, y-h);
      for (let i = 1; i < 9; i++) {
        pen.lineTo(x - h*i*.026*random(), y - h + h*i*.125);
        pen.lineTo(x - h*i*.007, y - h + h*i*.113);
      }
      pen.lineTo(x - 4, H+4);
      pen.lineTo(x + 5, H+4);
      for (let i = 8; i > 0; i--) {
        pen.lineTo(x + h*i*.007, y - h + h*i*.113);
        pen.lineTo(x + h*i*.026*random(), y - h + h*i*.125);
      }
      pen.fill();
    }
    return layer;
  }

  function compose() {
    const {width, height} = cover.getBoundingClientRect();
    W = H * width / height;
    phone = matchMedia('(max-width: 640px)').matches;
    yearSize = phone ? 17 : Math.max(18, H * 12 / height);
    const scale = Math.min(devicePixelRatio, 2, 3840/width);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ctx.setTransform(canvas.width/W, 0, 0, canvas.height/H, 0, 0);
    // The same mountains by day and by night, blended while the theme changes.
    ridges = [landscape(false), landscape(true)];
    // Use distance along a continuous curve, so banking and the trail coincide.
    route = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const points = phone
      ? [[-.08,258],[.09,261],[.3,226],[.45,254],[.58,293],[.38,332],[.36,268],[.34,227],[.74,214],[.8,263],[.84,300],[.62,276],[.65,353]]
      : [[-.045,125],[.08,128],[.19,11],[.3,86],[.4,156],[.276,210],[.26,115],[.235,24],[.409,56],[.403,159],[.397,251],[.55,234],[.65,306]];
    route.setAttribute('d', points.map(([x,y],i) => (i === 0 ? 'M' : i === 1 ? 'C' : '') + x*W + ' ' + y).join(' '));
    length = route.getTotalLength();
    trail = Array.from({length: Math.ceil(length/3)}, (_, i) => route.getPointAtLength(i*3));
    // The night's constellation: one line of stars, from chapter to chapter. The chapters stand where the plane
    // passes them. The smaller stars between them step a little off the straight line.
    const stops = captions.map(({start}) => distance(start * 7.55 / storyEnd));
    const between = [[.24, -.1, .5, .07, .77, -.08], [.52, -.16]];
    nodes = [];
    stops.forEach((d, i) => {
      const a = route.getPointAtLength(d);
      nodes.push({ d, x: a.x, y: a.y, chapter: true });
      if (i === stops.length - 1) return;
      const b = route.getPointAtLength(stops[i+1]), way = between[i] || [];
      for (let j = 0; j < way.length; j += 2) {
        const f = way[j], off = way[j+1];
        nodes.push({ d: d + (stops[i+1] - d)*f, x: a.x + (b.x - a.x)*f - (b.y - a.y)*off, y: a.y + (b.y - a.y)*f + (b.x - a.x)*off, chapter: false });
      }
    });
  }

  function distance(t) {
    return length * (.115 + .885 * Math.min(1, t / 7.35));
  }

  // While the theme changes, the plane's curve bends into the line of stars (or back), and everything on it
  // moves along, so the plane turns into the star that draws the line without either of them jumping.
  function bend(d, on = route.getPointAtLength(d)) {
    if (night === 0) return on;
    let i = 0;
    while (i < nodes.length - 2 && d > nodes[i+1].d) i++;
    const a = nodes[i], b = nodes[i+1], f = Math.min(1, Math.max(0, (d - a.d) / (b.d - a.d)));
    const x = a.x + (b.x - a.x)*f, y = a.y + (b.y - a.y)*f;
    return { x: on.x + (x - on.x)*night, y: on.y + (y - on.y)*night };
  }

  // Leave a dated waypoint on the trail as the plane reaches each chapter.
  function waypoints(t) {
    ctx.save();
    ctx.font = '600 ' + yearSize + 'px "Instrument Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    captions.forEach(({element: caption, start}, i) => {
      const arrival = start * 7.55 / storyEnd;
      if (t <= arrival) return;
      const point = route.getPointAtLength(distance(arrival));
      const alpha = ease(t, arrival + .18, arrival + .52) * (1 - ease(t, 6.7, 7.42));
      const pulse = ease(t, arrival + .2, arrival + .95);
      ctx.globalAlpha = alpha * (1 - pulse) * (1 - night);
      ctx.strokeStyle = '#f39b50';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6 + 15*pulse, 0, 2*Math.PI);
      ctx.stroke();
      ctx.globalAlpha = alpha * (1 - night);
      ctx.fillStyle = '#fb9e52';
      ctx.strokeStyle = mix('#23405e', '#fff3da');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 5.5, 0, 2*Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = alpha;
      const beside = !phone && i === 2;
      const x = point.x + (beside ? 13 + ctx.measureText(caption.dataset.year).width/2 : 0);
      const y = point.y + (beside ? 0 : i === 1 ? 1 : -1) * (13 + yearSize/2);
      // Like the text of the page, the years change colour in the middle, so they are never grey on grey.
      const [ink, halo] = night < .5 ? ['#192d46', '#fff7e8'] : ['#fff7e8', '#192d46'];
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.globalAlpha = alpha * Math.abs(2*night - 1);
      ctx.strokeStyle = halo;
      ctx.strokeText(caption.dataset.year, x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ink;
      ctx.fillText(caption.dataset.year, x, y);
    });
    ctx.restore();
  }

  // A point of light with a soft glow. The brighter ones have four fine rays.
  function star(x, y, r, alpha, rays = 0) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r*5);
    glow.addColorStop(0, 'rgba(190,255,232,.55)');
    glow.addColorStop(1, 'rgba(110,230,195,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r*5, y - r*5, r*10, r*10);
    ctx.fillStyle = '#f4fffb';
    ctx.beginPath();
    if (rays) for (let i = 0; i < 8; i++) {
      const a = i*Math.PI/4, d = i % 2 ? r*.62 : r*rays;
      ctx.lineTo(x + d*Math.sin(a), y - d*Math.cos(a));
    } else ctx.arc(x, y, r, 0, 2*Math.PI);
    ctx.fill();
  }
  function thread(a, b, part, alpha) {   // a line between two stars that stops short of both
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), gap = Math.min(7, l*.2), to = Math.min(part*l, l - gap);
    if (alpha <= 0 || to <= gap) return;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(a.x + dx*gap/l, a.y + dy*gap/l);
    ctx.lineTo(a.x + dx*to/l, a.y + dy*to/l);
    ctx.stroke();
  }
  function constellation(t) {
    const d = distance(t), shown = night * (1 - ease(t, 6.9, 7.42)), k = phone ? .8 : 1;
    if (shown <= 0) return;
    ctx.save();
    ctx.strokeStyle = '#a9ecd6';
    ctx.lineWidth = phone ? .9 : 1.15;
    let head;
    if (night < 1) {
      ctx.globalAlpha = .62*shown;
      ctx.beginPath();
      for (let i = Math.floor(nodes[0].d/3); i*3 < Math.min(d, nodes[nodes.length-1].d); i++) {
        const p = bend(i*3, trail[i]);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    nodes.forEach((node, i) => {
      const at = night < 1 ? bend(node.d) : node;
      const next = nodes[i+1], since = (d - node.d) / length * 7.35;   // roughly seconds
      if (next && d > node.d) {
        const part = Math.min(1, (d - node.d) / (next.d - node.d));
        if (night === 1) thread(node, next, part, .62*shown);
        if (part < 1) head = { ...bend(d), from: at };
      }
      const lit = i === 0 ? 1 : ease(since, 0, .25), twinkle = .86 + .14*Math.sin(t*3 + i*2.1);
      star(at.x, at.y, (node.chapter ? 2.5 : 1.7)*k*(1 + .8*lit*(1 - ease(since, .1, .7))), lit*twinkle*shown, node.chapter ? 3.4 : 0);
    });
    if (head && t < 6.9) {   // the light that draws it
      const lit = shown * ease(night, .3, .8);
      const tail = ctx.createLinearGradient(head.x, head.y, head.from.x, head.from.y);
      tail.addColorStop(0, '#ffffff');
      tail.addColorStop(1, 'rgba(150,240,210,0)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 2*k;
      ctx.globalAlpha = shown * ease(night, .8, 1);
      ctx.beginPath();
      ctx.moveTo(head.x, head.y);
      ctx.lineTo(head.from.x + (head.x - head.from.x)*.35, head.from.y + (head.y - head.from.y)*.35);
      ctx.stroke();
      star(head.x, head.y, 2.1*k*(1 + 1.2*(1 - ease(night, .5, 1))), lit, 3);
    }
    ctx.restore();
  }

  function glider(t) {
    const d = distance(t);
    const pos = bend(d);
    const prev = bend(d-1);
    const vanish = ease(t, 4.2, 7.55);
    const size = (phone ? .44 : .7 * Math.min(1, W/1360)) * (1 - .93 * vanish);
    const day = 1 - ease(t, 6.4, 7.42);
    ctx.save();
    if (night < 1) {
      ctx.globalAlpha = day * (1 - night);
      ctx.strokeStyle = '#45607a';
      ctx.lineWidth = phone ? 1.4 : 1.65;
      ctx.lineCap = 'round';
      ctx.setLineDash([5, 7]);
      const start = Math.floor(distance(0)/3);
      ctx.beginPath();
      for (let i = start; i*3 < d - 27*size; i++) {
        const p = bend(i*3, trail[i]);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    waypoints(t);
    if (night === 1) return ctx.restore();
    ctx.globalAlpha = day * (1 - ease(night, .45, .9));   // it folds up into the star
    ctx.translate(pos.x, pos.y);
    ctx.rotate(Math.atan2(pos.y - prev.y, pos.x - prev.x));
    const fold = 1 - .85*ease(night, 0, .9);
    ctx.scale(size*fold, size*fold);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#213c57';
    const bank = Math.sin(t * 1.95) * 8;
    for (const [shape, fill] of [
      ['M-62 ' + (-32 + bank) + ' L62 0 L-29 1 Z', '#fffdf7'],
      ['M-29 1 L62 0 L-21 40 Z', '#c96a32'],
      ['M-21 40 L-8 9 L62 0 Z', '#ffb658'],
      ['M-8 9 L62 0 L-42 ' + (43 + bank) + ' Z', '#fff2d6']
    ]) {
      const path = new Path2D(shape);
      ctx.fillStyle = fill;
      ctx.fill(path);
      ctx.stroke(path);
    }
    ctx.restore();
  }

  function paint(elapsed) {
    // Keep the flight and sunset in sync with the last caption.
    const t = elapsed * 7.55 / storyEnd;
    ctx.clearRect(0,0,W,H);
    const dusk = ease(t, 5.4, 8.7);
    const sunY = (phone ? 305 : 274) + t*2 + dusk*75;
    const glow = ctx.createLinearGradient(0,0,0,H);
    glow.addColorStop(0, mix('#d2e3ee', '#101929'));
    glow.addColorStop(.43, mix('#faf4e8', '#253756'));
    glow.addColorStop(.78, mix('#ffcd99', '#28525c'));
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,W,H);
    if (night) {
      for (let i = 1; i <= 76; i++) {
        ctx.fillStyle = 'rgba(255,255,255,' + night * (.48 + .3*Math.sin(t*1.8 + i)) + ')';
        const x = W * (i*.618 % 1), y = (i*i*73 % 229);
        ctx.fillRect(x,y,1.6,1.6);
      }
    }
    if (night && window.aurora?.ready) {
      ctx.globalAlpha = night;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(aurora.canvas, 0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      // Quieter behind the words, so they stay easy to read however bright the lights are
      ctx.save();
      ctx.globalAlpha = ease(night, .6, 1);
      ctx.translate((phone ? .5 : .71)*W, H*(phone ? .19 : .21));
      ctx.scale(phone ? .62*W : .32*W, H*.3);
      const calm = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      calm.addColorStop(0, 'rgba(10,22,36,.66)');
      calm.addColorStop(.55, 'rgba(10,22,36,.5)');
      calm.addColorStop(1, 'rgba(10,22,36,0)');
      ctx.fillStyle = calm;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(49, 86, 147,' + dusk*.37 + ')';
    ctx.fillRect(0,0,W,H);
    if (night < 1) {   // no sun after dark
      ctx.globalAlpha = 1 - night;
      ctx.fillStyle = '#f49352';
      ctx.beginPath();
      ctx.arc(.65*W, sunY, phone ? 31 : 42, 0, Math.PI*2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // The mountains slide up into place, then draw closer at dusk. They grow evenly from the
    // foot of the valley, below the sun, so they are never stretched.
    const zoom = 1 + dusk*80/H, x = .65*W * (1 - zoom), y = H * (1 - zoom) + 32 * (1 - ease(t, -.6, 2.4));
    if (night < 1) ctx.drawImage(ridges[0], x, y, W * zoom, H * zoom);
    if (night > 0) {
      ctx.globalAlpha = night;
      ctx.drawImage(ridges[1], x, y, W * zoom, H * zoom);
      ctx.globalAlpha = 1;
    }
    if (t < 7.42) {
      constellation(t);
      glider(t);
    }
    captions.forEach(({element, start, end}) => {
      const fadeIn = start === 0 ? 1 : ease(elapsed, start, start + .2);
      element.style.opacity = fadeIn - ease(elapsed, end - .2, end);
    });
    byline.style.opacity = 1 - ease(elapsed, storyEnd - .35, storyEnd);
    const shown = 1 - ease(elapsed, storyEnd, duration);
    film.style.opacity = shown;
    // Both melt into the page at the foot, so keep the photo out of there until the film starts to go.
    cover.style.setProperty('--reveal', Math.min(1, (1 - shown) * 5));
  }

  let time = 0, last = 0, frame;
  let playing = true;
  function tick(now) {
    if (last) time = Math.min(duration, time + (now - last)/1000);
    last = now;
    if (time >= duration) return finish();
    paint(time);
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    last = 0;
    if (playing && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function togglePlayback() {
    playing = !playing;
    const icon = playing ? 'pause' : 'play';
    toggle.querySelectorAll('path').forEach(p => p.toggleAttribute('hidden', p.id !== icon));
    toggle.title = (playing ? 'Pause' : 'Resume') + ' intro';
    toggle.setAttribute('aria-label', toggle.title);
    schedule();
  }
  function finish() {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(fading);
    playing = false;
    listeners.abort();
    themeObserver.disconnect();
    sizeObserver.disconnect();
    visibilityObserver.disconnect();
    controls.hidden = film.hidden = true;
    cover.style.removeProperty('--reveal');
    canvas.width = 0;
    ridges = null;
  }
  function refresh() {
    compose();
    paint(time);
  }
  // Fade the scene without touching the flight, which keeps its own clock.
  let fading;
  // The curve of --turn, so the scene passes the middle together with the page, when the text changes colour
  function turn(x) {
    if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
    let a = 0, b = 1, t = .5;
    for (let i = 0; i < 20; i++) {
      t = (a + b) / 2;
      if (3*(1-t)**2*t*.25 + 3*(1-t)*t*t*.3 + t**3 < x) a = t; else b = t;
    }
    return 3*(1-t)**2*t*.1 + 3*(1-t)*t*t + t**3;
  }
  function changeTheme() {
    cancelAnimationFrame(fading);
    const from = night, to = isNight();
    if (from === to) return;
    const wait = 1000 * parseFloat(document.documentElement.style.getPropertyValue('--wait')) || 0;   // night falls with the page
    let start;
    fading = requestAnimationFrame(function fade(now) {
      start ??= now;
      const done = (now - start - wait) / (FADE * Math.abs(to - from));   // shorter when turned back halfway, like the page
      night = done >= 1 ? to : from + (to - from) * turn(done);
      if (!playing) paint(time);
      if (night !== to || window.aurora?.waking) fading = requestAnimationFrame(fade);   // until the stars have lit the whole sky
      else if (!playing) setTimeout(() => { if (!playing && ridges) paint(time); }, 80);
    });
  }

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const themeObserver = new MutationObserver(changeTheme);
  const sizeObserver = new ResizeObserver(refresh);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) finish();
  });
  toggle.addEventListener('click', togglePlayback, options);
  skip.addEventListener('click', finish, options);
  document.getElementById('toTop').addEventListener('click', finish, options);
  document.addEventListener('visibilitychange', schedule, options);
  window.addEventListener('pagehide', finish, options);
  reduced.addEventListener('change', finish, options);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', changeTheme, options);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sizeObserver.observe(cover);
  visibilityObserver.observe(cover);
  refresh();
  controls.hidden = film.hidden = false;
  schedule();
})();
