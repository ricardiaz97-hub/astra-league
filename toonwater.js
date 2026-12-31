/* Toon water: "Stylized Toon Water" for Godot by Renka (https://renka-exe.itch.io/), ported to three.js.
MIT License

Copyright (c) 2026 Renka

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// What changed: the lamps of the level light it, the shore foam reads a baked distance map (shoreMap) in place of the depth buffer, and whoever wades gets foam and rings.
// The settings GRAFICOS can change while playing (w_*); on: 1 toon, 0 the realistic water.
export const WATER_DEF = { on: 1, tint: .12, bright: 1, foam: .55, cell: 1.5, line: .008, bend: 1, shore: .12, rings: 2, speed: 1, wave: .024, bands: 3, mirror: .35, spec: .5 };
export const W = Object.fromEntries(Object.entries(WATER_DEF).map(([k, v]) => ['w_' + k, { value: v }]));
export const setWater = (k, v) => { W['w_' + k].value = v; };
export const BODIES = 10; // who wades: xyz and radius; radius 0 = nobody
export const WAVES = `uniform float uTime, w_on, w_wave, w_speed;
float wave(vec2 p) { float t = uTime * w_speed; return w_on * w_wave * (sin(p.x * 0.85 + t) * cos(p.y * 0.65 + t * 0.8) + sin(p.x * 1.6 - t * 0.65 + p.y * 1.3) * 0.3); }`;
export const TOON = `uniform float w_on, w_tint, w_bright, w_cell, w_line, w_bend, w_shore, w_rings, w_speed, w_bands, w_mirror, w_spec;
uniform sampler2D uShore; uniform vec4 uRect; uniform vec4 uBody[${BODIES}];
vec2 hash22(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.xx + p3.yz) * p3.zy);
}



float gnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	vec2 ga = hash22(i) * 2.0 - 1.0;
	vec2 gb = hash22(i + vec2(1.0, 0.0)) * 2.0 - 1.0;
	vec2 gc = hash22(i + vec2(0.0, 1.0)) * 2.0 - 1.0;
	vec2 gd = hash22(i + vec2(1.0, 1.0)) * 2.0 - 1.0;
	float va = dot(ga, f);
	float vb = dot(gb, f - vec2(1.0, 0.0));
	float vc = dot(gc, f - vec2(0.0, 1.0));
	float vd = dot(gd, f - vec2(1.0, 1.0));
	return 1.6 * mix(mix(va, vb, u.x), mix(vc, vd, u.x), u.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float amp = 0.5;
	for (int i = 0; i < 3; i++) {
		v += amp * gnoise(p);
		p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.02 + vec2(1.7, 9.2);
		amp *= 0.5;
	}
	return v / 0.875;
}

vec2 cell_point(vec2 cell, float t) {
	vec2 h = hash22(cell);
	return 0.5 + 0.40 * sin(t + 6.2831853 * h);
}



float rounded_cell_border(vec2 x, float t, float k) {
	vec2 n = floor(x);
	vec2 f = fract(x);

	vec2 mg = vec2(0.0);
	vec2 mr = vec2(0.0);
	float md = 8.0;
	for (int j = -1; j <= 1; j++) {
		for (int i = -1; i <= 1; i++) {
			vec2 g = vec2(float(i), float(j));
			vec2 r = g + cell_point(n + g, t) - f;
			float d = dot(r, r);
			if (d < md) {
				md = d;
				mr = r;
				mg = g;
			}
		}
	}

	float acc = 0.0;
	for (int j = -2; j <= 2; j++) {
		for (int i = -2; i <= 2; i++) {
			vec2 g = mg + vec2(float(i), float(j));
			vec2 r = g + cell_point(n + g, t) - f;
			vec2 diff = r - mr;
			float l2 = dot(diff, diff);
			if (l2 > 0.00001) {
				float e = dot(0.5 * (mr + r), diff * inversesqrt(l2));
				acc += exp(-max(e, 0.0) / k);
			}
		}
	}
	return -k * log(max(acc, 1e-6));
}


float below(float v, float edge, float w) { return 1.0 - smoothstep(edge - w, edge + w, v); }
// colour before the light in rgb, foam in a. flow: metres per second; edge: metres to the end of the sheet
vec4 toonWater(vec3 pos, vec3 V, vec2 flow, float edge, vec3 deepC, vec3 shalC, float pix) {
  vec2 q = pos.xz, uv = (q - uRect.xy) / uRect.zw; float t = uTime * w_speed, px = clamp(pix, 0.0005, 0.3);
  float dist = uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 ? textureLod(uShore, uv, 0.0).r * 2.5 - 0.5 : 2.0; dist = min(dist, edge);
  float body = 9.0; for (int i = 0; i < ${BODIES}; i++) if (uBody[i].w > 0.0 && uBody[i].y < pos.y + 0.05 && uBody[i].y > pos.y - 1.8) body = min(body, length(q - uBody[i].xz) - uBody[i].w);
  // the outline of the foam is broken by noise, so it never shows the straight line of a wall
  vec2 su = q * 2.2; float sn = gnoise(su + vec2(t * 0.2, -t * 0.15)) * 0.6 + gnoise(su * 2.7) * 0.4, wob = min(0.12, w_shore * 0.5), soft_d = max(0.0, min(dist, body + 0.05) + sn * wob);
  float dn = 1.0 - exp(-clamp(soft_d / 1.7, 0.0, 1.0) * 3.0);
  if (w_bands >= 1.0) { float b = floor(w_bands + 0.5), x = dn * b, fw = clamp(px * b * 2.0, 0.02, 0.5); dn = clamp((floor(x) + smoothstep(1.0 - fw, 1.0, fract(x))) / b, 0.0, 1.0); }
  vec3 c = mix(mix(shalC * 2.3 + vec3(0.0, 0.015, 0.02), vec3(0.03, 0.40, 0.86), w_tint), mix(deepC * 2.6 + vec3(0.0, 0.015, 0.02), vec3(0.01, 0.26, 0.72), w_tint), dn);
  float web = 0.0, upx = px / w_cell; // upx: a pixel in cells. Lines far thinner than a pixel are not worth the math
  if (upx < 0.3 && w_line > 0.0) {
    vec2 p = (q - flow * t * 0.6) / (w_cell * vec2(1.0, 1.35)) + t * vec2(0.05, 0.03); float wt = t * 0.06; vec2 wp = p * 0.5;
    vec2 warp = vec2(fbm(wp + vec2(wt, -wt * 0.7)), fbm(wp + vec2(5.2, 1.3) - vec2(wt * 0.8, wt))) * 0.30 * w_bend, bp = (p + warp) * 1.8;
    vec2 u = p + warp + vec2(gnoise(bp + vec2(3.7, -wt)), gnoise(bp + vec2(-8.1, 2.9 + wt))) * 0.07 * w_bend, wig = u * 7.0;
    float border = rounded_cell_border(u, t * 0.5, 0.08) + (gnoise(wig + vec2(t * 0.15, 0.0)) * 0.65 + gnoise(wig * 2.3 - vec2(0.0, t * 0.2)) * 0.35) * 0.012;
    float lw = w_line * mix(1.0, mix(0.35, 1.6, gnoise(p * 0.8 + vec2(3.1, 7.4)) * 0.5 + 0.5), 0.55), w = clamp(upx * 0.8, 0.0005, 0.08);
    web = below(border, lw, w) * clamp(lw / (w * 1.5), 0.0, 1.0) * smoothstep(0.04, 0.25, soft_d);
    c += c * 0.6 * (1.0 - smoothstep(lw, lw + 0.08, border)); c *= 1.0 - (1.0 - below(border, lw + 0.06, w)) * below(border, lw + 0.12, w) * 0.10;
  }
  float foam = w_shore > 0.0 ? below(soft_d, w_shore, px) : 0.0, ring_d = body + sn * wob * 0.6 - w_shore;
  if (w_rings > 0.0 && ring_d > 0.0 && ring_d < 1.1) foam = max(foam, smoothstep(0.80, 0.86, sin(ring_d * w_rings * 6.0 - uTime * 3.6) * 0.5 + 0.5) * (1.0 - smoothstep(0.25, 1.1, ring_d)));
  c = mix(c, vec3(0.40, 0.72, 0.95) * mix(0.35, 1.0, w_tint), pow(1.0 - clamp(V.y, 0.0, 1.0), 4.2) * 0.35);
  return vec4(c, max(web * 0.93, foam));
}`;
// metres from every point of a sheet of water at height y to the nearest solid that breaks its surface, 0.25 m a texel, up to 2 m
export function shoreMap(THREE, boxes, [x0, z0, x1, z1], y, old) {
  const S = 0.25, w = Math.max(2, Math.ceil((x1 - x0) / S)), h = Math.max(2, Math.ceil((z1 - z0) / S)), sx = (x1 - x0) / w, sz = (z1 - z0) / h, d = new Float32Array(w * h).fill(2);
  for (const b of boxes) {
    if (b.ghost || b.min.y > y - 0.02 || b.max.y < y + 0.02) continue;
    const i0 = Math.max(0, Math.floor((b.min.x - 2 - x0) / sx)), i1 = Math.min(w - 1, Math.ceil((b.max.x + 2 - x0) / sx)), j0 = Math.max(0, Math.floor((b.min.z - 2 - z0) / sz)), j1 = Math.min(h - 1, Math.ceil((b.max.z + 2 - z0) / sz));
    for (let j = j0; j <= j1; j++) { const pz = z0 + (j + 0.5) * sz, dz = Math.max(b.min.z - pz, pz - b.max.z); for (let i = i0; i <= i1; i++) { const px = x0 + (i + 0.5) * sx, dx = Math.max(b.min.x - px, px - b.max.x), v = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); if (v < d[j * w + i]) d[j * w + i] = v; } }
  }
  const a = old ? old.image.data : new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = Math.round(Math.min(1, Math.max(0, (d[i] + 0.5) / 2.5)) * 255);
  const t = old || new THREE.DataTexture(a, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
