// The print finish of Gouache (createPrintPass, 1 Jan 2027) split into passes for the game's composer:
// bloom is read from the HDR picture and added in the grade, the print is laid on the finished picture.
// Settings use the Studio's own numbers; lengths are pixels at 1080 lines, so the look holds when the resolution drops.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VERT = 'varying vec2 st; void main() { st = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const NOISE = `
float noiseAt(vec2 p) { vec3 q = fract(p.xyx * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float peak(vec3 c) { return max(max(c.r, c.g), c.b); }`;
const make = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });

// three half-size draws; `halo.value` is the blurred light, for printHalo() below
export class PaintBloomPass extends Pass {
  constructor() {
    super(); this.needsSwap = false; this.threshold = 0.75; this.radius = 23;
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.a = new THREE.WebGLRenderTarget(1, 1, o); this.b = new THREE.WebGLRenderTarget(1, 1, o); this.halo = { value: this.a.texture };
    this.quad = new FullScreenQuad(); this.px = new THREE.Vector2(1, 1);
    this.extract = make({ src: { value: null }, px: { value: this.px }, u_threshold: { value: 0 } }, `varying vec2 st; uniform vec2 px; uniform sampler2D src; uniform float u_threshold;
      vec3 lightAt(vec2 p) { vec3 c = min(texture2D(src, p).rgb, vec3(8.)); float v = max(max(c.r, c.g), c.b), knee = .08 + .16 * u_threshold, t = clamp(v - u_threshold + knee, 0., 2. * knee);
        return c * max(t * t / (4. * knee), v - u_threshold) / max(v, .0001); }
      void main() { vec2 d = .5 * px; gl_FragColor = vec4(.25 * (lightAt(st + d) + lightAt(st - d) + lightAt(st + vec2(d.x, -d.y)) + lightAt(st + vec2(-d.x, d.y))), 1.); }`);
    this.blur = make({ src: { value: null }, axis: { value: new THREE.Vector2() } }, `varying vec2 st; uniform vec2 axis; uniform sampler2D src;
      void main() { vec3 c = texture2D(src, st).rgb * .1995; for (int i = 1; i <= 5; i++) { float f = float(i); vec2 d = axis * f; c += (texture2D(src, st + d).rgb + texture2D(src, st - d).rgb) * .1995 * exp(-.125 * f * f); } gl_FragColor = vec4(c, 1.); }`);
  }
  setSize(w, h) { this.px.set(1 / w, 1 / h); this.a.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.b.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  render(renderer, write, read) {
    const go = (m, src, to) => { m.uniforms.src.value = src.texture; this.quad.material = m; renderer.setRenderTarget(to); this.quad.render(renderer); };
    const step = this.radius / 5 / 1080, axis = this.blur.uniforms.axis.value; this.extract.uniforms.u_threshold.value = this.threshold;
    go(this.extract, read, this.a); axis.set(step * this.px.x / this.px.y, 0); go(this.blur, this.a, this.b); axis.set(0, step); go(this.blur, this.b, this.a);
  }
  dispose() { for (const o of [this.a, this.b, this.extract, this.blur, this.quad]) o.dispose(); }
}
// GLSL: the halo laid down in slanted brush dabs
export const HALO_GLSL = NOISE + `
uniform sampler2D tHalo; uniform float uGlow, uGlowPaint, uPrintPx;
vec3 printHalo(vec2 st) {
  vec3 glow = texture2D(tHalo, st).rgb; float v = peak(glow); vec2 pixel = gl_FragCoord.xy / uPrintPx;
  float brush = noiseAt(floor(vec2(pixel.x + .32 * pixel.y, pixel.y) / vec2(13., 4.))) - .5, band = floor(sqrt(v) * 9. + .5 + brush * .55) / 9.;
  return glow * mix(1., clamp(band * band / max(v, .001), 0., 1.6), uGlowPaint) * uGlow;
}`;

// last pass, on display colours: colour plates out of register, a shifted black, red and blue pulled apart, print dots, grain
export class PrintPass extends ShaderPass {
  constructor() {
    super(make({ tDiffuse: { value: null }, px: { value: new THREE.Vector2(1, 1) }, u_unit: { value: 1 }, u_time: { value: 0 }, u_plates: { value: 0 }, u_key: { value: 0 }, u_rgb: { value: 0 }, u_screen: { value: 0 }, u_grain: { value: 0 } }, `
varying vec2 st; uniform vec2 px; uniform sampler2D tDiffuse; uniform float u_unit, u_time, u_plates, u_key, u_rgb, u_screen, u_grain;` + NOISE + `
const vec2 dir = vec2(.97815, .20791); // the Studio's angle, 12 degrees
const float u_pitch = 7., u_radial = .67;
vec3 paper(vec2 p) { return texture2D(tDiffuse, p).rgb; }
vec3 pigment(vec2 p) { vec3 c = paper(p); return peak(c) > .00001 ? c / peak(c) : vec3(1.); }
float dots(float ink, vec2 d) {
  vec2 cell = fract(mat2(d, vec2(-d.y, d.x)) * gl_FragCoord.xy / (u_pitch * u_unit)) - .5; float r = length(cell), aa = .65 / (u_pitch * u_unit);
  return (1. - smoothstep(-aa, aa, r - sqrt(max(0., ink) * .31831)) - ink) * smoothstep(.01, .21, ink) * (1. - smoothstep(.62, .98, ink));
}
void main() {
  vec3 c = paper(st); float away = mix(.15, 1., smoothstep(.12, .62, length((st - .5) * vec2(px.y / px.x, 1.)))); // the middle, where you aim, stays sharp
  vec2 u = px * u_unit * away, shift = dir * u * u_plates, across = vec2(-dir.y, dir.x) * u * u_plates;
  float k = peak(c); vec3 plates = k > .00001 ? c / k : vec3(1.);
  if (u_plates > 0.) plates = vec3(pigment(st + shift).r, pigment(st - .5 * shift + .866 * across).g, pigment(st - .5 * shift - .866 * across).b);
  if (u_key != 0.) k = mix(k, peak(paper(st - dir * u * u_key)), .78);
  if (u_screen > 0.) {
    vec3 ink = 1. - plates; float amount = away * u_screen * smoothstep(.12, .48, k) * mix(.22, 1., smoothstep(.2, .65, noiseAt(floor(gl_FragCoord.xy / (u_pitch * u_unit * vec2(6., 4.))))));
    plates -= amount * vec3(dots(ink.r, vec2(.966, .259)), dots(ink.g, vec2(.259, .966)), dots(ink.b, vec2(1., 0.))); k -= amount * dots(1. - k, vec2(.707, .707));
  }
  vec3 print = plates * k;
  if (u_rgb > 0.) { vec2 radial = 2. * (st - .5), d = px * u_unit * u_rgb * mix(dir, radial * dot(radial, radial), u_radial); print.rb += vec2(paper(st + d).r, paper(st - d).b) - c.rb; }
  print += (noiseAt(floor(gl_FragCoord.xy) + 37. * u_time) - .5) * u_grain;
  gl_FragColor = vec4(clamp(print, 0., 1.), 1.);
}`));
  }
  setSize(w, h) { this.uniforms.px.value.set(1 / w, 1 / h); this.uniforms.u_unit.value = h / 1080; }
  set(s) { let on = false; for (const k of ['plates', 'key', 'rgb', 'screen', 'grain']) { this.uniforms['u_' + k].value = s[k]; on ||= s[k] !== 0; } this.enabled = on; }
}
