// Depth of field of Gouache (createPrintPass, 2 Jan 2027) as a pass for the game's composer: cutscenes and photo mode only, never in play.
// Same lens formula and controls as the Studio. What changes: it runs at half size, and blur in front of the subject spreads over its edges.
// It sits right after the fog pass: the depth of the scene then hangs on the buffer we do NOT draw into.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const DOF_DEF = { aperture: 2.8, focus: 5, size: 1, bokeh: 0.45, shape: 1, glow: 0.5, chroma: 1.8, marks: 0.65, tint: 0.25, layers: 0.8 }; // focus: metres, 0 = whatever is in the centre of the picture
const LENS = `
uniform sampler2D tDepth; uniform float uNear, uFar, uF, uN, uSize, uMax, uK, uLayers; varying vec2 st; varying float vFocus;
float metres(vec2 p) { return uNear * uFar / max(1e-5, uFar - texture2D(tDepth, p).x * (uFar - uNear)); }
float zone(float m) { return (m - vFocus) / max(0.02, vFocus * 0.4); } // below 0 in front of the focus; past 0.6 near or far, past 1.7 very near or very far
float coc(float m) { float z = abs(zone(m)), s = max(vFocus * 1000.0, uF + 1.0), d = max(m * 1000.0, 1.0); return clamp(uF * uF * (d - s) / (uN * d * (s - uF)) * uSize * uK * mix(1.0, 0.6 + 0.35 * smoothstep(0.08, 0.58, z) + 0.65 * smoothstep(0.85, 1.7, z), uLayers), -uMax, uMax); } // radius in full-size pixels; below 0: in front of the focus`;
const VERT = `uniform sampler2D tDepth; uniform float uNear, uFar, uFocus; varying vec2 st; varying float vFocus;
void main() { st = uv; gl_Position = vec4(position.xy, 0.0, 1.0);
  vFocus = uFocus > 0.0 ? uFocus : uNear * uFar / max(1e-5, uFar - textureLod(tDepth, vec2(0.5), 0.0).x * (uFar - uNear)); }`;

export class DofPass extends Pass {
  constructor(camera) {
    super(); this.needsSwap = false; this.enabled = false; this.camera = camera; this.set = { ...DOF_DEF }; this.mix = 1;
    this.half = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); this.px = new THREE.Vector2(1, 1); this.quad = new FullScreenQuad();
    const v = (value) => ({ value }), u = this.u = { tDepth: v(null), src: v(null), px: v(this.px), uNear: v(0.1), uFar: v(100), uF: v(50), uN: v(2.8), uFocus: v(5), uSize: v(1), uMax: v(16), uK: v(1), uBokeh: v(0), uShape: v(0), uGlow: v(0), uLayers: v(0), uChroma: v(0), uMarks: v(0), uTint: v(0) };
    const make = (fragmentShader, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: LENS + fragmentShader, depthTest: false, depthWrite: false, ...o });
    this.gather = make(`
uniform sampler2D src; uniform vec2 px; uniform float uBokeh, uShape, uGlow, uChroma;
float turn; // each pixel turns its samples a little differently, so wide blur has no scales
vec2 disc(float i, float n) { float a = i * 2.39996 + turn; vec2 d = vec2(cos(a), sin(a)); return mix(d, d / max(abs(d.x), abs(d.y)), uShape) * sqrt((i + 0.5) / n); }
void main() {
  turn = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); float me = coc(metres(st)), reach = abs(me);
  for (int i = 0; i < 8; i++) { vec2 o = disc(float(i), 8.0) * uMax; float c = -coc(metres(st + o * px)); if (c > length(o) * 0.8) reach = max(reach, c); } // something blurred in front reaches this pixel
  vec3 mid = min(texture2D(src, st).rgb, vec3(8.0)); vec4 sum = vec4(mid, 1.0); float front = 0.0;
  vec2 split = px * uChroma * smoothstep(0.35, 4.0, reach) * (0.65 + 0.7 * smoothstep(0.85, 1.7, abs(zone(metres(st))))) * vec2(1.0, 0.35);
  if (reach > 0.7) for (int i = 0; i < 24; i++) {
    vec2 o = disc(float(i), 24.0) * reach, p = clamp(st + o * px, vec2(0.0), vec2(1.0)); float r = length(o), c = coc(metres(p));
    float w = smoothstep(r - 1.5, r + 1.5, c < 0.0 ? -c : min(c, max(me, 0.0) + 1.0)); // light lands here only if its own blur is wide enough; what is behind never spreads over what is sharp
    vec3 k = min(texture2D(src, p).rgb, vec3(3.0)); if (uChroma > 0.0 && i < 12) { k.r = min(texture2D(src, p + split).r, 3.0); k.b = min(texture2D(src, p - split).b, 3.0); } float hot = smoothstep(0.5, 1.4, max(k.r, max(k.g, k.b)));
    float bristle = 0.55 + 0.9 * step(0.45, fract(sin(float(i) * 12.4 + floor((gl_FragCoord.x + gl_FragCoord.y * 0.3) / 4.0) * 5.0) * 43758.5)); // dry paint inside the lights
    sum += vec4(k, 1.0) * w * (1.0 + hot * uGlow * mix(1.0, bristle, uBokeh)); if (c < -1.0) front += w;
  }
  gl_FragColor = vec4(sum.rgb / sum.a, clamp(front / 9.0, 0.0, 1.0));
}`, { blending: THREE.NoBlending });
    this.lay = make(`
uniform sampler2D src; uniform float uMix, uChroma, uMarks, uTint;
float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float stamp(vec2 at, float grid) { // groups of square stamps and short strokes, as in the Studio
  vec2 q = at / grid, group = floor(q / vec2(5.0, 4.0)), t = fract(q) - 0.5, s = fract(vec2(q.x * 0.47 + q.y * 0.21, q.y * 0.32)) - 0.5;
  return step(0.38, rnd(group + 11.0)) * max((1.0 - smoothstep(0.17, 0.24, max(abs(t.x), abs(t.y)))) * 0.78, (1.0 - smoothstep(0.25, 0.32, abs(s.x))) * (1.0 - smoothstep(0.06, 0.14, abs(s.y))) * step(0.52, rnd(group + 51.0)));
}
void main() {
  vec4 b = texture2D(src, st); float z = zone(metres(st)), r = max(abs(coc(metres(st))), b.a * uMax * 0.5), off = smoothstep(0.8, 4.0, r);
  b.rgb *= mix(vec3(1.0), mix(vec3(1.06, 0.91, 1.08), vec3(0.82, 1.02, 1.12), smoothstep(0.85, 1.7, z)), uTint * off * smoothstep(0.08, 0.58, abs(z)));
  if (uMarks > 0.0 && off > 0.0) { // each stamp is printed three times, red and blue a little to the sides: the blur breaks into split squares
    float grid = max(4.0, floor(r * 0.45) * 2.0), d = uChroma * off * 1.2, hot = smoothstep(0.12, 0.75, max(b.r, max(b.g, b.b))); vec2 f = gl_FragCoord.xy, o = vec2(d, d * 0.35);
    b.rgb += max(b.rgb, vec3(0.04)) * vec3(stamp(f + o, grid), stamp(f, grid), stamp(f - o, grid)) * hot * off * uMarks * 0.7;
  }
  gl_FragColor = vec4(b.rgb, max(smoothstep(0.6, 2.2, abs(coc(metres(st)))), b.a) * uMix);
}`, { transparent: true, uniforms: { ...u, src: v(this.half.texture), uMix: v(1) } });
  }
  setSize(w, h) { this.px.set(1 / w, 1 / h); this.half.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  render(r, write, read) {
    const u = this.u, c = this.camera, s = this.set, h = read.height, ac = r.autoClear;
    u.tDepth.value = write.depthTexture; u.src.value = read.texture; u.uNear.value = c.near; u.uFar.value = c.far; u.uF.value = c.getFocalLength(); u.uN.value = s.aperture; u.uFocus.value = s.focus; u.uSize.value = s.size;
    u.uMax.value = h * 0.03; u.uK.value = read.width / c.getFilmWidth() * 0.5; u.uBokeh.value = s.bokeh; u.uShape.value = s.shape; u.uGlow.value = s.glow; u.uLayers.value = s.layers; u.uChroma.value = s.chroma; u.uMarks.value = s.marks; u.uTint.value = s.tint; this.lay.uniforms.uMix.value = this.mix;
    this.quad.material = this.gather; r.setRenderTarget(this.half); this.quad.render(r);
    this.quad.material = this.lay; r.autoClear = false; r.setRenderTarget(read); this.quad.render(r); r.autoClear = ac;
  }
  dispose() { for (const o of [this.half, this.gather, this.lay, this.quad]) o.dispose(); }
}
