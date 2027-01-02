// SUNBURNT's effects: real 3D shapes, lit by the level's lamps and throwing their own light on it, finished with the paint of the user's Gouache kit
// (brush shader, impact and stroke shapes from its paintedVFX, 31 Dec 2026; the kit's lettering is left out on purpose).
// Two kinds of ink: solid() puts down a 3D shape (one instanced draw per shape), stroke()/arc() a brush mark (one draw for all of them).
// One clear shape per effect and a handful of bits around it: a busier version was turned down (user, 31 Dec).
// To add an effect, write its shapes in DRAW: light, paint and batching come with it.
import * as T from 'three';

const VERT = `
attribute vec4 ink; attribute vec2 mark; varying vec4 tint; varying vec2 vUv, kind;
void main(){ tint=ink; kind=mark; vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
// kind: 0 slash, 1 square dots, 2 comb cuts, 3 dab, 4 spark, 5 puff, 6 flame
const FRAG = `
uniform sampler2D paper; uniform float dry; varying vec4 tint; varying vec2 vUv, kind;
void main(){
 float x=vUv.x,y=vUv.y*2.-1.,k=kind.x,id=kind.y;
 vec4 tile=texture2D(paper,vec2(y*.052,x*.42)+id*vec2(.72,.21));
 float bristle=fract(sin(floor(y*15.)+id*41.)*1342.97);
 float brk=dry*((tile.r-.5)*.29+(tile.b-.5)*.22+(bristle-.5)*.14);
 float body=1.-abs(y),a=1.,pigment=1.;
 if(k<.5){
   a=min(body-.72*x*x+.62*brk,min(x-.047+.034*y+brk*.61,1.-x-.06*y+brk)*4.);
   pigment=.85+.25*step(.4,tile.g)+brk;
 }else if(k<1.5){
   vec2 g=vec2(x-.5,y*.5)*vec2(9.,6.);
   vec2 cell=floor(g)+.5;
   float b=length(cell/vec2(4.5,3.))+.29*fract(sin(dot(cell,vec2(7.6,41.1))+id)*231.92)-.08;
   float d=max(abs(fract(g.x)-.5),abs(fract(g.y)-.5));
   float fw=max(fwidth(g.x),fwidth(g.y));
   a=.415-.235*b-d+.12*brk;
   a=min(a,1.-b);a*=.6;
   a=(1.-smoothstep(.25,.78,fw))*smoothstep(-.035-.21*fw,.035+.21*fw,a);
 }else if(k<2.5){
   float tooth=y*2.4;
   a=min(.137-abs(fract(tooth+.5)-.5),min(x+brk*.4,1.-x+brk*.4));
   a-=smoothstep(.18,.54,fwidth(tooth));
 }else if(k<3.5){
   a=min(body,min(x+brk*.5+.075*y,1.-x+brk*.75-.16*y)*3.);
   pigment=.87+.26*step(.53,tile.b);
 }else if(k<4.5){
   a=1.-abs(2.*x-1.)-.94*abs(y)+brk*.42;
 }else if(k<5.5){
   vec2 p=vec2(x*2.-1.,y);
   float r=max(abs(p.y),max(abs(.866*p.x+.5*p.y),abs(.866*p.x-.5*p.y)));
   a=.81-r+brk+.065*sin(11.*p.x+id)*sin(9.*p.y);
   pigment=.68+.25*step(.14,p.y+brk)+.23*step(.28,tile.g);
 }else{
   float shape=pow(max(0.,1.-x),.7)*smoothstep(0.,.24,x);
   float bend=y+sin(x*7.+id)*.24+.39*x-.16;
   a=shape-abs(bend)+brk*.83;
   pigment=.69+.29*step(.41,tile.g)+.21*step(.18,a);
 }
 if(k<.5||k>1.5){ float aa=max(.008,fwidth(a)*.59); a=smoothstep(-aa,aa,a); }
 if(a*tint.a<.005)discard;
 gl_FragColor=vec4(tint.rgb*pigment,a*tint.a);
}`;

// ---------- solids ----------
// iK: how much paint is gone 0..1, glow (0 lit by the level, 1 gives light), seed, brightness. iL per shape; blob: lumps, spikes, taper; band: arc length, width, thickness, taper
const SOLID_V = `
uniform vec4 uLampP[12]; uniform vec3 uLampC[12], uKeyCol, uKeyDirV; uniform int uLampN; uniform float uAmb, uT;
attribute vec3 cA, cB, cC; attribute vec4 iK, iL; varying vec3 vQ, vN, vV, vL, vA, vB, vC; varying vec4 vK; varying float vR;
void main(){ vec3 p=position,n=normalize(position); vK=iK; vA=cA; vB=cB; vC=cC; vR=0.; float sd=iK.z;
#ifdef BAND
 float th=-p.x*iL.x, a=p.y*6.2831853, pr=mix(1.,pow(max(sin(3.14159*pow(p.x,.62)),0.),.8),iL.w), lump=1.+.16*sin(p.x*iL.x*4.+sd)*sin(p.x*iL.x*7.-sd);
 vec2 h=.5*iL.yz*pr*lump; vQ=vec3(p.x*iL.x,cos(a),0.); vR=p.x*iL.w;
 p=vec3(cos(th),sin(th),0.)*(1.+cos(a)*h.x)+vec3(0.,0.,sin(a)*h.y); n=normalize(vec3(cos(th)*cos(a)*iL.z,sin(th)*cos(a)*iL.z,sin(a)*iL.y)+1e-5);
#else
 vQ=p;
 #ifdef BLOB
 vR=length(instanceMatrix[0].xyz); float w=sin(p.x*3.1+sd)*sin(p.y*2.7+sd*1.7-uT*3.)*sin(p.z*3.3-sd)+.5*sin(p.x*6.3-sd)*sin(p.y*5.9+sd-uT*4.)*sin(p.z*6.1+sd*2.);
 float h=fract(sin(dot(position,vec3(12.99,78.23,37.72))+sd)*4375.5);
 p*=(1.+iL.x*w)*mix(1.,.34+.9*h*h*h,iL.y); float up=.5+.5*position.y; p.xz*=1.-iL.z*up*up;
 #else
 n=normal;
 #endif
#endif
 mat3 m=mat3(instanceMatrix); n/=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=normalize(mat3(viewMatrix)*(m*n));
 vec4 mv=viewMatrix*(instanceMatrix*vec4(p,1.)); vV=-mv.xyz; gl_Position=projectionMatrix*mv;
 vec3 up3=mat3(viewMatrix)*vec3(0.,1.,0.); vL=vec3(uAmb)*(.75+.25*dot(vN,up3))+uKeyCol*.75*max(.2+.8*dot(vN,uKeyDirV),0.);
 if(iK.y<.99) for(int i=0;i<12;i++){ if(i>=uLampN)break; vec3 d=uLampP[i].xyz-mv.xyz; float l=length(d),k=max(1.-l/uLampP[i].w,0.); vL+=uLampC[i]*k*k*(.45+.55*max(dot(vN,d/max(l,.001)),0.)); }
}`;
const SOLID_F = `
uniform sampler2D paper; varying vec3 vQ,vN,vV,vL,vA,vB,vC; varying vec4 vK; varying float vR;
void main(){ vec3 N=normalize(vN),V=normalize(vV); float ndv=abs(dot(N,V));
#ifdef BAND
 vec2 uv=vec2(vQ.y*.09,vQ.x*.16)+vK.z*vec2(.37,.21);
#else
 vec2 uv=vQ.xy*vec2(.17,.11)+vQ.z*vec2(.07,.13)+vK.z*vec2(.37,.21);
#endif
 vec4 tile=texture2D(paper,uv); float brk=(tile.r-.5)*.62+(tile.b-.5)*.46, gone=vK.x;
#ifdef BAND
 gone+=vR*vR*.75;
#endif
 if(.5+brk*1.25<gone*1.12-.06) discard;
#ifdef BLOB
 if(ndv<mix(.42,.2,vK.y)+brk*mix(1.35,.42,vK.y)) discard; /* the brush leaves a ragged silhouette */
#endif
 float lens=.3+brk*.3;
#ifdef BLOB
 lens+=vR*(2.2+brk*1.6);
#endif
 if(length(vV)<lens) discard; /* never on the lens, and big shapes open up before they fill the view */
 float heat=ndv*.5+brk*.85+N.y*.15+.17+(vK.w-1.6)*.34-gone*.42; /* deep colour first, light only on top */
#ifdef BAND
 heat+=vQ.y*.22;
#endif
 float day=dot(vL,vec3(.33)), form=clamp(-.04+min(day,1.1)*.5+N.y*.2+brk*.95,0.,1.); vec3 L=mix(vL,vec3(day),.45)/(1.+.45*day);
 vec3 fire=mix(mix(vB,vA,smoothstep(.12,.5,heat)),vC,smoothstep(.56,.95,heat))*vK.w*(1.+smoothstep(.85,1.1,heat));
 vec3 lit=mix(mix(vB,vA,smoothstep(.1,.5,form)),mix(vA,vC,.45),smoothstep(.5,1.,form))*L;
 gl_FragColor=vec4(mix(lit,fire,vK.y),1.); /* 1.0: the sewer's reflections read it */
}`;
// smoke: see-through solids. What a puff looks like is the light it stands in: moon or sun only under open sky (iL.y), lamps from the front and through it, and the flash of a shot from inside.
// iK: how much is gone 0..1, fire inside 0..1, seed, brightness. iL: lumps, open sky 0..1, age
const SMOKE_V = `
uniform vec4 uLampP[12]; uniform vec3 uLampC[12], uKeyCol, uKeyDirV; uniform int uLampN; uniform float uAmb;
attribute vec3 cA, cB, cC; attribute vec4 iK, iL; varying vec3 vQ, vN, vV, vL, vT, vA, vB; varying vec4 vK;
void main(){ vec3 p=position; float sd=iK.z, a=iL.z; vK=iK; vA=cA; vB=cB; vQ=p;
 float w=sin(p.x*3.1+sd+a)*sin(p.y*2.7+sd*1.7-a*1.3)*sin(p.z*3.3-sd)+.6*sin(p.x*5.9-sd)*sin(p.y*5.3+sd-a*2.)*sin(p.z*6.1+sd*2.);
 p*=1.+iL.x*w; mat3 m=mat3(instanceMatrix); vec3 n=position/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=normalize(mat3(viewMatrix)*(m*n));
 vec4 mv=viewMatrix*(instanceMatrix*vec4(p,1.)); vV=-mv.xyz; gl_Position=projectionMatrix*mv; vec3 E=normalize(mv.xyz), up3=mat3(viewMatrix)*vec3(0.,1.,0.);
 float k0=max(dot(E,uKeyDirV),0.); vL=vec3(uAmb)*(.5+.3*dot(vN,up3))+uKeyCol*iL.y*.8*max(.25+.75*dot(vN,uKeyDirV),0.); vT=uKeyCol*iL.y*k0*k0*k0*.7;
 for(int i=0;i<12;i++){ if(i>=uLampN)break; vec3 d=uLampP[i].xyz-mv.xyz; float l=max(length(d),.001),k=max(1.-l/uLampP[i].w,0.),t=max(dot(E,d/l),0.); k*=k; vL+=uLampC[i]*k*(.3+.7*max(dot(vN,d/l),0.)); vT+=uLampC[i]*k*t*t*t*.9; }
}`;
const SMOKE_F = `
uniform sampler2D paper; varying vec3 vQ,vN,vV,vL,vT,vA,vB; varying vec4 vK;
void main(){ vec3 N=normalize(vN); float l=length(vV), thick=max(dot(N,vV/l),0.);
 vec4 tile=texture2D(paper,vQ.xy*vec2(.16,.1)+vQ.z*vec2(.07,.12)+vK.z*vec2(.37,.21)); float brk=(tile.r-.5)*.62+(tile.b-.5)*.46, rag=smoothstep(.1,.66,thick+brk*1.1-vK.x*.3);
 float a=rag*(1.-vK.x)*(.82+brk*.9)*smoothstep(.12,.7,l); if(a<.01) discard;
 float day=dot(vL,vec3(.33)), form=clamp(.3+N.y*.28+brk*1.1+min(day,1.)*.3,0.,1.); vec3 L=vL/(1.+.4*day);
 vec3 c=mix(vB,vA,smoothstep(.18,.62,form))*L*vK.w+vT*mix(vA,vec3(1.),.35)*(1.15-thick*.75)/(1.+.4*dot(vT,vec3(.33)));
 c+=vec3(2.,.5,.08)*vK.y*smoothstep(.25,.8,thick+brk);
 gl_FragColor=vec4(c,min(a,.9));
}`;
function weld(g) { // one vertex per corner: the shapes only need positions, and it is six times less work
  const p = g.attributes.position, at = new Map(), pos = [], idx = [];
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map((x) => x.toFixed(4)).join(); if (!at.has(k)) { at.set(k, pos.length / 3); pos.push(...v); } idx.push(at.get(k)); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o;
}
function bandGeo() { // x: along the arc, y: around its cross-section; the shader bends it
  const A = 40, B = 8, pos = [], idx = [];
  for (let i = 0; i <= A; i++) for (let k = 0; k <= B; k++) pos.push(i / A, k / B, 0);
  for (let i = 0; i < A; i++) for (let k = 0; k < B; k++) { const a = i * (B + 1) + k, b = a + B + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o;
}
function crossGeo() {
  const w = 0.17, s = new T.Shape([[-w, -1], [w, -1], [w, 0.22], [0.58, 0.22], [0.58, 0.55], [w, 0.55], [w, 1], [-w, 1], [-w, 0.55], [-0.58, 0.55], [-0.58, 0.22], [-w, 0.22]].map(([x, y]) => new T.Vector2(x, y)));
  const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }); g.translate(0, 0, -0.08); return g;
}

const V = T.Vector3, { sin, cos, PI, min, max, floor } = Math, TAU = 2 * PI, frac = (x) => x - floor(x);
const clamp = (x) => min(1, max(0, x)), hash = (i) => { const t = sin(i * 157.785 + 9.45) * 48842.231; return t - Math.floor(t); };

// one hero colour -> paint, a deeper neighbouring hue for the shadow strokes, and a pale light
export function paintPalette(col) {
  const hue = new T.Color(col), h = hue.getHSL({}), warm = h.h < 0.17 || h.h > 0.93;
  if (h.s < 0.22) return { hue, shade: new T.Color().setHSL(0.72, 0.2, h.l * 0.42), hot: hue.clone().lerp(new T.Color(0xfff3dc), 0.55), pale: hue.clone().lerp(new T.Color(0xfff3dc), 0.3) }; // smoke and dust: violet in the shadows
  const shade = new T.Color().setHSL(warm ? (h.h + 0.96) % 1 : h.h + (0.76 - h.h) * 0.4, max(h.s, 0.55), clamp(h.l * 0.62)), hot = hue.clone().lerp(new T.Color(0xfff3c4), 0.82);
  return { hue, shade, hot, pale: hue.clone().lerp(hot, 0.51) };
}

// paper: the painted characters' brush texture (gouache.js); low: true on the phone / low setting, fewer strokes
// paint: the game's shared lighting uniforms (lamps, key); amb(): how bright the level is without them
export function makePaintFx({ scene, paper, paint = {}, amb = () => 0.5, low = () => false, sky = () => 1 }) {
  const MOST = 16000, geo = new T.BufferGeometry();
  const channel = (name, n) => { const a = new T.BufferAttribute(new Float32Array(MOST * n), n).setUsage(T.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  const xyz = channel('position', 3), uv = channel('uv', 2), ink = channel('ink', 4), mark = channel('mark', 2);
  const idx = new T.BufferAttribute(new Uint16Array(3 * MOST), 1).setUsage(T.DynamicDrawUsage); geo.setIndex(idx); geo.setDrawRange(0, 0);
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { paper: { value: paper }, dry: { value: 0.87 } }, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }));
  mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);

  const uAmb = { value: 0.5 }, uT = { value: 0 }, SOLID = {};
  const { uLampP = { value: [] }, uLampC = { value: [] }, uLampN = { value: 0 }, uKeyCol = { value: new T.Color() }, uKeyDirV = { value: new T.Vector3(0, 1, 0) }, uLampW = { value: [] } } = paint;
  for (const [name, g, most, def] of [['blob', weld(new T.IcosahedronGeometry(1, 3)), 900, 'BLOB'], ['spark', new T.OctahedronGeometry(1), 1600, 'SPARK'], ['band', bandGeo(), 160, 'BAND'], ['cross', crossGeo(), 60, 'CROSS']]) {
    const m = new T.InstancedMesh(g, new T.ShaderMaterial({ defines: { [def]: 1 }, uniforms: { paper: { value: paper }, uLampP, uLampC, uLampN, uKeyCol, uKeyDirV, uAmb, uT }, vertexShader: SOLID_V, fragmentShader: SOLID_F, side: T.DoubleSide }), most);
    const att = [m.instanceMatrix]; for (const [k, n] of [['cA', 3], ['cB', 3], ['cC', 3], ['iK', 4], ['iL', 4]]) { const a = new T.InstancedBufferAttribute(new Float32Array(most * n), n); g.setAttribute(k, a); att.push(a); }
    for (const a of att) a.setUsage(T.DynamicDrawUsage);
    m.count = 0; m.visible = false; m.frustumCulled = false; m.boundingSphere = new T.Sphere(new T.Vector3(), 0); scene.add(m); SOLID[name] = { m, most, att, n: 0 };
  }

  { // at most this many puffs at once, far ones first so they lie over each other rightly. The picture's alpha is left alone: the sewer's reflections read it
    const most = 240, g = weld(new T.IcosahedronGeometry(1, 2)), m = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: { paper: { value: paper }, uLampP, uLampC, uLampN, uKeyCol, uKeyDirV, uAmb }, vertexShader: SMOKE_V, fragmentShader: SMOKE_F, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }), most);
    const att = [m.instanceMatrix]; for (const [k, n] of [['cA', 3], ['cB', 3], ['cC', 3], ['iK', 4], ['iL', 4]]) { const a = new T.InstancedBufferAttribute(new Float32Array(most * n), n); g.setAttribute(k, a); att.push(a); }
    for (const a of att) a.setUsage(T.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 5; m.boundingSphere = new T.Sphere(new T.Vector3(), 0); scene.add(m); SOLID.smoke = { m, most, att, n: 0, d: new Float32Array(most), keep: att.map((a) => new Float32Array(a.array.length)) };
  }
  const eye = new T.Vector3();
  const live = [], pals = new Map();
  let j = 0, n = 0, F = null; // F: the effect being drawn. Its shapes are in its own space: origin, turn and size are applied in pair()
  const right = new V(), up = new V(), ahead = new V(), axis = new V(), point = new V(), edge = new V(), center = new V(), out = new V(), q = new T.Quaternion(), O = new V(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), M4 = new T.Matrix4(), size = new V(), spot = new V(), a1 = new V(), a2 = new V(), dirV = new V(), Yup = new V(0, 1, 0), Zup = new V(0, 0, 1), FLAT = new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), -PI / 2);
  function pair(p, e, u, k, col, alpha, id) {
    for (let d = -1; d <= 1; d += 2) {
      out.copy(p).addScaledVector(e, d).multiplyScalar(F.s).applyQuaternion(F.q).add(F.pos);
      xyz.setXYZ(j, out.x, out.y, out.z); uv.setXY(j, u, d > 0 ? 1 : 0); ink.setXYZW(j, col.r, col.g, col.b, alpha); mark.setXY(j, k, id); j++;
    }
    if (u > 0) { idx.setXYZ(n, j - 4, j - 3, j - 2); idx.setXYZ(n + 3, j - 2, j - 3, j - 1); n += 6; }
  }
  // a solid in world space. Q: turn; c: palette; k brightness, e paint gone, g glow
  function put(name, x, y, z, Q, sx, sy, sz, c, k, e, g, id, l0 = 0, l1 = 0, l2 = 0, l3 = 0) {
    const S = SOLID[name], i = S.n; if (i >= S.most || e >= 1 || sx <= 0.0005) return; S.n++;
    out.set(x, y, z); size.set(sx, max(sy, 0.0005), max(sz, 0.0005)); M4.compose(out, Q, size).toArray(S.m.instanceMatrix.array, i * 16);
    const [, A, B, C, K, L] = S.att; A.setXYZ(i, c.hue.r, c.hue.g, c.hue.b); B.setXYZ(i, c.shade.r, c.shade.g, c.shade.b); C.setXYZ(i, c.hot.r, c.hot.g, c.hot.b); K.setXYZW(i, max(0, e), g, id % 97, k); L.setXYZW(i, l0, l1, l2, l3); if (S.d) S.d[i] = out.distanceToSquared(eye);
  }
  // the same in the effect's own space
  function solid(name, p, Q, sx, sy, sz, c, k, e, g, id, l0, l1, l2, l3) {
    spot.copy(p).multiplyScalar(F.s).applyQuaternion(F.q).add(F.pos); Q2.copy(F.q); if (Q) Q2.multiply(Q);
    put(name, spot.x, spot.y, spot.z, Q2, sx * F.s, sy * F.s, sz * F.s, c, k, e, g, id, l0, l1, l2, l3);
  }
  // one puff of an effect: a is how thick it is, 0..1
  const smoke = (p, z, c, a, id, o = {}) => { F.sky ??= sky(F.pos.x, F.pos.z); solid('smoke', p, null, z, z * (o.flat ?? 0.86), z, c, o.k ?? 1, 1 - a, o.fire || 0, id, 0.24, F.sky, F.t * 1.6); };
  // a few see-through white specks in the air of a level: bugs round the lamps overhead, glints where a lamp reaches. Kept very faint and very few on purpose (user, 2 Jan)
  const BUGS = 2, GLINTS = 5, FAINT = 0.5, PALE = new T.Color(1, 1, 1), lampAge = new Map(), b1 = new V(), b2 = new V(), b3 = new V();
  function whit(p, way, long, wide, alpha) { // a thin stroke turned to the camera; p in the world
    const d = p.distanceTo(eye); alpha *= clamp(d - 0.8); if (j + 4 > MOST || alpha < 0.02) return; if (d > 4) { long *= d / 4; wide *= d / 4; } b3.copy(eye).sub(p).cross(way).setLength(wide); b2.copy(p).sub(F.pos).addScaledVector(way, -long); pair(b2, b3, 0, 3, PALE, alpha, 3); pair(b2.addScaledVector(way, long * 2), b3, 1, 3, PALE, alpha, 3);
  }
  function airLife(f) {
    const dt = clamp(f.t - (f.was ?? f.t)), k = min(1, f.k); f.was = f.t; for (const a of lampAge.values()) a.on = false;
    for (let i = 0, shown = 0; i < uLampN.value && shown < 3; i++) {
      const l = uLampW.value[i], far = l ? b1.set(l.x, l.y, l.z).distanceTo(eye) : 99; if (far > 14 || l.y < eye.y + 0.5) continue; shown++;
      const key = Math.round(l.x * 4) + ',' + Math.round(l.z * 4), a = lampAge.get(key) || { t: 0 }; lampAge.set(key, a); a.on = true; a.t += dt; // they come in slowly, so the flash of a shot never has any
      for (let n = 0; n < BUGS; n++) {
        const h = hash(n + Math.abs(l.x + l.z * 3)), w = f.t * (1.3 + h) + h * 40, r = 0.3 + 0.25 * sin(w * 0.37 + n), wing = 0.5 + 0.5 * Math.abs(sin(f.t * 31 + n * 2));
        b1.set(l.x + cos(w) * r + 0.1 * sin(w * 2.7), l.y - 0.15 + 0.22 * sin(w * 1.3 + n), l.z + sin(w * 1.1) * r); whit(b1, a2.set(-sin(w), 0.5 * cos(w * 1.3), cos(w * 1.1)).normalize(), 0.024, 0.017 * wing, 0.6 * k * clamp(a.t - 0.5) * clamp((14 - far) / 4));
      }
    }
    for (const [key, a] of lampAge) if (!a.on) lampAge.delete(key);
    for (let i = 0; i < GLINTS; i++) {
      const h = hash(i + 200), d = 9, x = frac(h * 5 - f.pos.x / d + f.t * 0.008), y = frac(h * 9 - f.pos.y / 4 + f.t * 0.006), z = frac(h * 13 - f.pos.z / d), on = sin(f.t * (0.7 + h) + i * 2.4); if (on < 0.55) continue;
      b1.set(f.pos.x + (x - 0.5) * d, f.pos.y + (y - 0.5) * 4, f.pos.z + (z - 0.5) * d); let lit = 0; for (let n = 0; n < uLampN.value; n++) { const l = uLampW.value[n]; if (l) lit = max(lit, 1 - b2.set(l.x, l.y, l.z).distanceTo(b1) / uLampP.value[n].w); }
      const s = 0.03 * (on - 0.55) / 0.45, al = FAINT * k * clamp(lit * 2) * sin(x * PI) * sin(z * PI); if (al < 0.02) continue; whit(b1, a2.set(0, 1, 0), s, 0.006, al); whit(b1, a2.copy(eye).sub(b1).setY(0).normalize().set(a2.z, 0, -a2.x), s, 0.006, al);
    }
  }
  const along = (d) => Q1.setFromUnitVectors(Yup, dirV.copy(d).normalize()); // +Y of a shape along d
  const facing = (d) => Q1.setFromUnitVectors(Zup, dirV.copy(d).normalize()); // a band's axis along d
  // light spill: the strongest few near the camera are handed to the level's lamps every frame
  const flashes = [], lamps = [];
  function light(pos, col, r, k, dur = 0.1) { flashes.push({ p: pos.clone(), c: new T.Color(col), r, k, t: 0, dur }); }
  function lamp(r, k, c = F.pal.hue, p = O) { if (k > 0.02) lamps.push({ p: new V().copy(p).multiplyScalar(F.s).applyQuaternion(F.q).add(F.pos), c, r: r * F.s, k }); }
  // a straight brush mark along d, always turned to the camera
  function stroke(p, d, len, width, k, col, alpha, id) {
    if (alpha < 0.01 || len < 0.001 || width < 0.0005 || j + 4 > MOST) return;
    edge.crossVectors(ahead, d); if (edge.lengthSq() < 0.0001) edge.copy(up); edge.setLength(width * 0.5);
    point.copy(p).addScaledVector(d, -len * 0.5); pair(point, edge, 0, k, col, alpha, id);
    point.addScaledVector(d, len); pair(point, edge, 1, k, col, alpha, id);
  }
  function stamp(p, a, len, width, k, col, alpha, id) { axis.copy(right).multiplyScalar(cos(a)).addScaledVector(up, sin(a)); stroke(p, axis, len, width, k, col, alpha, id); }
  // a curved brush mark in 3D around p. cone lifts the outer edge off its plane, so it never disappears when seen edge-on
  function arc(p, r, a, span, width, tilt, roll, k, col, alpha, id, cone = 0) {
    const steps = max(9, Math.ceil(Math.abs(span) * (low() ? 5 : 10))); if (alpha < 0.01 || width <= 0.001 || j + (steps + 1) * 2 > MOST) return;
    const cr = cos(roll), sr = sin(roll), ct = cos(tilt), st = sin(tilt);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, th = a + u * span, x = cos(th), y = sin(th);
      edge.set(cr * x - sr * ct * y, sr * x + cr * ct * y, st * y);
      point.copy(p).addScaledVector(edge, r * (1 + 0.017 * sin(th * 5 + id)));
      if (cone) { edge.x += sr * st * cone; edge.y -= cr * st * cone; edge.z += ct * cone; edge.normalize(); }
      pair(point, edge.multiplyScalar(width * (0.25 + 0.26 * sin(u * PI))), u, k, col, alpha, id);
    }
  }
  const at = (x, y, z) => a1.set(x, y, z), ease = (t) => 1 - (1 - t) ** 3, env = (t, a, b) => clamp(t / a) * clamp((1 - t) / b), N = (n) => (low() ? Math.ceil(n * 0.6) : n);
  const ball = (i, v = a1) => { const y = 1 - 2 * hash(i + 3.3), r = Math.sqrt(1 - y * y), a = i * 2.39996 + F.seed; return v.set(cos(a) * r, y, sin(a) * r); };
  // fire or smoke rolling out of a point: lobes start as light and end as lit paint
  function lobes(n, x, t, c, o) {
    for (let i = 0; i < n; i++) {
      const h = hash(i + F.id), d = ball(i); d.y = d.y * (o.flat ?? 1) + (o.up || 0) * x * (0.5 + h); d.multiplyScalar((o.r0 ?? 0.15) + (o.r1 ?? 0.62) * x * (0.6 + 0.6 * h));
      const z = (o.z0 ?? 0.2) + (o.z1 ?? 0.3) * x * (0.6 + 0.7 * h);
      const gone = clamp((t - (o.hold ?? 0.3) - 0.2 * h) / (0.8 - (o.hold ?? 0.3))), hot = o.glow ? clamp(o.glow - t * 2.2 - h * 0.3) : 0;
      if (hot > 0.25) solid('blob', d, null, z, z * 0.92, z, c, o.k ?? 1.7, max(gone, 0.5 - hot), hot, i * 7 + F.id, 0.26); // paint while it burns, smoke once it does not
      if (hot < 0.7) smoke(d, z * 1.25, o.glow ? SOOT : c, 0.62 * (1 - hot) * (1 - gone) ** 0.8 * (1 - (o.thin || 0)), i * 7 + F.id, { fire: hot * 0.5 });
    }
  }
  function chips(n, t, c, far, long, o = {}) { // slivers thrown out, turning to follow their fall
    for (let i = 0; i < n; i++) {
      const h = hash(i * 3 + F.id), d = ball(i + 40, a2); if (o.up) d.y = Math.abs(d.y) * o.up + 0.2;
      const x = 1 - (1 - t) ** 2, p = at(d.x, d.y, d.z).multiplyScalar(far * (0.3 + 0.8 * h) * x + 0.1); p.y -= (o.g ?? 0.5) * t * t; d.y -= 2 * (o.g ?? 0.5) * t;
      const w = long * (0.07 + 0.08 * hash(i)) * (1 - t); solid('spark', p, along(d), w, long * (0.5 + h) * (1 - t * 0.8), w, i % 3 ? c : F.pal, 2, 0, 1, i);
    }
  }
  const sweep = (p, d, l, w, col, a, id) => stroke(center.copy(p).addScaledVector(d, l * 0.5), d, l, w, 0, col, a, id); // from p outwards: broad at p, pointed at the far end
  const star = (r, k = 2.4, p = O) => solid('blob', p, null, r, r, r, F.pal, k, 0, 1, F.id + floor(F.t * 24), 0, 1);
  const ring = (p, Q, r, w, h, k, e, g, id, span = TAU, taper = 0) => solid('band', p, Q, r, r, r, F.pal, k, e, g, id, span, w, h, taper);
  const spin = new T.Quaternion(), tilt = (x, y, z) => spin.setFromEuler(eul.set(x, y, z)), eul = new T.Euler();

  const DRAW = {
    impact(t, c, f) { // the kit's impact, round a real star of paint and flying chips
      const r = 0.23 + 1.54 * ease(t), fade = clamp((1 - t) * 3.8), o = f.seed; lamp(4.5, 2.4 * (1 - t) ** 2);
      star(0.6 * clamp(1 - t * 2.6)); lobes(N(4), ease(t), t, c, { r0: 0.1, r1: 0.7, z0: 0.16, z1: 0.18, glow: 1.4, hold: 0.12 }); chips(N(6), t, c, 1.5, 0.36);
      for (let i = 0; i < 3; i++) {
        const b = i * TAU / 3 + 0.51 * t + o;
        if (i % 2) ring(O, tilt(0.38, 0, b - 0.54), r, 0.2 * (1 - t), 0.12, 1.5, t * t, 1, i + f.id, 0.78, 1); else arc(O, r, b, 0.78, 0.23 * (1 - t), 0.38, -0.54, 0, c.hue, fade, i);
      }
      for (let i = 0; i < 4; i++) { const b = i * 2.4 + o, l = (0.74 + hash(i)) * clamp(1 - t * 1.33); center.copy(right).multiplyScalar(cos(b) * l * 0.43).addScaledVector(up, sin(b) * l * 0.43); stamp(center, b, l, 0.11 + 0.2 * hash(i), 0, i % 3 ? c.hue : c.hot, clamp(1.5 - t * 2), i); }
    },
    slash(t, c, f) { // a solid blade of paint sweeping round the front of whoever throws it: +X is forward, the sweep runs in XY
      const head = -1.25 + 2.6 * (1 - (1 - clamp(t * 1.7)) ** 3), tail = -1.25 + 2.6 * clamp((t - 0.22) * 1.5) ** 1.3, span = head - tail, fade = clamp((1 - t) * 3.2); if (span <= 0.02) return;
      const w = 0.62 * (1 - 0.45 * t), R = 1.05 + 0.18 * t, id = f.id; lamp(2.6, 1.7 * fade, c.hue, at(cos(head) * R, sin(head) * R, 0));
      ring(O, tilt(0, 0, head), R * 0.97, w * 0.95, 0.2, 1.7, clamp(t * 1.5 - 0.55), 1, id, span, 1);
      arc(O, R * 1.2, head, -span * 0.8, w * 0.2, 0, 0, 0, c.hot, fade, id + 7, 1.1);
      for (let i = 0; i < N(5); i++) { // paint flicked off the leading edge
        const h = hash(i + id), a = head - span * h * 0.7, r = R * 1.1 + t * (0.25 + hash(i + 31) * 0.7), p = at(cos(a) * r, sin(a) * r, (hash(i + 9) - 0.5) * 0.5); a2.set(-sin(a) + cos(a) * 0.5, cos(a) + sin(a) * 0.5, 0).normalize();
        const l = (0.14 + 0.36 * hash(i + 5)) * (1 - t); if (i % 2) solid('spark', p, along(a2), l * 0.13, l * 0.6, l * 0.13, c, 2, 0, 1, i); else stroke(center.copy(p), a2, l, 0.03 + 0.06 * h, 3, c.hot, fade, i);
      }
    },
    swing(t, c, f) { // the same blade all the way round, on the ground plane
      const head = 0.4 + 6.9 * ease(clamp(t * 1.25)), span = min(5.6, head) * (1 - 0.7 * clamp(t * 2 - 1)), e = clamp(t * 1.9 - 0.8); lamp(3.2, 2 * (1 - t));
      ring(O, tilt(-PI / 2, 0, head), 0.9, 0.42, 0.16, 1.7, e, 1, f.id, span, 1); arc(O, 1, -head, span * 0.8, 0.12, PI / 2, 0, 0, c.hot, 1 - e, f.id, 0.8);
      chips(N(4), t, c, 1.3, 0.3);
    },
    boom(t, c, f) { // an explosion: flash, rolling fire that turns to lit smoke, chunks and a ring of air
      const x = ease(t); lamp(4.2, 4.5 * (1 - t) ** 2.4); star(0.8 * clamp(1 - t * 3.4)); lobes(N(11), x, t, c, { up: 0.35, z0: 0.24, z1: 0.36, glow: 1.6, hold: 0.32 }); chips(N(7), t, c, 1.5, 0.36);
      ring(O, null, 0.2 + 1.15 * x, 0.16 * (1 - t), 0.1, 1.6, t * 1.1, 1, f.id);
    },
    puff(t, c, f) { lobes(N(14), ease(t), t, c, { flat: 0.55, up: 0.25, r1: 0.75, z0: 0.1, z1: 0.27, hold: 0.05, thin: 0.2 }); },
    wave(t, c, f) { // a ring of force running out along the ground, dust rolling at its edge
      const x = ease(t), r = 0.12 + 0.9 * x; lamp(1.7, 1.6 * (1 - t) ** 2, c.hue, at(0, 0.2, 0)); ring(at(0, 0.03, 0), FLAT, r, 0.2 * (1 - t * 0.6), 0.14 * (1 - t), 1.4, t * 1.05, 1, f.id);
      for (let i = 0; i < N(11); i++) { const b = i * TAU / N(11) + f.seed, h = hash(i + f.id), z = (0.05 + 0.08 * h) * (0.6 + x) * min(1, 1.6 / f.s); smoke(at(cos(b) * r * (0.92 + 0.1 * h), z * 0.6, sin(b) * r * (0.92 + 0.1 * h)), z * 1.5, DUST, 0.55 * (1 - t), i); }
    },
    circle(t, c, f) { // a zone on the ground for as long as it lasts
      const a = f.t, k = env(t, 0.2 / max(f.dur, 0.21), 0.15), e = 1 - k; lamp(1.5, 0.55 * k, c.hue, at(0, 0.25, 0));
      for (let i = 0; i < 3; i++) for (let h = 0; h < 2; h++) ring(at(0, 0.02 + 0.01 * i, 0), tilt(-PI / 2, 0, a * (i % 2 ? -0.7 : 0.5) + h * PI + i), k * (1 - 0.13 * i), 0.05 - 0.012 * i, 0.03, 1.2, e, 0.85, i + h * 3, 2.5, 1);
      for (let i = 0; i < N(6); i++) { const g = frac(a * 0.7 + hash(i)), b = i * 2.4 + a * 0.3, z = 0.02 * sin(g * PI); solid('spark', at(cos(b) * 0.95, g * 0.35, sin(b) * 0.95), null, z, z * 3.5, z, c, 1.8, e, 1, i); }
    },
    ringBurst(t, c, f) { // two hoops of paint thrown out from the body
      const x = ease(t); lamp(3, 2.2 * (1 - t) ** 2); star(0.4 * clamp(1 - t * 3)); chips(N(5), t, c, 1.4, 0.3, { g: 0.2 });
      for (let i = 0; i < 1; i++) { ring(O, tilt(1.3 + i * 0.5, 0, 0.5 - i * 1.3), 0.25 + 0.85 * x, 0.17 * (1 - t), 0.12 * (1 - t), 1.7, t * 1.05, 1, f.id + i); }
    },
    mark(t, c, f) { // over a marked enemy: three darts pointing down at it
      const k = env(t, 0.06, 0.08), a = f.t * 2.4; lamp(2.2, 0.7 * k);
      for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; solid('spark', at(cos(b) * 0.3, 0.1 * sin(a * 2), sin(b) * 0.3), along(a2.set(-cos(b) * 0.4, -1, -sin(b) * 0.4)), 0.09 * k, 0.3 * k, 0.09 * k, c, 1.6, 0, 0.8, i); }
      ring(O, FLAT, 0.42 * k, 0.12, 0.06, 1.5, 0.1, 1, f.id);
    },
    gem(t, c, f) { // something to pick up
      const a = f.t, y = 0.08 * sin(a * 2.2); lamp(3.2, 0.8); solid('spark', at(0, y, 0), tilt(0, a * 1.4, 0), 0.24, 0.42, 0.24, c, 1.5, 0, 0.75, f.id); ring(at(0, y, 0), tilt(1.2, 0, a * 1.6), 0.5, 0.1, 0.06, 1.4, 0, 1, f.id, 4.4, 1);
      for (let i = 0; i < 4; i++) { const g = frac(a * 0.5 + i / 4), b = i * 2.4 + a, z = 0.035 * sin(g * PI); solid('spark', at(cos(b) * 0.4, g - 0.5, sin(b) * 0.4), null, z, z * 2.6, z, c, 2, 0, 1, i); }
    },
    charge(t, c, f) { // power pulled into one point, then let go
      const g = clamp(t / 0.82), z = 0.05 + 0.07 * g; lamp(3.4, t < 0.82 ? 2 * g : 3.6 * clamp((1 - t) / 0.18));
      solid('blob', O, null, z, z, z, c, 2, t > 0.82 ? (t - 0.82) * 5 : 0, 1, f.id, 0.3); if (t > 0.82) star(0.34 * sin((t - 0.82) / 0.18 * PI));
      for (let i = 0; i < N(12); i++) { const h = hash(i + f.id), u = frac(t * 2.2 + h), r = 1.15 * (1 - u) ** 1.4 + z, d = ball(i, a2); const p = at(d.x, d.y, d.z).multiplyScalar(r), w = 0.022 * sin(u * PI) * g; solid('spark', p, along(d), w, 0.17 * sin(u * PI), w, c, 2, 0, 1, i); }
      for (let i = 0; i < 1; i++) ring(O, tilt(0.7 * i + t, i, t * 5), 0.7 - 0.5 * g, 0.09, 0.05, 1.6, t > 0.82 ? 1 : 0.1, 1, i, 2.1, 1);
    },
    vortex(t, c, f) { // loops of paint winding round a ball of energy (the kit's energy)
      const k = env(t, 0.15, 0.4), a = f.t * 5, R = 0.3 + 0.65 * ease(t); lamp(2.6, 3 * k); solid('blob', O, null, R * 0.42, R * 0.42, R * 0.42, c, 1.8, 1 - k, 1, f.id, 0.4);
      for (let i = 0; i < 2; i++) { const turn = i === 1 ? -1 : 1, ti = [1.19, 0.86, 1.32][i] + 0.16 * sin(a + i), ro = [0.44, -0.84, 1.75][i], r = R * (0.88 + 0.1 * i); for (let h = 0; h < 2; h++) { const b = a * turn + 2.17 * i + h * PI; ring(O, tilt(ti, ro, b), r, 0.16, 0.08, 1.7, 1 - k, 1, 13 + i + h, 2.4, 1); arc(O, r, b, 1.4, 0.04, ti, ro, 0, c.hot, k, 23 + i); } }
      chips(N(5), t, c, 1.3, 0.22, { g: 0 });
    },
    aura(t, c, f) { // power rising round the feet (the kit's power); f.k sets how strong. Never a bubble
      const k = f.k ?? env(t, 0.1, 0.1), a = f.t * 2.6; if (k < 0.03) return; lamp(3, 0.9 * k, c.hue, at(0, 0.35, 0));
      for (let i = 0; i < 2; i++) for (let h = 0; h < 3; h++) { const b = a * (i ? -0.8 : 1) + h * TAU / 3; ring(at(0, 0.04 + 0.05 * i, 0), tilt(-PI / 2, 0, b), 0.62 + 0.18 * i, 0.12, 0.07, 1.5, 1 - k, 1, h + i * 3, 1.7, 1); }
      for (let i = 0; i < N(5); i++) { const g = frac(f.t * (0.8 + 0.4 * hash(i)) + hash(i + 5)), b = i * 2.4 + a * 0.2, z = 0.09 * sin(g * PI) * k; solid('blob', at(cos(b) * 0.7, g * 0.75, sin(b) * 0.7), null, z, z * 2.6, z, c, 1.7, g * 0.5, 1, i, 0.3, 0, 0.85); if (i % 2) solid('spark', at(cos(b + 1) * 0.72, g * 1.3, sin(b + 1) * 0.72), null, 0.014, 0.16 * sin(g * PI) * k, 0.014, c, 2, 0, 1, i); }
    },
    wisps(t, c, f) { // the armour's embers, climbing the body
      const k = env(t, 0.05, 0.08); lamp(2.4, 0.7 * k);
      for (let i = 0; i < N(6); i++) { const g = frac(f.t * 0.6 + hash(i)), b = i * 2.4 + f.t, z = 0.05 * sin(g * PI) * k; solid('blob', at(cos(b) * 0.42, g * 1.2 - 0.6, sin(b) * 0.42), null, z, z * 2.4, z, c, 1.7, g * 0.4, 1, i, 0.3, 0, 0.9); }
      for (let i = 0; i < 2; i++) ring(at(0, -0.35 + 0.5 * i, 0), tilt(1.5, 0.1, f.t * (i ? -2 : 1.6)), 0.5, 0.09, 0.04, 1.4, 1 - k, 1, i, 1.6, 1);
    },
    halo(t, c, f) { const k = env(t, 0.06, 0.08), a = f.t * 1.8; lamp(2.4, 0.7 * k); for (let i = 0; i < 3; i++) ring(O, tilt(1.45, 0.08, a + i * TAU / 3), 1, 0.09, 0.05, 1.5, 1 - k, 0.9, i, 1.7, 1);  },
    gold(t, c, f) { // a helix climbing the body
      const k = env(t, 0.1, 0.35), a = f.t * 6; lamp(3, 1.8 * k); for (let i = 0; i < 2; i++) ring(at(0, -0.75 + 1.5 * clamp(t * 1.5 - i * 0.16), 0), tilt(1.4, 0.15, a + i * 2.1), 0.55 - 0.08 * i, 0.16, 0.07, 1.7, 1 - k, 1, i, 3.2, 1);
      for (let i = 0; i < N(9); i++) { const u = clamp(t * 1.3 - hash(i) * 0.3), b = i * 2.4 + a * 0.5, z = 0.03 * sin(u * PI); solid('spark', at(cos(b) * 0.6, -0.85 + 1.9 * u, sin(b) * 0.6), null, z, z * 3, z, c, 2, 0, 1, i); }
    },
    faith(t, c, f) { // the cross in front of the one who prays
      const k = env(t, 0.12, 0.3), z = 0.55 * (0.7 + 0.3 * ease(clamp(t * 4))) * (1 + 0.25 * t); lamp(3.4, 2.4 * k); solid('cross', O, tilt(0, f.yaw || 0, 0), z, z, z, c, 1.5, clamp(t * 2.2 - 1.2) + 0.02, 0.8, f.id);
      ring(O, tilt(0, f.yaw || 0, 0), 0.35 + 0.65 * ease(t), 0.14 * (1 - t), 0.1, 1.7, t, 1, f.id);
      chips(N(5), t, c, 1.1, 0.25);
    },
    crosses(t, c, f) { // crosses breaking out of the ground, on the ground
      const k = clamp((1 - t) * 3); lamp(2, 3 * k, c.hue, at(0, 0.3, 0));
      for (let i = 0; i < 9; i++) { const u = ease(clamp((t - 0.05 * hash(i)) * 5)), b = i * 2.4 + f.seed, r = i ? 0.35 + 0.6 * hash(i + 2) : 0, z = i ? 0.13 + 0.1 * hash(i) : 0.3; solid('cross', at(cos(b) * r, z * (2 * u - 1), sin(b) * r), tilt(sin(b) * 0.25, b, cos(b) * 0.2), z, z, z, c, 1.4, clamp(t * 2.2 - 1.2), 0.75, i); }
      for (let i = 0; i < N(14); i++) { const b = i * 2.4, z = (0.05 + 0.08 * hash(i)) * min(1, 1.6 / f.s); smoke(at(cos(b) * 0.8 * ease(t), z, sin(b) * 0.8 * ease(t)), z * 1.4, DUST, 0.5 * (1 - t), i); }
    },
    crest(t, c, f) { // steel stopped by steel: a hard burst and a shield of plates
      const x = ease(t), k = clamp((1 - t) * 3); lamp(3.4, 3.2 * (1 - t) ** 2); star(0.45 * clamp(1 - t * 2.8), 2.8); chips(N(8), t, c, 1.7, 0.42, { g: 0.9 });
      for (let i = 0; i < 6; i++) ring(O, tilt(0, f.yaw || 0, i * TAU / 6 + 0.3 * t), 0.4 + 0.45 * x, 0.2, 0.09, 1.6, t, 1, i, 0.8, 1);
    },
    hop(t, c, f) { // the kit's jump: a ring underfoot and streaks left behind
      const x = ease(t), r = 0.12 + 0.91 * x, k = clamp(1.43 - t * 1.55); lamp(2.6, 1.3 * (1 - t)); ring(O, FLAT, r, 0.2 * (1 - t), 0.12 * (1 - t), 1.5, t, 1, f.id);
      for (let i = 0; i < N(6); i++) { const b = i * 2.4, q0 = r * (0.48 + 0.6 * hash(i + 13)), h = 0.3 + 0.8 * hash(i); a2.set(cos(b) * 0.29, 1, sin(b) * 0.29); solid('spark', at(q0 * cos(b), 0.9 * x * h, q0 * sin(b)), along(a2), 0.025 * k, 0.42 * h * k, 0.025 * k, c, 1.8, 0, 1, i); }
      lobes(N(4), x, t, DUST, { flat: 0.2, r1: 0.7, z0: 0.08, z1: 0.18, hold: 0.05, thin: 0.15 });
    },
    // ---- the body moving, after the user's sheets: cyan brush marks torn off the heel, violet dust. For step, rush, roll, leap and land +Y is the way he goes and +Z is up
    step(t, c, f) { // a small fan off the heel; longer and lower the faster he goes (f.k 0..1)
      const k = f.k, e = clamp((1 - t) * 1.6), n = k > 0.4 ? 4 : 3; for (let i = 0; i < n; i++) { const h = hash(i + f.id), a = 0.06 + i * (0.2 - 0.08 * k) + 0.1 * h, l = (i ? 0.6 + 0.5 * h : 1) * (0.26 + 0.85 * k) * (0.5 + 0.5 * ease(t)); sweep(at((h - 0.5) * 0.08, -0.12 * t, 0.03), a2.set((h - 0.5) * 0.35, -cos(a), sin(a)), l, (0.05 + 0.05 * k) * e, WHITE.hue, 0.6 * e, i + f.id); }
      if (k > 0.5) for (let i = 0; i < 2; i++) { const h = hash(i + f.id + 4); smoke(at((h - 0.5) * 0.3, -0.1 - 0.4 * ease(t) * (i + 1), 0.07 + 0.1 * t), 0.06 + 0.14 * ease(t) * (0.6 + h), c, 0.3 * k * (1 - t), i + f.id); }
    },
    rush(t, c, f) { // a dash: broad marks streaming back off the body. It stays with him
      const e = clamp((1 - t) * 1.7), x = ease(t); lamp(2.4, 0.6 * (1 - t) ** 2, c.hue, at(0, 0, 0.9)); for (let i = 0; i < 5; i++) { const h = hash(i + f.id), z = [0.95, 1.35, 0.5, 0.75, 0.2][i], l = [2, 1.3, 1.3, 1.5, 1.1][i] * (0.45 + 0.55 * x), w = [0.3, 0.16, 0.12, 0.2, 0.14][i] * e, a = [0.05, -0.16, 0.14, 0.02, 0.2][i]; a2.set((h - 0.5) * 0.25, -cos(a), -sin(a)); const p = at((h - 0.5) * 0.5, -0.3 - 0.35 * x, z); sweep(p, a2, l, w, i % 2 ? WHITE.hue : c.pale, 0.62 * e, i + f.id); if (i % 3 === 0) stroke(center.copy(p).addScaledVector(a2, l * 0.95), a2, l * 0.45, w * 1.3, 1, c.pale, 0.5 * e, i); }
      for (let i = 0; i < N(4); i++) { const h = hash(i + f.id + 2); smoke(at((h - 0.5) * 0.5, -0.4 - 0.3 * i - 0.4 * x, 0.15 + 0.5 * h), 0.1 + 0.2 * x * (0.5 + h), MIST, 0.4 * (1 - t), i); }
    },
    roll(t, c, f) { // a broken hoop of paint turning round him, comb marks across it, dust under it
      const e = clamp((1 - t) * 2) * clamp(t * 8), a = -t * 3.4; for (let i = 0; i < 4; i++) { const b = a + i * 1.6, h = hash(i + f.id); arc(at(0, 0, 0.78), 0.92, b, 0.75 + 0.5 * h, (0.07 + 0.11 * h) * e, PI / 2, PI / 2, 0, i % 2 ? WHITE.hue : c.pale, 0.65 * e, i, 0.9); }
      for (let i = 0; i < 2; i++) { const b = a + 1.3 + i * 3; stroke(center.set(0, cos(b) * 1, 0.78 + sin(b) * 1), a2.set(0, cos(b), sin(b)), 0.26, 0.2, 2, WHITE.hue, 0.5 * e, i); }
      for (let i = 0; i < N(5); i++) { const h = hash(i + f.id + 2); smoke(at((h - 0.5) * 0.7, -0.2 - 0.2 * i, 0.1 + 0.1 * h), 0.1 + 0.2 * ease(t) * (0.5 + h), MIST, 0.5 * (1 - t), i, { flat: 0.6 }); }
    },
    rise(t, c, f) { // getting up: thin curved marks round the body and two small clouds by the hands
      const e = clamp((1 - t) * 2) * clamp(t * 8); for (let i = 0; i < 3; i++) arc(at(0, 0, 0.6), 0.75 + 0.05 * i, 1.2 + i * 1.5 - t, 0.9, 0.05 * e, PI / 2, PI / 2, 0, WHITE.hue, 0.5 * e, i, 0.9); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, z = (0.08 + 0.1 * ease(t)) * (i > 1 ? 0.6 : 1); smoke(at(0.15 * s, s * (0.5 + 0.25 * ease(t)) + 0.08 * i, z), z, c, 0.5 * (1 - t), i); }
    },
    leap(t, c, f) { // pushing off: a low burst of dust, marks following him up
      const x = ease(t), e = clamp((1 - t) * 1.6); for (let i = 0; i < N(7); i++) { const h = hash(i + f.id), b = i * 2.4, r = 0.12 + 0.55 * x * h; smoke(at(cos(b) * r, sin(b) * r, 0.08 + 0.1 * x * h), 0.09 + 0.16 * x * (0.5 + h), MIST, 0.55 * (1 - t), i, { flat: 0.75 }); }
      for (let i = 0; i < 6; i++) { const h = hash(i + f.id + 5), b = i * 1.05 + f.seed; sweep(at(cos(b) * 0.3, sin(b) * 0.3, 0.1 + (i < 3 ? 0.9 : 0.25) * x), a2.set(cos(b) * 0.4, sin(b) * 0.4, 1).normalize(), (i < 3 ? 0.55 : 0.28) * (0.6 + 0.6 * h), 0.06 * e, i % 3 ? WHITE.hue : c.pale, 0.6 * e, i); }
    },
    land(t, c, f) { // weight coming down (f.k how hard 0..1): see-through dust rolled out low, thin curved marks on the floor inside it
      const x = ease(t), e = 1 - t, k = f.k, n = N(8 + Math.round(8 * k)); for (let i = 0; i < n; i++) { const h = hash(i + f.id), b = i * TAU / n + f.seed, z = (0.12 + (0.2 + 0.14 * k) * x) * (0.6 + 0.7 * h), r = 0.2 + (0.65 + 0.25 * k) * x * (0.7 + 0.5 * h); smoke(at(cos(b) * r, sin(b) * r, z * (0.55 + 0.7 * k * x * h)), z, c, (0.5 + 0.2 * k) * e ** 0.8, i, { flat: 0.75 }); }
      for (let i = 0; i < 3 + Math.round(2 * k); i++) { const h = hash(i + f.id + 7); arc(at(0, 0, 0.03), (0.35 + 0.7 * x) * (0.8 + 0.35 * h), f.seed + i * 1.7, 0.4 + 0.5 * h, (0.03 + 0.05 * k) * clamp(e * 1.6), 0, 0, 0, WHITE.hue, 0.45 * clamp(e * 1.6), i, 0.6); }
    },
    tuck(t, c, f) { // a magazine going home: two short marks, facing the camera
      const e = clamp((1 - t) * 2) * clamp(t * 6); for (let i = 0; i < 2; i++) arc(O, 0.13, -0.5 - i * 1.25 - t * 0.7, 0.8, 0.035 * e, 0, 0, 0, WHITE.hue, 0.7 * e, i);
    },
    curl(t, c, f) { // the barrel's last smoke: one ribbon that winds forward and up, lit like all smoke. +Y is the barrel, +Z up
      const n = low() ? 12 : 20, e = clamp(t * 7) * clamp((1 - t) * 1.7), grow = ease(clamp(t * 1.5)), way = (u, v) => v.set(0.1 * sin(u * 5 + f.t * 1.2 + f.seed) * u, 0.05 + 0.75 * u * grow, (0.62 * u + 0.15 * sin(u * 7.5 - f.t * 2.2) * Math.sqrt(u)) * grow);
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, z = (0.018 + 0.085 * sin(min(1, u * 1.15) * PI * 0.62) * (0.8 + 0.3 * sin(u * 9 - f.t * 2))) * (0.7 + 0.5 * t); way(u + 0.03, a2); way(u, a1); a2.sub(a1); F.sky ??= sky(F.pos.x, F.pos.z); solid('smoke', a1, along(a2), z * 0.75, z * 1.9, z * 0.75, MIST, 1.15, 1 - 0.62 * e * (1 - 0.45 * u), 0, i, 0.14, F.sky, f.t); }
    },
    // ---- the acrobatics: white, see-through brush marks like the roll and the landing
    flip(t, c, f) { // ribbons turning with a body in the air, centred on it; the hoop stands in YZ. f.way 1 forwards, -1 backwards; f.twist winds them up along X for the spins
      const e = clamp((1 - t) * 2.4) * clamp(t * 9), a = f.seed - (f.way || 1) * t * TAU; for (let i = 0; i < 4; i++) { const h = hash(i + f.id); arc(at(f.twist ? (i - 1.5) * 0.36 : (h - 0.5) * 0.3, 0, 0), 0.72 + 0.26 * h, a + i * 1.6, 0.8 + 0.7 * h, (0.06 + 0.1 * h) * e, PI / 2, PI / 2, 0, i % 2 ? WHITE.hue : c.pale, 0.55 * e, i, 0.9); }
      for (let i = 0; i < 3; i++) { const h = hash(i + f.id + 3); smoke(at((h - 0.5) * 0.6, -0.45 - 0.35 * i, (h - 0.5) * 0.5), 0.08 + 0.16 * ease(t) * (0.5 + h), MIST, 0.32 * (1 - t), i); }
    },
    dive(t, c, f) { // coming down hard: marks torn upwards off the body. +Z is up, and it stays with him
      const e = clamp((1 - t) * 1.8) * clamp(t * 9); for (let i = 0; i < 6; i++) { const h = hash(i + f.id), b = i * 1.05 + f.seed, r = 0.34 + 0.2 * h; sweep(at(cos(b) * r, sin(b) * r, 0.5 + 0.9 * h + 0.5 * t), a2.set(cos(b) * 0.1, sin(b) * 0.1, 1).normalize(), (0.8 + 0.9 * h) * (0.5 + 0.5 * ease(t)), (0.06 + 0.07 * h) * e, i % 3 ? WHITE.hue : c.pale, 0.55 * e, i); }
      smoke(at(0, 0, 1.9 + 0.5 * t), 0.12 + 0.16 * t, MIST, 0.3 * (1 - t), 0);
    },
    claw(t, c, f) { // four fingers dragged through the air in front of him, +Y ahead and +Z up; f.way the side the hand comes from, f.down for both fists brought down
      const e = clamp((1 - t) * 1.7), w = (f.way || 1); for (let i = 0; i < 4; i++) { const h = hash(i + f.id), o = (i - 1.5) * 0.15; if (f.down) arc(at(o * 1.6, 0.1, 0), 0.95 - 0.05 * h, 0.75 - 1.1 * ease(t), 0.9 + 0.3 * h, 0.11 * e, PI / 2, PI / 2, 0, i % 3 ? WHITE.hue : c.pale, 0.6 * e, i, 0.9); else arc(at(0, 0.1, -o), 0.9 + 0.08 * h, PI / 2 + w * (0.55 - 1.3 * ease(t)) - 0.6, 1.2 + 0.3 * h, 0.1 * e, w * 0.35, 0, 0, i % 3 ? WHITE.hue : c.pale, 0.6 * e, i, 0.9); }
      for (let i = 0; i < 2; i++) smoke(at((i - 0.5) * 0.5, 0.9 + 0.2 * t, -0.1), 0.08 + 0.14 * t, MIST, 0.3 * (1 - t), i);
    },
    lines(t, c, f) { // speed: long marks streaming back off the body, along -Y
      const k = env(t, 0.15, 0.6); for (let i = 0; i < N(9); i++) { const h = hash(i + f.id), b = i * 2.4, r = 0.25 + 0.45 * hash(i + 7), l = (0.5 + 0.9 * h) * k, p = at(cos(b) * r, -0.3 - 0.9 * frac(h * 7 + t * 0.9), sin(b) * r); if (i % 3) solid('spark', p, null, 0.018, l * 0.5, 0.018, c, 1.5, 0, 0.9, i); else stroke(center.copy(p), Yup, l * 1.3, 0.07 + 0.08 * h, i % 2 ? 0 : 2, i % 2 ? c.hue : c.pale, 0.85 * k, i); }
    },
    burst(t, c, f) { // thrown forward, along +Y
      const x = ease(t); lamp(3.6, 3 * (1 - t) ** 2); for (let i = 0; i < N(9); i++) { const h = hash(i + f.id), d = ball(i, a2).multiplyScalar(0.45); d.y = 0.6 + h * 0.8; const z = 0.12 + 0.3 * x * h; solid('blob', at(d.x, d.y, d.z).multiplyScalar(0.2 + 0.9 * x), along(d), z, z * 1.5, z, c, 1.8, t * 1.2 - 0.25 * h, clamp(1.5 - t * 2.2), i, 0.3, 0, 0.4); }
      chips(N(5), t, c, 1.5, 0.4); ring(at(0, 0.3 * x, 0), FLAT, 0.2 + 0.7 * x, 0.16, 0.1, 1.6, t, 1, f.id);
    },
    ripple(t, c, f) { // where a shot dies on a shield: rings spreading over its skin, axis +Z
      const x = ease(t); lamp(3.4, 1.8 * (1 - t) ** 2); solid('blob', O, null, 0.2 * (1 - t), 0.2 * (1 - t), 0.06, c, 2.2, t, 1, f.id, 0.2);
      for (let i = 0; i < 2; i++) { const u = clamp(x * 1.2 - i * 0.22); if (u > 0) { ring(at(0, 0, -0.18 * u * u), null, 0.12 + 0.88 * u, 0.12 * (1 - u), 0.07, 1.6, u, 1, i + f.id); } }
      chips(N(4), t, c, 0.8, 0.2);
    },
    pane(t, c, f) { // curved panes of frosted glass standing round the body for a moment, then breaking
      const pop = ease(clamp(t * 7)), gone = clamp((t - 0.72) / 0.28); lamp(3, 1.4 * env(t, 0.1, 0.3));
      for (let i = 0; i < 3; i++) { const b = (f.yaw || 0) + i * TAU / 3, r = 0.62 + 0.3 * gone, h = (1.25 + 0.2 * i) * pop; ring(O, tilt(-PI / 2, 0, b), r, 0.05, h / r, 1.35, 0.34 + gone * 0.66, 0.6, i * 9 + f.id, 1.55); for (let e = -1; e < 2; e += 2) ring(at(0, e * h * 0.5, 0), tilt(-PI / 2, 0, b), r, 0.05, 0.05, 1.8, gone, 1, i + f.id, 1.55); }
      if (gone) chips(N(16), gone, c, 1.5, 0.3, { g: 0.7 });
    },
    ice(t, c, f) { // frozen in place: crystals growing up round the legs and body
      const k = f.k ?? env(t, 0.1, 0.12), g = ease(clamp(f.t * 5)) * k; lamp(2.6, 0.55 * k, c.hue, at(0, 0.5, 0));
      for (let i = 0; i < 11; i++) { const h = hash(i + f.id), b = i * 2.4, low0 = i < 8, l = (low0 ? 0.42 + 0.5 * h : 0.3) * g, r = low0 ? 0.42 : 0.3; a2.set(cos(b) * 0.55, 1, sin(b) * 0.55); solid('spark', at(cos(b) * r, low0 ? l * 0.5 : 0.7 + 0.5 * h, sin(b) * r), along(a2), 0.11 * g, l, 0.09 * g, c, 1.4, 0.04, 0.42, i * 5); }
      for (let i = 0; i < 6; i++) { const u = frac(f.t * 0.35 + hash(i)), b = i * 2.4 + f.t * 0.4, z = 0.1 * sin(u * PI) * k; solid('blob', at(cos(b) * 0.55, 0.15 + u * 0.35, sin(b) * 0.55), null, z, z * 0.7, z, c, 1, 0.35 + u * 0.4, 0.2, i, 0.25); }
    },
    zap(t, c, f) { // lightning between two points, a new path every 40 ms
      const to = f.to, L = f.pos.distanceTo(to); if (L < 0.05) return; const j = floor(f.t * 25) + f.id, k = clamp((1 - t) * 3), n = min(12, max(4, Math.ceil(L * 1.8))), w = 0.036 * (f.w || 1) * k; dirV.copy(to).sub(f.pos).divideScalar(L); lamp(4 / f.s, 2 * k);
      for (let br = 0; br < 2; br++) { a1.copy(f.pos); for (let i = 1; i <= n; i++) { const u = i / n, m = i === n ? 0 : min(0.32, L * 0.08) * (1 + br); a2.copy(f.pos).lerp(to, u); a2.x += (hash(i * 7 + j + br * 50) - 0.5) * m * 2; a2.y += (hash(i * 5 + j + br * 31) - 0.5) * m * 2; a2.z += (hash(i * 3 + j + br * 17) - 0.5) * m * 2;
        edge.copy(a2).sub(a1); const l = edge.length(), z = br ? w * 0.4 : w * (0.7 + 0.6 * hash(i + j)); if (!br || i % 3) { Q1.setFromUnitVectors(Yup, edge.divideScalar(l || 1)); put('spark', (a1.x + a2.x) / 2, (a1.y + a2.y) / 2, (a1.z + a2.z) / 2, Q1, z, l * 0.8, z, c, 1.9, 0, 1, i); } a1.copy(a2); } }
      for (let i = 0; i < 2; i++) { const p = i ? to : f.pos, z = 0.2 * (f.w || 1) * k; put('blob', p.x, p.y, p.z, UPRIGHT, z, z, z, c, 2.4, 0, 1, j + i, 0, 1); }
    },
    beam(t, c, f) { // one straight shot of energy between two points
      const L = f.pos.distanceTo(f.to); if (L < 0.05) return; const k = 1 - t, w = 0.05 * (f.w || 1); dirV.copy(f.to).sub(f.pos).normalize(); Q1.setFromUnitVectors(Yup, dirV); a1.copy(f.pos).lerp(f.to, 0.5); lamp(4 / f.s, 2.4 * k);
      put('spark', a1.x, a1.y, a1.z, Q1, w * k, L * 0.52, w * k, c, 2.6, 0, 1, f.id); put('spark', a1.x, a1.y, a1.z, Q1, w * 2 * k, L * 0.5, w * 2 * k, c, 1.4, 0.35 + t * 0.6, 1, f.id + 3);
      for (let i = 0; i < 10; i++) { const u = hash(i + f.id), b = i * 2.4; a2.copy(f.pos).lerp(f.to, u); a2.x += cos(b) * w * (1.5 + 3 * t); a2.y += sin(b) * w * (1.5 + 3 * t); put('spark', a2.x, a2.y, a2.z, Q1, w * 0.25 * k, 0.35 * k, w * 0.25 * k, c, 2, 0, 1, i); }
    },
    comet(t, c, f) { // a bolt that follows an object: solid core, tongues of flame blown back
      const g = f.of; if (!g.parent || !g.visible) { if (!g.parent && f.t > 0.05) f.dead = true; return; }
      g.getWorldPosition(a1); const s = g.scale.x; if (f.t < 0.001 || !f.last) f.last = a1.clone(); f.dir ??= new V(0, 0, 1); a2.copy(a1).sub(f.last); if (a2.lengthSq() > 1e-6) f.dir.lerp(a2.normalize(), 0.6).normalize(); f.last.copy(a1); f.pos.copy(a1); f.s = s; lamp(max(3, 2.4 / s), 1.5 + 0.2 * sin(f.t * 31));
      Q1.setFromUnitVectors(Yup, a2.copy(f.dir).negate()); const x = a1.x, y = a1.y, z = a1.z, d = f.dir, len = f.len; put('blob', x, y, z, Q1, 0.72 * s, 0.8 * s, 0.72 * s, c, 2.5, 0, 1, f.id, 0.12);
      for (let i = 0; i < N(8); i++) { const u = frac(f.t * 3.4 + i / 8), h = hash(i + f.id), w = (0.95 - 0.8 * u) * (0.6 + 0.5 * h) * s, b = i * 2.4, r = 0.35 * s; put('blob', x - d.x * u * len * s + cos(b) * r * (1 - u), y - d.y * u * len * s + sin(b) * r * (1 - u), z - d.z * u * len * s, Q1, w, w * 2, w, c, 1.9 - 0.7 * u, u * u, 1, i * 5, 0.3, 0, 0.75); }
      if (s > 0.12) for (let i = 0; i < 6; i++) { const u = frac(f.t * 2.6 + hash(i)), b = i * 2.4, r = (0.4 + 0.5 * u) * s; put('spark', x - d.x * u * len * 1.3 * s + cos(b) * r, y - d.y * u * len * 1.3 * s + sin(b) * r, z - d.z * u * len * 1.3 * s, Q1, 0.06 * s * (1 - u), 0.35 * s, 0.06 * s * (1 - u), c, 2, 0, 1, i); }
    },
    fire(t, c, f) { // a standing fire, about 2.5 units tall (the kit's fire): deep colour first, light on top
      const a = f.t; lamp(4.5, 2 + 0.3 * sin(a * 11) + 0.2 * sin(a * 23), c.hue, at(0, 1, 0)); for (let l = 0; l < 3; l++) for (let i = 0; i < (l === 2 ? 3 : 5); i++) { const id = i + 29 * l, b = id * 2.4, u = frac(a * (0.75 + 0.35 * hash(id + 2)) + hash(id)), r = 0.75 * hash(id + 7) * (1 - 0.8 * u) * (1 - 0.25 * l), w = (0.42 + 0.3 * hash(id + 4)) * (1.05 - 0.75 * u) * sin(min(1, u * 4 + 0.25) * PI / 2) * (1 - 0.2 * l); solid('blob', at(cos(b) * r + 0.3 * u + 0.12 * sin(u * 6 + b), (2 - 0.5 * l) * u + 0.15, sin(b) * r), null, w, w * 1.9, w, c, 1.1 + 0.45 * l, u * u * 0.9, 1, id, 0.28, 0, 0.7); }
      for (let i = 0; i < 5; i++) { const u = frac(a * 0.6 + hash(i + 60)), b = i * 2.4 + a; solid('spark', at(cos(b) * 0.6 + u * 0.4, 0.6 + 2.8 * u, sin(b) * 0.5), null, 0.03, 0.1 * sin(u * PI), 0.03, c, 2.2, 0, 1, i); }
    },
    column(t, c, f) { // a tall column of smoke leaning with the wind, lit by the fire below it
      const a = f.t; for (let i = 0; i < 11; i++) { const u = frac(a * 0.055 + i / 11), h = hash(i + f.id), b = i * 2.4, w = 0.75 + 2.1 * u; smoke(at(0.35 * cos(b) + 3.2 * u * u, 0.8 + 9 * u, 0.35 * sin(b)), w * (1.05 + 0.15 * h), c, 0.8 * clamp(u * 9) * (1 - clamp(u * 1.25 - 0.25)), i * 11, { fire: clamp(0.4 - u * 1.8) }); }
    },
    motes(t, c, f) { for (let i = 0, m = Math.round(70 * f.k); i < m; i++) { const h = hash(i), d = 15, x = frac(h * 5 - f.pos.x / d + f.t * 0.012), y = frac(h * 9 - f.pos.y / 6 + f.t * (0.006 + 0.014 * hash(i + 4))), z = frac(h * 13 - f.pos.z / d + 0.008 * f.t), w = (0.006 + 0.008 * hash(i + 7)) * sin(x * PI) * sin(z * PI); put('spark', f.pos.x + (x - 0.5) * d, f.pos.y + (y - 0.5) * 6, f.pos.z + (z - 0.5) * d, along(a2.set(sin(f.t * 0.6 + i), 0.6, cos(f.t * 0.5 + i))), w, w * 1.7, w, c, 1.6, 0, 0, i); } if (f.k > 0) airLife(f); }, // dust hanging in the air
    embers(t, c, f) { for (let i = 0; i < N(54); i++) { const h = hash(i), y = frac(h * 9 + f.t * (0.03 + 0.05 * hash(i + 4))), x = frac(h * 5 - f.pos.x / 26 + f.t * 0.03), z = frac(h * 13 - f.pos.z / 26 + 0.01 * f.t), w = (i % 4 ? 0.018 : 0.03) * sin(y * PI); put('spark', f.pos.x + (x - 0.5) * 26 + sin(f.t + i) * 0.4, f.pos.y + (y - 0.4) * 12, f.pos.z + (z - 0.5) * 26, along(a2.set(sin(f.t * 2 + i), 1, cos(f.t * 1.7 + i))), w, w * 2.6, w, i % 4 ? c : DUST, 2, 0, i % 4 ? 1 : 0, i); } },
  };
  // the body's marks are white and see-through, or the hero's colour (user, 1 Jan: no cyan, no lozenges)
  const UPRIGHT = new T.Quaternion(), DUST = paintPalette(0x9a9086), SOOT = paintPalette(0x4a4350),
    WHITE = inkOf([0xffffff, 0xe9e6e0, 0x8f8a94]), MIST = inkOf([0xf4f1ee, 0xc2bdbd, 0x6d6878]), pal = (c) => (c.isPal ? c : pals.get(c) || pals.set(c, paintPalette(c)).get(c));
  function inkOf([hot, hue, shade]) { return { isPal: true, hue: new T.Color(hue), shade: new T.Color(shade), hot: new T.Color(hot), pale: new T.Color(hue).lerp(new T.Color(hot), 0.5) }; } // a palette given as three colours
  let ids = 0;
  // kind: a name in DRAW; s: metres per unit; dur Infinity: until stop(); follow: a Vector3 to stay on (oy above it); dir: turns the shape's +Y (or +Z with face) along it; to: far end of zap and beam; of: object a comet follows
  function play(kind, pos, { s = 1, col = 0xffffff, dur = 0.5, turn = UPRIGHT, dir, face, ...o } = {}) {
    const f = { kind, pos: pos.clone(), q: dir ? (face ? facing(dir) : along(dir)).clone() : turn.clone(), s, pal: pal(col), t: 0, dur, id: ids = (ids + 1) % 97, seed: Math.random() * TAU, exists: true, ...o };
    f.stop = () => { f.dead = true; f.exists = false; }; live.push(f); return f;
  }
  // one particle of the game's own simulation, as a solid. ax: unit axis it is stretched along, or null
  function speck(name, x, y, z, ax, len, w, col, k, gone, glow, id, l0 = 0, l1 = 0, l2 = 0, l3 = 0) { if (ax) Q1.setFromUnitVectors(name === 'band' ? Zup : Yup, ax); else Q1.identity(); put(name, x, y, z, Q1, w, len, name === 'band' ? len : w, pal(col), k, gone, glow, id, l0, l1, l2, l3); }
  function tick(dt, camera) {
    j = n = 0; lamps.length = 0; eye.copy(camera.position); uAmb.value = amb(); uT.value += dt; for (const k in SOLID) SOLID[k].n = 0;
    for (let i = flashes.length - 1; i >= 0; i--) { const l = flashes[i]; if (l.t >= l.dur) { flashes.splice(i, 1); continue; } lamps.push({ p: l.p, c: l.c, r: l.r, k: l.k * (1 - l.t / l.dur) }); l.t += dt; }
    for (let i = live.length - 1; i >= 0; i--) {
      F = live[i]; F.t += dt; if (F.t >= F.dur || F.dead) { F.exists = false; live.splice(i, 1); continue; }
      if (F.follow) { F.pos.copy(F.follow); F.pos.y += F.oy || 0; }
      q.copy(F.q).invert().multiply(camera.quaternion); right.set(1, 0, 0).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q); ahead.set(0, 0, 1).applyQuaternion(q);
      DRAW[F.kind](F.dur === Infinity ? 0.5 : F.t / F.dur, F.pal, F);
    }
    if (n || geo.drawRange.count) { geo.setDrawRange(0, n); mesh.visible = n > 0; if (n) for (const a of [xyz, uv, ink, mark, idx]) { a.clearUpdateRanges(); a.addUpdateRange(0, a === idx ? n : j * a.itemSize); a.needsUpdate = true; } }
  }
  const order = [];
  function sortSmoke(S) { // both lists swap places: reading from the old one, writing far to near into the one the graphics card gets
    order.length = 0; for (let i = 0; i < S.n; i++) order.push(i); order.sort((a, b) => S.d[b] - S.d[a]);
    S.att.forEach((a, k) => { const w = a.itemSize, old = S.keep[k]; old.set(a.array.subarray(0, S.n * w)); order.forEach((from, to) => { for (let e = 0; e < w; e++) a.array[to * w + e] = old[from * w + e]; }); });
  }
  function flush() { if (SOLID.smoke.n > 1) sortSmoke(SOLID.smoke); for (const k in SOLID) { const S = SOLID[k]; S.m.count = S.n; S.m.visible = S.n > 0; if (S.n) for (const a of S.att) { a.clearUpdateRanges(); a.addUpdateRange(0, S.n * a.itemSize); a.needsUpdate = true; } } } // after every speck is in
  // the lights that matter most from here, strongest first. shortcut: they pass through walls (no shadow row), give them one if a wall ever glows on its far side
  function spill(eye, most) { for (const l of lamps) { const d = l.p.distanceTo(eye); l.w = l.k * l.r / (4 + d) * (d > l.r + 12 ? 0.15 : 1); } /* a far roof on fire never takes the slot of a hit at arm's length */ return lamps.sort((a, b) => b.w - a.w).slice(0, most); }
  return { play, tick, flush, speck, light, spill, inkOf, kinds: Object.keys(DRAW), solids: SOLID, get live() { return live.length; } };
}
