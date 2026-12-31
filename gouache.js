// Gouache: the user's painterly shader (Gouache-kit, 31 Dec 2026), cut down to what SUNBURNT draws.
// The kit's brushes, pigment, face mask and raised strokes are unchanged; the light is the game's own (paintShade, PAINT_GLSL in index.html).
import * as T from 'three';

// the Courier preset at full strength, with a slim edge light and raised strokes that are tall but short (PAINT_DEF)
const STYLE = { broad: .71, detail: .12, angle: 32, scatter: .9, stretch: 1, jitter: .49, coverage: 1, relief: .32, bands: 3, softness: .18, cel: .93, rimBrush: .85, ink: .34, portrait: 1, planes: 1, warmth: 1 };
const ALPHA = .86, MOST = 1.2;
// what GRÁFICOS can change while playing: raised strokes (height, length, amount), brush size, brush texture, colour variation, edge light width
export const PAINT_DEF = { lift: 2, reach: .5, amount: .59, scale: 1.98, impasto: .54, chroma: .96, rimWidth: .2 };
const U = Object.fromEntries(Object.entries(PAINT_DEF).map(([k, v]) => ['k_' + k, { value: v }]));
export const setPaint = (k, v) => { U['k_' + k].value = v; };

let atlas, strokeKeys;
// Stamp dry brushes into a seamless RGBA tile. Channels store aligned paint,
// scattered paint, short rough dabs, and broad underpainting. Shared across materials.
function brushes(){
  if(atlas) return atlas;
  let seed=7121;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const data=new Uint8Array(512*512*4).fill(127);
  // A second tile stores a stable random key for the stamp touching each texel.
  // Overdraw and dry-brush gaps match the pigment tile exactly.
  const keys=new Uint8Array(data.length).fill(127);
  for(let ch=0;ch<4;ch++){
    for(let k=0;k<(ch===3?175:ch===2?62:1000);k++){
      const x=rand()*512,y=rand()*512,a=(rand()-.5)*[.08,2.9,3.14,1.55][ch];
      const c=Math.cos(a),s=Math.sin(a),w=(.35+rand())*(ch===3?38:ch===2?13:15),h=w*(1+rand()*(ch===3?1.22:ch===2?1.4:2.3));
      const key=1+(Math.imul(k+117*ch+1,0x9e3779b1)>>>16)%254;
      const ink=ch===2?(rand()>.28?249:7):rand()*222+16,bend=rand()-.5;
      for(let i=-Math.floor(w);i<=w;i++){
        const u=i/w, end=h*(1-(ch===2?.04:.25)*u*u+u*bend*(ch===2?.32:1)),tone=ink+rand()*(ch===3?3:17)-2;
        const start=-end+rand()*h*(ch===2?.08:.24);
        const stop=end-rand()*h*(ch===2?.39:.21);
        for(let j=start;j<stop;j+=.63){
          const dx=i+.08*j*j/h;
          const p=(((Math.floor(x+c*dx-s*j)&511)+512*(Math.floor(y+s*dx+c*j)&511))*4)+ch;
          if(ch===3||rand()>.008+.11*Math.pow(Math.abs(u),8)){keys[p]=key;data[p]=ch===2?Math.min(255,Math.max(0,127+(tone-127)*Math.min(1,(stop-j)/(.31*h)))):tone;}
        }
      }
    }
  }

  atlas=new T.DataTexture(data,512,512);
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping;
  atlas.magFilter=T.LinearFilter;
  atlas.minFilter=T.LinearMipmapLinearFilter;
  atlas.generateMipmaps=true;
  atlas.needsUpdate=true;
  strokeKeys=new T.DataTexture(keys,512,512);
  strokeKeys.wrapS=strokeKeys.wrapT=T.RepeatWrapping;
  strokeKeys.magFilter=T.LinearFilter;
  strokeKeys.minFilter=T.LinearMipmapLinearFilter;
  strokeKeys.generateMipmaps=true;
  strokeKeys.needsUpdate=true;
  return atlas;
}
const portraitGLSL=`
uniform mat4 portraitFrame;
uniform float portraitBound;
float ellipseAt(vec2 p,vec2 at,vec2 size){
  vec2 uv=(p-at)/size;
  return dot(uv,uv);
}
`;
const portraitZones=`
  vec3 fp=(portraitFrame*vec4(paintPos,1.)).xyz;
  vec2 f=vec2(abs(fp.x),fp.y);
  float faceZone=0.,keep=0.,socket=0.,cheek=0.,nosePlane=0.,lip=0.;
  float faceBlend=0.,facePaint=0.;
  vec3 cleanBase=diffuseColor.rgb;
  if(portraitBound>.5){
    float shape=ellipseAt(f,vec2(0.,-.36),vec2(2.46,3.69));
    faceZone=(1.-smoothstep(.78,1.13,shape))*(1.-smoothstep(1.14,1.96,abs(fp.z)));
    vec2 lid=vec2(f.x,f.y-.11*(f.x-1.));
    float eye=1.-smoothstep(.66,1.42,ellipseAt(lid,vec2(1.,.015),vec2(.79,.455)));
    float brow=1.-smoothstep(.51,1.42,ellipseAt(lid,vec2(1.,.625),vec2(.93,.35)));
    lip=1.-smoothstep(.58,1.5,ellipseAt(f,vec2(0.,-2.),vec2(1.03,.43)));
    float nostril=1.-smoothstep(.48,1.3,ellipseAt(f,vec2(0.,-1.14),vec2(.52,.34)));
    nosePlane=1.-smoothstep(.13,.4,f.x+.045*f.y);
    nosePlane*=smoothstep(-1.27,-1.,f.y)*(1.-smoothstep(.09,.64,f.y));
    socket=1.-smoothstep(.23,1.42,ellipseAt(lid,vec2(1.,.13),vec2(.91,.62)));
    cheek=1.-smoothstep(.08,1.3,ellipseAt(vec2(f.x,f.y-.34*(f.x-1.2)),vec2(1.3,-.84),vec2(.95,.68)));
    keep=max(max(eye,brow),max(lip,max(nostril,.65*nosePlane)));
    faceBlend=faceZone*g_portrait;
    facePaint=faceBlend*(1.-keep);
  }
`;
const portraitColor=`
  if(faceBlend>0.) {
    // Leave texture art on the original mesh intact, then lay down directional marks.
    diffuseColor.rgb=mix(diffuseColor.rgb,cleanBase,faceBlend*(.8+.2*keep));
    float side=f.y-.52*(f.x-1.12);
    vec2 cheekUV=vec2(f.x,side)*vec2(.134,.34);
    vec4 marks=texture2D(paintAtlas,cheekUV.yx);
    float plane=smoothstep(-1.22,-1.12,side+.125*(marks.r-.5));
    float wipe=(marks.a-.5)*.56+(marks.r-.5)*.36;
    float upper=smoothstep(.14,.27,f.x)*(1.-smoothstep(1.59,2.,f.x));
    float planeLift=cheek*(plane-.53)*.37+wipe*(.21+cheek*.65)+.16*nosePlane
                    -.20*socket-.26*upper*smoothstep(-1.27,-1.14,f.y)*(1.-smoothstep(-1.13,-.63,f.y))*(1.-plane);
    vec3 flush=vec3(.17,-.128,-.074)*cheek+vec3(-.11,-.175,.05)*socket;
    diffuseColor.rgb*=max(vec3(.12),vec3(1.)+facePaint*(vec3(planeLift*g_planes)+flush*g_warmth));
  }
`;


const paper=`
varying vec3 paintPos,paintNormal;
uniform sampler2D paintAtlas, paintKeys;
${portraitGLSL}
uniform float g_scale, k_scale, k_impasto, k_chroma, k_rimWidth;
${Object.entries(STYLE).map(([k, v]) => `const float g_${k} = ${v.toFixed(4)};`).join('\n')}
vec4 strokes(vec2 p,out vec3 key){
  float a=radians(g_angle);
  vec2 uv=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
  uv.y/=max(.05,g_stretch);
  vec4 b=texture2D(paintAtlas,uv);
  vec4 d=texture2D(paintAtlas,uv*3.73+vec2(.22,.37));
  vec4 ids=texture2D(paintKeys,uv);
  float wash=b.a;
  float dab=mix(b.r,b.g,g_scatter);
  float dry=mix(d.r,d.g,g_scatter);
  // A few smaller strokes break the boundary of the larger mass.
  float accent=smoothstep(.23,.39,abs(dab-.5));
  float under=mix(wash,dab,accent*.32);
  // Keep three correlated signals for the pigment, normal tilt and rim.
  float mark=mix(ids.r,ids.g,g_scatter);
  float keyMass=mix(mark,mix(ids.a,mark,accent*.32),g_broad);
  key=vec3(keyMass,mix(dab,wash,g_broad),mix(mark,ids.b,abs(b.b-.5)*1.75));
  return vec4(mix(dab,under,g_broad),mix(.5,dry,g_detail),b.b,wash);
}
float paintedNoise, rimMark, silhouette, softenSkin, eyeGuard;
vec3 paintKey;

// A view-space tangent offset that rotates and deforms with the object.
// Match position differentials before and after skinning. The shorter
// projection of each stamp stays aligned when the camera orbits.
vec3 strokeTilt(vec3 v,vec3 n) {
  vec3 ax=dFdx(paintPos),ay=dFdy(paintPos);
  vec3 bx=-dFdx(vViewPosition),by=-dFdy(vViewPosition);
  vec3 area=cross(ax,ay);
  float inv=1./max(dot(area,area),1.e-28);
  vec3 t=(bx*dot(cross(ay,area),v)+by*dot(cross(area,ax),v))*inv;
  t-=n*dot(n,t);
  return t*min(1.e5,length(v)/max(1.e-9,length(t)));
}
// the game's key light in soft steps cut by the brush: 0 shadow, 1 lit
float gouBand(float nl) {
  float x = clamp((nl + .09) / 1.09 + paintedNoise * .22, 0., 1.), n = g_bands - 1., w = g_softness * .49;
  float band = (floor(x * n) + smoothstep(.5 - w, .5 + w, fract(x * n))) / n;
  return mix(max(nl, 0.), band, g_cel * (1. - softenSkin * .66 - eyeGuard * .26));
}
// an edge light broken by the brush: scumbled wash, body and tips
float gouRim(vec3 N, vec3 V, vec3 D) {
  float nl = dot(N, D), gate = smoothstep(-.21, .68, nl) * mix(.46, 1., smoothstep(.05, .87, abs(nl)));
  float q = (1. - silhouette) / k_rimWidth, brush = mix(q, max(dot(V, N), 0.) / k_rimWidth, g_rimBrush * .61) - rimMark * .97;
  float wash = 1. - smoothstep(.53, 1.3, brush), body = 1. - smoothstep(.69, .82, brush), tip = 1. - smoothstep(.19, .30, brush);
  float dab = (.145 * wash + .58 * body + .49 * tip) * mix(.085, 1.19, smoothstep(-.41, .085, rimMark + .07 * wash));
  return gate * mix(1. - smoothstep(.12, 1., q), dab, g_rimBrush) * (1. - .48 * softenSkin - .48 * eyeGuard);
}
vec3 gouInk(vec3 c) { return mix(c, vec3(.016, .007, .016), smoothstep(.84, .94, silhouette + rimMark * .105) * smoothstep(-.32, .12, .14 - rimMark) * g_ink * (1. - .96 * softenSkin)); }
`;
const surface=`
  ${portraitZones}
  vec3 q=paintPos/max(.001,(g_scale*k_scale))+vec3(0.);
  vec3 weights=pow(abs(normalize(paintNormal)),vec3(6.));
  weights/=max(dot(weights,vec3(1.)),.0001);
  vec4 brush;
  {
    vec3 kx,ky,kz;
    vec4 bx=strokes(q.zy+vec2(.517,.263),kx),by=strokes(q.xz+vec2(.238,.751),ky),bz=strokes(q.xy,kz);
    brush=weights.x*bx+weights.y*by+weights.z*bz;
    paintKey=weights.x*kx+weights.y*ky+weights.z*kz;
  }
  float mask=smoothstep(.94-g_coverage,1.0-g_coverage,mix(brush.z,brush.w,g_broad));
  vec4 b=(brush-.5)*mask;
  float stroke=b.z*2.*k_impasto;
  b.x+=stroke*.24;
  paintedNoise=(b.x+.32*b.y+.17*b.z*g_detail)*g_relief*3.;
  softenSkin=faceBlend;eyeGuard=faceBlend*keep;
  float paintWeight=1.-faceBlend*(.84+.16*keep);
  paintedNoise*=paintWeight;
  vec3 brushEye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  silhouette=1.-clamp(dot(normal,brushEye),0.,1.);
  paintKey=mix(vec3(.5),paintKey,mask);
  vec3 bias=paintKey-.5;
  vec3 tilt=strokeTilt(vec3(bias.x,bias.y,bias.z)+vec3(b.y,-b.y,b.z)*.36,normal);
  normal=normalize(normal+tilt*g_relief*.89*paintWeight);
  rimMark=clamp(1.08*bias.x+.82*bias.z+.58*b.x+.83*b.y+.5*b.z,-.85,.85)*paintWeight;
  // Split warm and cool pigments across strokes, with opaque bristle tips.
  float hue=(b.w*.71+b.x*.54+stroke*.26)*k_chroma;
  diffuseColor.rgb*=exp2(hue*vec3(-1.3,.45,1.6));
  diffuseColor.rgb+=max(stroke,0.)*(.24*diffuseColor.rgb+vec3(.042,.067,.098));
  diffuseColor.rgb*=max(vec3(.12),1.+g_jitter*(vec3(1.26,1.42,1.68)*(b.x+.68*b.y)+b.z*vec3(.65,.12,-.52)*g_detail+b.w*vec3(.36,.08,-.21)));
  ${portraitColor}
`;


// what paintMat needs: uniforms for one model, and the two shader edits that lay the paint down before the game lights it
export function gouache() {
  brushes();
  const u = { ...U, paintAtlas: { value: atlas }, paintKeys: { value: strokeKeys }, g_scale: { value: 1 }, portraitFrame: { value: new T.Matrix4() }, portraitBound: { value: 0 } };
  return { u, vertex: (s) => 'varying vec3 paintPos,paintNormal;\n' + s.replace('#include <begin_vertex>', '#include <begin_vertex>\npaintPos=position; paintNormal=normal;'),
    pars: paper, fragment: (s) => s.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + surface) };
}
const box = (g) => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.getSize(new T.Vector3()).length(); };
// strokes sized to the model; face: left eye, right eye, mouth in the mesh's rest pose (9 numbers), which keeps the paint off the features
export function fitPaint(mesh, face) {
  const u = mesh.material.gou; if (!u) return; u.g_scale.value = box(mesh.geometry) / 3.8; if (!face) return;
  const [a, b, m] = [0, 3, 6].map((i) => new T.Vector3().fromArray(face, i)), c = a.clone().lerp(b, .5), x = b.clone().sub(a), half = x.length() / 2; x.normalize();
  const y = c.clone().sub(m); y.addScaledVector(x, -y.dot(x)); const h = y.length() / 2; y.normalize(); const z = x.clone().cross(y);
  u.portraitFrame.value.makeBasis(x.multiplyScalar(half), y.multiplyScalar(h), z.multiplyScalar(half)).setPosition(c).invert(); u.portraitBound.value = 1;
}

function ribbonMaterial(source){
  const mat=new T.MeshLambertMaterial();
  mat.copy(source);
  mat.name='Raised paint • '+source.name;
  mat.side=T.DoubleSide;
  mat.normalMap=null;
  mat.flatShading=false;
  mat.depthWrite=false;
  mat.transparent=true;
  mat.forceSinglePass=true;
  mat.defines=source.defines; mat.onBeforeRender=(r,s,c,g)=>{mat.opacity=source.opacity;g.setDrawRange(0,Math.round(g.index.count/18*Math.min(1,U.k_amount.value/MOST))*18)}; // 18 indices a stroke
  mat.color=source.color;
  mat.emissive=source.emissive;
  mat.customProgramCacheKey=()=>'ribbon'+source.customProgramCacheKey();
  mat.onBeforeCompile=shader=>{
    // Reuse pigment, procedural stripe boundaries, shadow and rim uniforms.
    source.onBeforeCompile(shader);
    const vary='varying vec4 bristle; varying float graze;\n';
    shader.vertexShader=vary+`
      attribute vec4 sweep;
      attribute vec4 brushCorner;
      uniform float k_lift,k_reach;
      const float g_angle=${STYLE.angle.toFixed(1)},g_scatter=${STYLE.scatter.toFixed(3)};
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bristle=brushCorner;
      float u=bristle.x, side=bristle.y;
      float salt=bristle.z;
      float seam=bristle.w;
      vec3 N=normalize(normal);
      vec3 A=normalize(sweep.xyz);
      vec3 B=cross(N,A);
      float a=(radians(g_angle)+(salt-.5)*g_scatter*3.7)*mix(1.,.08,seam);
      vec3 axis=cos(a)*A+sin(a)*B;
      vec3 crossAxis=cross(N,axis);
      float bend=fract(salt*37.3)-.5;
      float width=mix(.095,.235,fract(salt*71.1))*mix(1.,.28,seam);
      float thickness=width*(.69+.35*sin(3.14159*u)-.32*u);
      float along=(u-.09+side*bend*.11)*k_reach;
      float lateral=(side*thickness+bend*u*u*mix(.33,.05,seam))*k_reach;
      float rise=mix(.095,.237,fract(salt*21.2))*(1.+1.25*seam);
      float h=rise*(sin(2.13*u)-.24+side*.53)*k_lift;
      vec3 drift=sweep.w*(axis*along+crossAxis*lateral);
      transformed+=drift+sweep.w*h*N;
    `).replace('paintPos=position;', 'paintPos=position+drift*mix(.34,.01,seam);')
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 toward=isOrthographic?vec3(0.,0.,1.):normalize(-mvPosition.xyz);
        float facing=dot(normalize(transformedNormal),toward);
        graze=1.-smoothstep(.13,.54,abs(facing));
      `);
    shader.fragmentShader=vary+`const float edgeAlpha=${ALPHA.toFixed(3)};\n`+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        // Both sides share the source surface normal, even on a turned tip.
        normal=normalize(vNormal);
      `)
      .replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        vec2 st=bristle.xy;
        float strand=floor(st.y*6.);
        float fiber=fract(strand*.618+bristle.z*47.39+strand*strand*.188);
        float tipEnd=1.-.19*fiber;
        float taper=1.-smoothstep(tipEnd-.11,tipEnd,st.x);
        float roots=smoothstep(.01,.16,st.x);
        float dry=1.-smoothstep(.75,.99,abs(st.y)+.12*fiber);
        float opacityEdge=dry*roots*taper*graze*edgeAlpha*g_coverage*(.59+.41*fract(bristle.z*15.7));
        if(portraitBound>.5){
          vec3 localFace=(portraitFrame*vec4(paintPos,1.)).xyz;
          opacityEdge*=1.-g_portrait*(1.-smoothstep(.73,1.16,ellipseAt(localFace.xy,vec2(0.,-.36),vec2(2.47,3.69))))*(1.-smoothstep(1.14,1.96,abs(localFace.z)));
        }
        if(opacityEdge<.015)discard;
        diffuseColor.a*=opacityEdge;
      `)
      .replace('#include <lights_lambert_fragment>',`
        diffuseColor.rgb*=mix(.62,1.44,fract(bristle.z*25.2));
        #include <lights_lambert_fragment>
      `);
  };
  return mat;
}

const comp = (a, v, j) => a[['getX', 'getY', 'getZ', 'getW'][j]](v); // interleaved attributes (Mauricio's file) have no getComponent
function makeRibbons(mesh,first,end,count,extent,random,keep){
  const src=mesh.geometry,attrs=src.attributes,pos=attrs.position;
  const idx=i=>src.index?src.index.getX(i):i;
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),face=a.clone();
  const areas=[],triangles=[];
  let area=0;
  for(let i=first;i+2<end;i+=3){
    a.fromBufferAttribute(pos,idx(i));b.fromBufferAttribute(pos,idx(i+1));c.fromBufferAttribute(pos,idx(i+2));
    const size=face.crossVectors(b.sub(a),c.sub(a)).length();
    if(size>0){areas.push(area+=size);triangles.push(i)}
  }
  if(!area)return;
  const output=new T.BufferGeometry(),indices=[],verts=[],normals=[],sweeps=[],corners=[];
  const copy=Object.keys(attrs).filter(k=>/^(uv[0-3]?|color)$/.test(k));
  const extra=Object.fromEntries(copy.map(k=>[k,[]]));
  const skinned=mesh.isSkinnedMesh&&attrs.skinWeight&&attrs.skinIndex;
  const bones=[],weights=[];
  const vec=new T.Vector3(),axis=new T.Vector3();
  const N=new T.Vector3(),P=N.clone();
  const steps=3;
  for(let i=0;i<count;i++){
    let lo=0,hi=areas.length-1,target=random()*area;
    while(lo<hi){const mid=(lo+hi)>>1;if(areas[mid]<target)lo=mid+1;else hi=mid}
    const f=triangles[lo],vi=[idx(f),idx(f+1),idx(f+2)];
    const r=Math.sqrt(random()),s=random(),w=[1-r,r*(1-s),r*s],seam=0;
    P.set(0,0,0);N.set(0,0,0);
    vi.forEach((v,j)=>{
      P.addScaledVector(vec.fromBufferAttribute(pos,v),w[j]);
      N.addScaledVector(vec.fromBufferAttribute(attrs.normal,v),w[j]);
    });
    N.normalize();
    if(keep&&!keep(P))continue;
    axis.set(0,1,0);
    if(Math.abs(N.y)>.94)axis.set(1,0,0);
    axis.addScaledVector(N,-axis.dot(N)).normalize();
    if(random()<.5)axis.negate();
    const salt=random(),len=extent*(.018+.052*random()**1.5);
    const root=verts.length/3;
    let influences;
    if(skinned){
      const sums=new Map();
      vi.forEach((v,k)=>{
        for(let j=0;j<4;j++){
          const bone=comp(attrs.skinIndex,v,j);
          sums.set(bone,(sums.get(bone)||0)+w[k]*comp(attrs.skinWeight,v,j));
        }
      });
      influences=[...sums].sort((x,y)=>y[1]-x[1]).slice(0,4);
      const total=influences.reduce((n,v)=>n+v[1],0)||1;
      influences.forEach(pair=>pair[1]/=total);
      while(influences.length<4)influences.push([0,0]);
    }
    for(let j=0;j<=steps;j++){
      for(const side of [-1,1]){
        verts.push(P.x,P.y,P.z);normals.push(N.x,N.y,N.z);
        sweeps.push(axis.x,axis.y,axis.z,len);corners.push(j/steps,side,salt,seam);
        for(const key of copy){
          const attr=attrs[key];
          for(let ch=0;ch<attr.itemSize;ch++)extra[key].push(vi.reduce((sum,v,k)=>sum+w[k]*comp(attr,v,ch),0));
        }
        if(skinned)for(const [bone,weight] of influences){bones.push(bone);weights.push(weight)}
      }
      if(j<steps){const v=root+j*2;indices.push(v,v+1,v+2,v+2,v+1,v+3)}
    }
  }
  const set=(name,values,size)=>output.setAttribute(name,new T.Float32BufferAttribute(values,size));
  set('position',verts,3);set('normal',normals,3);set('sweep',sweeps,4);set('brushCorner',corners,4);
  for(const k of copy)set(k,extra[k],attrs[k].itemSize);
  if(skinned){
    set('skinWeight',weights,4);
    output.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
  }
  output.setIndex(indices);
  output.computeBoundingSphere();output.boundingSphere.radius+=extent*.3;
  return output;
}

// raised strokes on one mesh: one extra draw, returned as a child of it. keep(x, y, z, bone weights) can refuse a root (hair, for one)
export function raise(mesh, count, keep) {
  let seed = 37531; const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296), src = mesh.geometry;
  const g = makeRibbons(mesh, 0, src.index?.count ?? src.attributes.position.count, Math.round(count * MOST), box(src), rand, keep); if (!g) return null;
  const m = ribbonMaterial(mesh.material), r = mesh.isSkinnedMesh ? new T.SkinnedMesh(g, m) : new T.Mesh(g, m); r.userData.gou = true; r.receiveShadow = mesh.receiveShadow; r.raycast = () => {};
  if (mesh.isSkinnedMesh) { r.bindMode = mesh.bindMode; r.bind(mesh.skeleton, mesh.bindMatrix); r.frustumCulled = false; }
  mesh.add(r); return r;
}
