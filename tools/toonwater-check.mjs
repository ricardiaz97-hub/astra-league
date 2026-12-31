// node tools/toonwater-check.mjs: the map that puts foam along walls measures right, and forgets a gate that opened
import { shoreMap } from '../toonwater.js';
const T = { RedFormat: 1, LinearFilter: 2, DataTexture: class { constructor(d, w, h) { this.image = { data: d, width: w, height: h }; } } };
const box = (a, y0, y1) => ({ min: { x: a[0], y: y0, z: a[1] }, max: { x: a[2], y: y1, z: a[3] } });
const at = (t, x, z) => t.image.data[Math.floor(z / .25) * t.image.width + Math.floor(x / .25)] / 255 * 2.5 - .5;
const t = shoreMap(T, [box([4, 4, 5, 5], 0, 2), box([0, 0, 1, 1], 0, .2)], [0, 0, 10, 10], .35), r = [at(t, 6, 4.5), at(t, 4.5, 4.5), at(t, .5, .5)];
console.log('shore', r.map((v) => v.toFixed(2))); if (Math.abs(r[0] - 1.12) > .05 || r[1] > 0 || r[2] < 1.9) throw Error('shore map wrong');
shoreMap(T, [], [0, 0, 10, 10], .35, t); if (at(t, 4.5, 4.5) < 1.9) throw Error('foam stays after a box is gone'); console.log('shore ok');
