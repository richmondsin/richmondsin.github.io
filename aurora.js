// The northern lights over the cover in dark mode. They dance on their own, behind the mountains.
// The opening borrows the same picture for its night sky (window.aurora).
(() => {
  const root = document.documentElement;
  const cover = document.querySelector('.cover');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const canvas = document.createElement('canvas');
  canvas.className = 'aurora';
  canvas.setAttribute('aria-hidden', 'true');

  const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform vec4 uName;   // the name: middle and half size, from 0 to 1
uniform vec3 uSun;    // while the stars fly: the switch, and 40 pixels. All in heights of the cover
uniform vec2 uWave;   // how far the stars have come, and how much has settled (1: nothing special)
float wave = 0.;      // where they are just passing, the curtains flare up
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// One hanging curtain, seen from below. Fine rays rise from a ragged, waving hem and fade out. It is never one long
// band: stretches of it light up, drift along, flare and go dark again, each in its own time.
vec3 curtain(vec2 p, float k, float hem, float slant, float way) {
  float t = uTime, x = 1.9 + (p.x - 1.9) / (1. + (p.y - .4) * .42) + k * 3.7;   // rays lean away from each other
  x += .3 * (noise(vec2(x * 1.3 - t * .13 * way, k + t * .06)) - .5) + .12 * sin(x * 4.1 - t * .47 * way) * noise(vec2(x * .8, t * .1 + k));   // folds
  float foot = hem + slant * (p.x - 1.75)
    + .3 * (noise(vec2(x * .85 - t * .1 * way, k * 3. + t * .055)) - .5)
    + .13 * (noise(vec2(x * 2.4 + t * .24 * way, k * 5. + t * .09)) - .5)
    + .045 * (noise(vec2(x * 13. - t * .6 * way, k + t * .3)) - .5);
  float d = p.y - foot;
  float tall = .07 + .42 * pow(noise(vec2(x * 1.9 - t * .26 * way, k + t * .13)), 1.4);
  float rays = .26 + 1.15 * pow(noise(vec2(x * 11. + t * .5 * way, t * .4 + k)), 1.5) + .5 * noise(vec2(x * 33. - t * 1.05 * way, t * .7));
  float patch_ = max(smoothstep(.4, .68, noise(vec2(x * 1.05 - t * .12 * way, k * 5.3 + t * .07))), wave * .8);
  float flare = .3 + 1.25 * smoothstep(.3, .8, noise(vec2(t * .11 + k * 13., k)));
  float dance = .55 + .8 * noise(vec2(x * 2.6 - t * .9 * way, k * 9. + t * .2));                  // waves of light run through it
  float light = smoothstep(-.035, .045, d) * exp(-max(d, 0.) / tall) * rays + .26 * exp(-d * d * 900.) * rays;
  light *= patch_ * flare * dance;
  // Green at the hem, then teal and blue. The high rays turn violet, and the hem blushes when it flares.
  float up = clamp(d / .5, 0., 1.);
  vec3 c = mix(vec3(.22, 1., .5), vec3(.03, .76, .6), smoothstep(.04, .36, up));
  c = mix(c, vec3(.1, .36, .84), smoothstep(.3, .85, up));
  c = mix(c, vec3(.6, .2, .8), .85 * smoothstep(.22, .75, up) * smoothstep(.35, .7, noise(vec2(x * 1.4 + t * .08, k * 2. + t * .05))));
  c = mix(c, vec3(1., .32, .5), .7 * smoothstep(.02, -.03, d) * smoothstep(.8, 1.4, flare * dance));
  return c * light;
}
void main() {
  vec2 q = gl_FragCoord.xy / uSize, p = vec2(q.x * 3.5, q.y);
  // The stars of the switch light the sky as they reach it, along the arms of their own swirl (see place() in daynight.js)
  vec2 s = q * vec2(uSize.x / uSize.y, 1.) - uSun.xy;
  float r = length(s), arm = atan(s.y, s.x) - .85 * log((r + uSun.z) / uSun.z);
  float front = uWave.x * (.64 + .52 * noise(vec2(cos(arm), sin(arm)) * 2.4 + 9.));
  float lit = mix(smoothstep(0., .1 + .22 * uWave.x, front - r), 1., uWave.y);
  wave = lit * exp(-max(front - r, 0.) / (.12 + .3 * uWave.x)) * (1. - uWave.y);
  vec3 sum = curtain(p, 1., .56, -.035, 1.) * 1.15 + curtain(p, 2., .64, .05, -.8) * .85
    + curtain(p * vec2(1.35, 1.), 3., .48, .02, .65) * .7 + curtain(p * vec2(.8, 1.), 4., .7, -.06, -.55) * .6;
  // Faint veils and a glow on the horizon, green with a breath of violet
  float veil = smoothstep(.4, .9, .6 * noise(p * vec2(1.1, 1.6) + vec2(uTime * .06, uTime * .02)) + .5 * noise(p * vec2(2.7, 1.9) - vec2(uTime * .08, 0.)));
  sum += mix(vec3(.03, .26, .2), vec3(.24, .08, .32), smoothstep(.4, .75, noise(p * .8 - vec2(uTime * .04, 5.)))) * veil * .5;
  sum += vec3(.03, .28, .2) * exp(-pow((q.y - .42) * 5., 2.)) * (.2 + .5 * noise(vec2(q.x * 4. + uTime * .06, uTime * .1)));
  // First in the colours of the passing stars, orange, pink, then violet, and then green
  vec3 ember = mix(mix(vec3(1., .56, .26), vec3(1., .36, .5), smoothstep(.2, 1., uWave.x)), vec3(.66, .4, 1.), smoothstep(.9, 2.6, uWave.x));
  sum = mix(sum, ember * dot(sum, vec3(.5, .6, .4)), .92 * smoothstep(.12, .62, wave)) * lit * (1. + .5 * wave);
  vec2 n = (q - uName.xy) / max(uName.zw, .001);
  sum *= 1. - .78 * exp(-pow(dot(n, n), 2.) * .4);   // quieter behind the name
  sum = 1. - exp(-sum * 1.05);
  sum += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 160. * step(.01, sum.g);
  o = vec4(max(sum, 0.), clamp(max(sum.r, max(sum.g, sum.b)), 0., 1.));
}`;
  const VERTEX = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID << 1 & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;

  let gl, places, frame = 0, seen = true, until = 0, last = 0, time = 400 + Math.random() * 400;
  let wave = null, pace = 1;   // see wake()
  const isDark = () => getComputedStyle(root).colorScheme === 'dark';

  function prepare() {
    if (places) return true;
    gl ||= canvas.getContext('webgl2', { antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl || gl.isContextLost()) return false;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    places = { size: gl.getUniformLocation(program, 'uSize'), time: gl.getUniformLocation(program, 'uTime'), name: gl.getUniformLocation(program, 'uName'),
      sun: gl.getUniformLocation(program, 'uSun'), wave: gl.getUniformLocation(program, 'uWave') };
    return true;
  }
  // It is soft light, so a small picture is enough.
  function draw() {
    const w = Math.min(900, Math.ceil(cover.clientWidth * .7)), h = Math.ceil(w * cover.clientHeight / cover.clientWidth);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      const box = cover.getBoundingClientRect(), name = cover.querySelector('h1').getBoundingClientRect();
      gl.uniform4f(places.name, (name.left + name.width/2 - box.left) / box.width, 1 - (name.top + name.height/2 - box.top) / box.height, .6*name.width / box.width, name.height / box.height);
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(places.size, w, h);
    gl.uniform1f(places.time, time);
    if (wave) {
      const box = cover.getBoundingClientRect();
      gl.uniform3f(places.sun, (wave.x - box.left) / box.height, (box.bottom - wave.y) / box.height, 40 / box.height);
      gl.uniform2f(places.wave, wave.front / box.height, wave.settled);
    } else {
      gl.uniform3f(places.sun, 0, 0, 1);
      gl.uniform2f(places.wave, 0, 1);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 30 && !wave) return;   // about 30 pictures a second, more while the stars fly
    const dt = Math.min(now - last, 100) / 1000;
    // The burst stirs the lights up, and they calm down with the stars. On the way back they run backwards too.
    pace += ((wave ? wave.way * (1 + 4 * (1 - wave.settled)) : 1) - pace) * (1 - Math.exp(-dt / .12));
    time += pace * dt;
    last = now;
    draw();
    if (!isDark() && now > until) stop();
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  // Only while it can be seen. By day it goes on until it has faded out.
  function update() {
    const dark = isDark();
    if (!dark) until = performance.now() + 1500;
    if (!dark && !frame) return;
    if (!seen || document.hidden || !prepare()) return stop();
    if (reduced.matches) { stop(); draw(); }
    else if (!frame) frame = requestAnimationFrame(tick);
  }
  cover.prepend(canvas);   // at once, so that its first appearance fades in too
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; update(); }).observe(cover);
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', update);
  addEventListener('resize', () => { if (places && !frame && isDark()) draw(); });
  system.addEventListener('change', update);
  reduced.addEventListener('change', update);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); places = null; stop(); canvas.hidden = true; });
  canvas.addEventListener('webglcontextrestored', () => { canvas.hidden = false; canvas.width = 1; update(); });
  // daynight.js calls this while its stars fly: where they come from, how far they have come (in CSS pixels),
  // how much has settled (0 to 1) and which way they go (1 out, -1 back). Without it the whole sky is lit.
  function wake(next) {
    const ended = wave && !next;
    wave = next;
    if (ended && !frame && places && isDark()) draw();   // the still picture
  }
  window.aurora = { canvas, wake, get waking() { return Boolean(wave); }, get ready() { return Boolean(places) && canvas.width > 1; } };
  update();
})();
