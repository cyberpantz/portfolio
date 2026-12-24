// The easter egg in Aulix: stand in front of one data screen and its rain stops, says hello and rolls the credits.
import * as THREE from 'three';
import { U } from './lines.js';

export const HELLO = { x: -9, z: -15.9 };
const GREET = [['Hello.', 1.3], ['You stopped\nto look.', 1.5], ['Most people\nrun past.', 2]]; // text, seconds to hold it
// '#' is a heading, '' is a gap. Edit freely, about 18 characters fit on a line.
const CREDITS = `#ONDRAL

A neon world
that lost
its signal.

Seven rooms.
Five tones.
Forty-two notes.
Six animals.
One of them is
a very large camel.

#MUSIC
Descalla
Balafon Call
and Response
Eh-ya, Oh-ma-ya
made with Suno

#STARRING
The Camel
The Barkeep
The Chicken
at the Bar

#CATERING
Taco Unit

#REFRESHMENTS
Low End

#HERBS
Fuel

#BUILT WITH
JavaScript
Three.js
and a lot of lines

No camels
went hungry.
Eventually.

#THANK YOU
#FOR LISTENING`.split('\n');
const W = 480, HT = 704, LINE = 50, SPEED = 62; // canvas pixels, and credit scroll in pixels a second

export function buildHello(scene, dyn, geos, base) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = HT; const tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const uniforms = { ...U, uTime: { value: 0 }, uMix: { value: 0 }, uText: { value: tex } };
  const out = 'gl_FragColor=vec4(vC.rgb*I,1.);', frag = base.fragmentShader; if (!frag.includes(out)) throw new Error('hello.js: the screen shader changed');
  const mat = new THREE.ShaderMaterial({ uniforms, side: base.side, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: base.vertexShader,
    fragmentShader: 'uniform float uMix; uniform sampler2D uText;\n' + frag.replace(out, 'float T=texture2D(uText,v/vD).r*in_*(.88+.12*sin(v.y*90.)); vec3 lit=mix(vC.rgb,vec3(1.),.35)*T*1.15+vC.rgb*.07*in_; gl_FragColor=vec4(mix(vC.rgb*I,lit*max(max(vC.r,vC.g),vC.b),uMix),1.);') });
  for (const g of geos) scene.add(new THREE.Mesh(g, mat));
  dyn.hello = { uniforms, tex, g: cv.getContext('2d'), dwell: 0, t: -1, speed: 1, over: false };
}

function text(g, s, y, size, bold) { g.font = `${bold ? 700 : 500} ${size}px ui-monospace, Menlo, Consolas, monospace`; g.fillText(s, W / 2, y); }
function draw(h) { // returns false once the credits have rolled off the top
  const g = h.g; g.fillStyle = '#000'; g.fillRect(0, 0, W, HT); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let t = h.t - 1.1;
  if (t >= 0) for (const [s, hold] of GREET) {
    const type = s.length * .07; if (t < type + hold) { const shown = s.slice(0, Math.floor(t / .07) + 1).split('\n'), y0 = HT / 2 - (shown.length - 1) * 32; shown.forEach((q, i) => text(g, q + (i === shown.length - 1 && t % .8 < .5 ? '_' : ' '), y0 + i * 64, 50, true)); h.tex.needsUpdate = true; return true; }
    t -= type + hold;
  }
  let y = HT + LINE - Math.max(0, t) * SPEED, last = y; if (t > 0) for (const s of CREDITS) { if (y > -LINE && y < HT + LINE) s[0] === '#' ? text(g, s.slice(1), y, 44, true) : text(g, s, y, 34, false); last = y; y += LINE; }
  h.tex.needsUpdate = true; return t <= 0 || last > -LINE;
}

export function helloFrame(dyn, dt, P, playing) {
  const h = dyn.hello, dx = HELLO.x - P.x, dz = HELLO.z - P.z, d = Math.hypot(dx, dz), on = h.t >= 0 || h.over; // a little slack once it has started
  const facing = (-Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / (d || 1), here = playing && Math.abs(dx) < (on ? 3.6 : 2.4) && -dz < (on ? 11 : 9.5) && facing > (on ? .75 : .9);
  if (!here) { h.dwell = 0; h.t = -1; h.over = false; } else if (!on && (h.dwell += dt) > .7) h.t = 0;
  const live = h.t >= 0; if (live) { h.t += dt; if (!draw(h)) { h.t = -1; h.over = true; } }
  h.speed += ((live ? 0 : 1) - h.speed) * (1 - Math.exp(-dt * 5)); h.uniforms.uTime.value += dt * h.speed; // the rain slows to a stop, then clears
  const m = h.uniforms.uMix; m.value += ((live && h.t > .8 ? 1 : 0) - m.value) * (1 - Math.exp(-dt * 7));
}
