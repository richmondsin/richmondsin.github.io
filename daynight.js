// The dark mode switch. Its moon is a ball that rolls over the sun. Just before it covers it, sparks fly
// off its rim on all sides, spread out in a round swirl and cool from gold to violet as night falls. Going back
// to day, all of it runs in reverse. CSS fades the page and the cover photo.
(() => {
  const root = document.documentElement;
  const button = document.getElementById('themeBtn');
  const sun = button.querySelector('.sun');
  const knob = button.querySelector('.knob');
  const cover = document.querySelector('.cover');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const SPREAD = 2.5, GATHER = 1.2;   // seconds
  // The moon's way, from 0 to 1: it gathers speed until PUSH, which takes RUNUP seconds. Night starts to fall
  // when it touches the sun, and the sparks fly when only a sliver of the sun is left.
  const TOUCH = .38, PUSH = .45, SLIVER = .87, RUNUP = .36;
  const START = .1;                   // where the first sparks leave the sun, see q below

  const isDark = () => (root.getAttribute('data-theme') || (system.matches ? 'dark' : 'light')) === 'dark';
  const sync = () => button.setAttribute('aria-checked', String(isDark()));
  const clamp = x => Math.min(1, Math.max(0, x));

  function link(gl, vertex, fragment) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const places = {};
    return (key, ...v) => gl['uniform' + v.length + 'f'](places[key] ??= gl.getUniformLocation(program, key), ...v);
  }

  /* ---------- The moon ---------- */
  // A ball lit by the sun beside it, or behind it. images/moon.webp is a map of its surface: brightness,
  // then the slope to the east and to the north. It turns exactly as far as it rolls.
  const BALL = `#version 300 es
precision highp float;
uniform sampler2D uMap;
uniform float uSide, uRoll, uNight;   // width in device pixels, turn in radians, 0 to 1
out vec4 o;
void main() {
  vec2 p = (gl_FragCoord.xy / uSide * 2. - 1.) / .98;
  float d = length(p), edge = clamp((1. - d) * uSide * .5 + .5, 0., 1.);
  if (edge <= 0.) { o = vec4(0); return; }
  if (d > .999) p *= .999 / d;
  vec3 n = vec3(p, sqrt(1. - dot(p, p)));
  float a = .35 - uRoll, c = cos(a), s = sin(a);
  mat3 turn = mat3(c, 0, -s, 0, 1, 0, s, 0, c), lean = mat3(.969, -.247, 0, .247, .969, 0, 0, 0, 1);
  mat3 m = lean * turn;                // from the switch to the ball's own axes
  vec3 b = m * n;
  vec2 at = vec2(atan(b.x, b.z) / 6.2831853 + .5, acos(clamp(b.y, -1., 1.)) / 3.1415927);
  vec3 t = textureLod(uMap, at, log2(max(1., 512. / (3.1415927 * uSide))) - .4).rgb;
  vec2 slope = (t.gb * 2. - 1.) * 1.9 * 1.25;
  vec3 east = normalize(vec3(b.z, 0, -b.x) + 1e-5), north = cross(b, east);
  vec3 rough = normalize(b - slope.x * east - slope.y * north) * m;
  vec3 l = normalize(mix(vec3(.86, .3, .52), vec3(.3, .42, -.52), uNight));
  float dark = smoothstep(0., 1., uNight * 1.15);
  vec3 lit = clamp(dot(rough, l), 0., 1.) * clamp((dot(n, l) + .12) / .2, 0., 1.) * mix(vec3(2.3, 2.05, 1.7), vec3(2.57, 2.045, 1.23), uNight);
  vec3 col = t.r * 1.25 * (lit + mix(vec3(.3, .31, .34), vec3(.05, .075, .15), dark) * (.45 + .55 * n.z));
  o = vec4(pow(1. - exp(-col), vec3(1. / 2.2)), 1) * edge;
}`;
  const FULL = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID << 1 & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
  const ball = document.createElement('canvas');
  const moon = { x: isDark() ? 1 : 0, speed: 0, set: null };
  let ballGL, map;

  async function prepareMoon() {
    if (moon.set) return;
    ballGL ||= ball.getContext('webgl2', { antialias: false, depth: false });
    if (!ballGL || ballGL.isContextLost()) return;
    try {
      if (!map) {
        const image = new Image();
        image.src = 'images/moon.webp?v=1';
        await image.decode();
        map = image;
      }
      const gl = ballGL, set = link(gl, FULL, BALL);
      if (!set) return;
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      moon.set = set;
      showMoon();
      knob.append(ball);
    } catch (e) {}   // opened as a file: the two still pictures in the CSS stand in
  }
  function showMoon() {
    if (!moon.set) return;
    const d = knob.offsetWidth, side = Math.round(d * Math.max(2, Math.min(devicePixelRatio || 1, 3)));
    if (ball.width !== side) ball.width = ball.height = side;
    ballGL.viewport(0, 0, side, side);
    moon.set('uSide', side);
    moon.set('uRoll', moon.x * (button.offsetWidth - button.offsetHeight) / (d / 2));   // rolls without slipping
    moon.set('uNight', clamp(moon.x));
    ballGL.drawArrays(ballGL.TRIANGLES, 0, 3);
  }
  // The moon is heavy: slow to get going, hard to turn round, and long to come to rest.
  function rollMoon(dark, dt) {
    const goal = dark ? 1 : 0;
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      if (dark && moon.x < PUSH) moon.speed += 2 * PUSH / RUNUP ** 2 * h;
      else moon.speed += ((goal - moon.x) * 34 - moon.speed * 11.4) * h;
      moon.x += moon.speed * h;
      if (moon.x < 0 || moon.x > 1) moon.x = clamp(moon.x), moon.speed = 0;
    }
    const still = Math.abs(goal - moon.x) < .002 && Math.abs(moon.speed) < .02;
    if (still) moon.x = goal, moon.speed = 0;
    button.style.setProperty('--night', clamp(moon.x).toFixed(4));
    showMoon();
    return !still;
  }
  function placeMoon() {
    moon.x = isDark() ? 1 : 0;
    moon.speed = 0;
    button.style.removeProperty('--night');
    showMoon();
  }

  /* ---------- The stars ---------- */
  // Everything depends on q alone: 0 is day, with every star inside the sun, and 1 is night, with all of
  // them spread out and at rest. So the way back is the same path, and it can turn round at any moment.
  const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uSize, uSun;        // the window and the middle of the sun, in CSS pixels
uniform float uShow, uQ, uTail, uLong, uRim, uReach, uThick, uPixel, uCount;
out vec2 vAt;
out vec3 vStar;                  // age, tone, strength
float ramp(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
vec4 hash(float n) { return fract(sin(vec4(n, n + 17.3, n + 41.7, n + 73.1) * 12.9898) * 43758.5453); }
vec3 place(float i, vec4 h, float q) {
  float born = .1 + .16 * h.z, age = clamp((q - born) / (1. - born), 0., 1.);
  // They fly off at different speeds, like sparks, and each slows down at its own distance.
  float far = uReach * sqrt((i + .5) / uCount), fast = mix(.35 + .85 * h.w * h.w, 1., smoothstep(0., .3, age));
  float r = uRim + far * (1. - exp(-2.7 * age * fast * uReach / far));
  float a = i * 2.39996323 + (h.x - .5) * .4;             // evenly, from all around the rim
  a += .85 * log((r + 40.) / (uRim + 40.)) + .75 * age;   // the swirl
  return vec3(uSun + r * vec2(cos(a), -sin(a)), age);
}
void main() {
  float i = float(gl_InstanceID), s = float(gl_VertexID >> 1), side = float(gl_VertexID & 1) * 2. - 1.;
  vec4 h = hash(i * 1.37 + 1.);
  vec3 head = place(i, h, uQ), tail = place(i, h, clamp(uQ - uTail * (.7 + .6 * h.w), 0., 1.));
  vec2 way = head.xy - tail.xy;
  float most = uLong * (1. + 1.2 * ramp(.25, .02, head.z));
  float run = length(way); if (run > most) { tail.xy = head.xy - way * most / run; }
  float want = uThick * (.7 + .6 * h.y), thick = max(want, uPixel * .7);
  way = run > .01 ? way / run : vec2(1, 0);
  // Half a dot of room at both ends, so a star that stands still is a small round dot
  vec2 at = mix(head.xy + way * thick * 1.5, tail.xy - way * thick * 1.5, s) + vec2(-way.y, way.x) * side * thick * 1.5;
  vAt = vec2(s, side);
  vStar = vec3(head.z, h.w, ramp(0., .03, head.z) * mix(.55, 1., ramp(.02, .16, head.z)) * (1. - ramp(.62 + .2 * h.y, 1., head.z)) * (.45 + .55 * h.y) * want / thick * uShow);
  gl_Position = vStar.z < .004 ? vec4(2, 2, 2, 1) : vec4(at / uSize * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;
  const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize, uPixels;
uniform vec4 uName;              // the name on the cover: x, y, width, height
uniform vec3 uMoon;              // the moon: x, y, radius. Sparks fly from behind it
uniform float uBar, uCover, uDay;   // the foot of the menu bar and of the cover, and how light the page is
in vec2 vAt; in vec3 vStar;
out vec4 o;
float ramp(float a, float b, float x) { x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
void main() {
  vec2 q = vec2(gl_FragCoord.x, uPixels.y - gl_FragCoord.y) / uPixels * uSize;
  float a = exp(-vAt.y * vAt.y * 4.) * ramp(0., .06, vAt.x) * ramp(1., .1, vAt.x) * vStar.z;
  float age = vStar.x + (vStar.y - .5) * min(.16, vStar.x);
  a *= smoothstep(uMoon.z - .5, uMoon.z + .5, length(q - uMoon.xy));
  // White-hot where the moon hits the sun, then gold, orange, pink and violet. By day it all runs back to bright.
  vec3 c = mix(vec3(1, .98, .9), vec3(1, .85, .46), ramp(.0, .07, age));
  c = mix(c, vec3(1, .58, .24), ramp(.06, .2, age));
  c = mix(c, vec3(1, .42, .34), ramp(.28, .48, age));
  c = mix(c, vec3(1, .4, .6), ramp(.44, .58, age));
  c = mix(c, vec3(.66, .5, 1), ramp(.56, .72, age));
  c = mix(c, vec3(.9, .92, 1), ramp(.7, .88, age));
  float paper = max(ramp(uCover - 10., uCover + 40., q.y), ramp(uBar + 6., uBar - 6., q.y));
  c = mix(c, c * mix(vec3(.96, .5, .42), vec3(1, .8, .5), ramp(.3, .1, age)), uDay * paper);   // deeper on light paper
  a *= mix(1., mix(.62, .85, uDay), max(ramp(uCover - 8., uCover + 40., q.y), ramp(uBar + 6., uBar - 6., q.y)));   // softer over text
  vec2 box = max(abs(q - uName.xy - uName.zw * .5) - uName.zw * .5, 0.);
  a *= 1. - .75 * exp(-dot(box, box) / 260.);
  o = vec4(c * a, a * mix(.35, 1., uDay));
}`;

  const canvas = document.createElement('canvas');
  canvas.className = 'stars';
  canvas.setAttribute('aria-hidden', 'true');
  let gl, kit, run = null, frame, size;

  // Compiled once the page is quiet, so the first click does not wait.
  function prepare() {
    if (reduced.matches || kit) return;
    gl ||= canvas.getContext('webgl2', { antialias: false, depth: false });
    if (!gl || gl.isContextLost()) return;
    kit = link(gl, VERTEX, FRAGMENT);
    if (!kit) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  function measure() {
    const w = document.documentElement.clientWidth, h = innerHeight, small = w <= 640;
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (w * h)));
    const disc = sun.getBoundingClientRect(), x = disc.left + disc.width / 2, y = disc.top + disc.height / 2;
    const name = [...cover.querySelectorAll('.byline, h1')].find(e => e.offsetWidth).getBoundingClientRect();
    const reach = 1.12 * Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    size = { w, h, x, y, reach, count: small ? 1600 : 4200 };
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    kit('uSize', w, h);
    kit('uPixels', canvas.width, canvas.height);
    kit('uSun', x, y);
    kit('uRim', disc.width / 2);
    kit('uReach', reach);
    kit('uThick', small ? .75 : .9);
    kit('uLong', small ? 16 : 24);
    kit('uBar', button.closest('.nav').getBoundingClientRect().bottom);
    kit('uPixel', 1 / scale);
    kit('uCount', size.count);
    kit('uCover', cover.getBoundingClientRect().bottom);
    kit('uName', name.left, name.top, name.width, name.height);
  }
  function draw() {
    const disc = knob.getBoundingClientRect();
    kit('uMoon', disc.left + disc.width / 2, disc.top + disc.height / 2, disc.width / 2);
    kit('uQ', run.q);
    kit('uShow', run.show);
    kit('uTail', Math.abs(run.speed) * .05);   // always on the side of the sun, so by day they truly fly backwards
    kit('uDay', 1 - getComputedStyle(cover, '::before').opacity);   // the page and the photo fade together
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, size.count);
  }

  // The stars light the aurora as they reach it, and take its light back with them.
  function wakeAurora() {
    const age = (run.q - START) / (1 - START), rest = clamp((run.q - .5) / .5);
    // On the way back it runs a little ahead of them (run.lead), while the sky is still dark enough to see it go.
    const front = size.reach * (1 - Math.exp(-2.7 * age)) ** (1 + 2 * run.lead);
    const settled = 1 - (1 - rest * rest * (3 - 2 * rest) * (1 - run.lead)) * run.show;
    window.aurora?.wake?.({ x: size.x, y: size.y, front, settled, way: run.dark ? 1 : -1 });
  }

  // The stars slow down as they spread, so played straight back they would creep at first. Instead they set off
  // at once, and the nearer they get the harder the sun pulls, until the last of them are sucked in.
  function homeward(q) {
    const age = (q - START) / (1 - START), near = clamp(1 - (1 - Math.exp(-2.7 * age)) / .885);   // 0 far out, 1 at the sun
    return -Math.min(3.5, (.42 + 2.1 * near ** 1.7) / GATHER * (1 - START) / 2.7 * Math.exp(2.7 * age));
  }

  // One loop moves the moon and the stars. run.q stays put until only a sliver of the sun is left.
  function begin(dark) {
    if (document.hidden) return finish();
    run ||= dark ? { q: START, speed: 0, show: 1, lead: 0, last: performance.now() }
      : { q: .82, speed: homeward(.82), show: 0, lead: 0, last: performance.now() };   // out where they can be seen, already moving
    run.dark = dark;
    run.stars = Boolean(kit);   // if they get ready later, they wait for the next click
    if (kit) {
      if (!canvas.isConnected) document.body.append(canvas);
      measure();
      wakeAurora();
    }
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    const dt = Math.min(Math.max(0, now - run.last), 50) / 1000, dark = run.dark, goal = dark ? 1 / SPREAD : homeward(run.q);
    run.last = now;
    const rolling = rollMoon(dark, dt);
    if (dark && run.q === START) run.speed = moon.x < SLIVER ? 0 : goal;
    else run.speed += (goal - run.speed) * (1 - Math.exp(-dt / .05));   // turning round takes a twentieth of a second
    run.show = Math.min(1, run.show + dt / .09);
    run.lead += ((dark ? 0 : 1) - run.lead) * (1 - Math.exp(-dt / .15));
    const before = run.q;
    run.q = Math.min(1, Math.max(START, run.q + run.speed * dt));
    if (!dark && before > .17 && run.q <= .17) sun.animate?.({ filter: ['brightness(1)', 'brightness(1.35)', 'brightness(1)'], scale: ['1', '1.12', '1'] }, 420);   // they are back
    const flying = dark ? run.q < 1 : run.q > START;
    const stars = run.stars && kit;
    if (!rolling && (!flying || !stars)) return finish();
    if (stars) draw(), wakeAurora();
    frame = requestAnimationFrame(tick);
  }
  function finish() {
    cancelAnimationFrame(frame);
    run = null;
    window.aurora?.wake?.(null);
    canvas.remove();
    canvas.width = canvas.height = 1;
    placeMoon();
  }

  /* ---------- The switch ---------- */
  // Text changes colour at the moment the paper passes the middle, so it is never grey on grey.
  // That comes sooner if the page is turned back halfway.
  function timeFlip(dark) {
    const wait = dark && moon.x < TOUCH ? RUNUP * (Math.sqrt(TOUCH / PUSH) - Math.sqrt(moon.x / PUSH)) : 0;
    root.style.setProperty('--wait', wait.toFixed(3) + 's');
    const night = Number(getComputedStyle(cover, '::before').opacity), left = clamp(dark ? 1 - night : night) || .001;
    const want = clamp(((dark ? .54 : .46) - (1 - left)) / left);
    let t = 0;   // the curve of --turn
    while (t < 1 && .3 * (1 - t) ** 2 * t + 3 * (1 - t) * t * t + t ** 3 < want) t += .01;
    const x = 3 * (1 - t) ** 2 * t * .25 + 3 * (1 - t) * t * t * .3 + t ** 3;
    root.style.setProperty('--flip', Math.round(1000 * wait + 950 * left * x) + 'ms');
  }
  button.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.classList.add('night-ready');
    if (!reduced.matches) timeFlip(next === 'dark');
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    sync();
    if (reduced.matches) finish();
    else begin(next === 'dark');
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; finish(); });
  canvas.addEventListener('webglcontextrestored', prepare);
  ball.addEventListener('webglcontextlost', e => { e.preventDefault(); moon.set = null; ball.remove(); });
  ball.addEventListener('webglcontextrestored', prepareMoon);
  addEventListener('resize', () => { showMoon(); if (run?.stars && kit) measure(); });
  addEventListener('scroll', () => { if (run?.stars && kit) kit('uCover', cover.getBoundingClientRect().bottom); }, { passive: true });
  addEventListener('pagehide', finish);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  system.addEventListener('change', () => { sync(); if (!run) placeMoon(); });
  reduced.addEventListener('change', () => { finish(); prepare(); });
  sync();

  // Once the page is quiet, get the stars and the night photo ready for the first click.
  const ready = () => (window.requestIdleCallback || setTimeout)(() => { prepareMoon(); prepare(); root.classList.add('night-ready'); });
  if (document.readyState === 'complete') ready();
  else addEventListener('load', ready);
})();
