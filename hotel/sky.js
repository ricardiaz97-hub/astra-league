// The last light over Olocuilta: a violet dome, painted dusk clouds, the volcanoes, and the burning town drawn on a great bowl below the hill.
export function buildSky(c) {
  const { THREE, scene, PAINT, texLoader, camera, STORY } = c, tex = (f, n = 1) => { const t = texLoader.load(f); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.anisotropy = 4; return t; };
  const keep = (m, o) => { m.renderOrder = o; m.frustumCulled = false; scene.add(m); return m; }, NO = 'varying vec3 vD; varying vec2 vU; void main() { vD = normalize(position); vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const star = tex('textures/mercado/Sky_HDRI.webp'); star.wrapS = THREE.RepeatWrapping;
  const dome = keep(new THREE.Mesh(new THREE.SphereGeometry(460, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { map: { value: star } }, vertexShader: NO,
    // the glow sits in the south-east, over the town: the way up to the hotel looks at the dark side, the way back at the fire
    fragmentShader: `uniform sampler2D map; varying vec3 vD; void main() { float e = vD.y, h = max(e, 0.0), g = smoothstep(-0.55, 1.0, dot(normalize(vD.xz + 1e-5), normalize(vec2(0.8, 0.6))));
  vec3 c = mix(vec3(0.085, 0.030, 0.085), vec3(0.018, 0.016, 0.058), smoothstep(0.0, 0.62, h)); c += textureLod(map, vec2(atan(vD.x, vD.z) / 6.2831853, min(asin(h) / 1.5708, 0.995)), 0.0).rgb * 0.28 * smoothstep(0.12, 0.6, h);
  c += vec3(0.95, 0.24, 0.035) * pow(1.0 - min(h, 1.0), 8.0) * (0.22 + 0.78 * g * g); c += vec3(0.20, 0.034, 0.050) * pow(1.0 - min(h, 1.0), 4.0) * (0.55 + 0.45 * g); c = mix(c, vec3(0.05, 0.022, 0.05), smoothstep(0.0, -0.25, e)); gl_FragColor = vec4(c, 1.0); }` })), -12);
  dome.onBeforeRender = () => dome.position.set(camera.position.x, 0, camera.position.z);
  const ring = (f, r, n, y0, order, k, spin = 0, flip = -1) => { const t = tex(f); t.repeat.x = flip * n; const h = 2 * Math.PI * r / n * (f.includes('4x1') ? 0.25 : 1 / 3), m = keep(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), spin ? cloud(t, k) : new THREE.MeshBasicMaterial({ map: t, color: k, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false })), order); m.onBeforeRender = () => { m.position.set(camera.position.x, y0 + h / 2, camera.position.z); m.rotation.y = performance.now() * spin; }; return m; };
  // the cloud painting has cut ends and a cut top: two copies half a length apart, each fading out at its own cut
  const cloud = (t, k) => { t.wrapS = THREE.RepeatWrapping; return new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { map: { value: t }, uK: { value: new THREE.Color(k) } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D map; uniform vec3 uK; varying vec2 vU;
  vec4 one(float u, float v) { vec4 c = texture2D(map, vec2(-u, v)); c.a *= smoothstep(0.5, 0.36, abs(fract(u) - 0.5)) * smoothstep(1.0, 0.72, v) * smoothstep(0.0, 0.12, v); return c; }
  void main() { float u = vU.x * 3.0; vec4 a = one(u, vU.y), b = one(u + 0.5, vU.y * 1.12 - 0.06); float o = a.a + b.a * (1.0 - a.a); gl_FragColor = vec4((a.rgb * a.a + b.rgb * b.a * (1.0 - a.a)) / max(o, 1e-3) * uK, o); }` }); };
  ring('textures/astra/backdrop/Clouds_Dusk_4x1.png', 430, 3, 44, -11, 0x7c6a78, 3e-7); ring('textures/astra/backdrop/Skyline_Night.webp', 400, 3, -92, -10, 0x8a6a8a);
  // the town: the painting wraps the slopes below as a bowl around the hill, in the world (so it slides past the road as you climb); its fires breathe
  const town = tex('textures/hotel/Ciudad.webp'), N = 72, K = 5, P = [], U = [], I = [], prof = [[56, -36, 0], [150, -42, 0.36], [290, -22, 0.76], [395, 7, 1]];
  for (let i = 0; i <= N; i++) { const a = -0.35 + i / N * 4.6; /* from the north-east round the south to the west */ prof.forEach(([r, y, v]) => { P.push(8 + Math.sin(a) * -r * -1, y, 60 - Math.cos(a) * r); U.push(i / N * K, v * 0.98 + 0.01); }); }
  for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; I.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const city = keep(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, uniforms: { map: { value: town }, uTime: PAINT.uTime }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main() { vU = uv; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float uTime; varying vec2 vU; varying vec3 vW; void main() { vec3 c = texture2D(map, vU).rgb; float f = smoothstep(0.25, 0.75, c.r - c.b * 1.1), n = 0.75 + 0.25 * sin(uTime * 6.0 + vW.x * 0.3) * sin(uTime * 3.7 + vW.z * 0.21);
  c = c * vec3(1.25, 1.05, 1.35) + vec3(3.4, 1.15, 0.22) * c * f * n * 1.8; c = mix(c, vec3(0.20, 0.050, 0.060), smoothstep(0.5, 1.0, vU.y) * 0.8); gl_FragColor = vec4(c * 0.72, smoothstep(1.0, 0.8, vU.y)); }` })), -9);
  STORY.dome = dome; return { dome, city };
}
