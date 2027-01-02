// Gouache | Three.js r160, WebGLRenderer
import * as T from 'three';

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
export function disposeBrushes(){atlas?.dispose();strokeKeys?.dispose();atlas=strokeKeys=null}

export const defaults=Object.freeze({
  dotSize:0,dotAmount:0,faceDots:0,scratches:0,chips:0,shadowHue:0,fadeDistance:0,modelScale:0,hair:0,metal:0,steps:0,edgeRoughness:0,warmLine:0,
  impasto:.15, chroma:.32, broad:.72, detail:.23, scale:1, angle:0, scatter:.4, stretch:1, jitter:.34, coverage:1,
  relief:.24, wet:.1, bands:4, softness:.18, cel:.82, rim:.18, rimWidth:.36, rimBrush:.85, ink:0, pass:0,
  portrait:1, planes:1, warmth:1, seed:0, brick:0, wear:.4, stripe:0, mapping:0
});

// Normalized coordinates from three face landmarks, attached to the rest mesh.
const portraitGLSL=`
uniform mat4 portraitFrame;
uniform float portraitBound;
float ellipseAt(vec2 p,vec2 at,vec2 size){
  vec2 uv=(p-at)/size;
  return dot(uv,uv);
}
`;
const portraitZones=`
  vec2 f=vec2(0.);
  float faceZone=0.,keep=0.,socket=0.,cheek=0.,nosePlane=0.,lip=0.;
  float faceBlend=0.,facePaint=0.;
  vec3 cleanBase=diffuseColor.rgb;
  if(portraitBound>.5 && g_portrait>0.){
    vec3 fp=(portraitFrame*vec4(paintPos,1.)).xyz;
    f=vec2(abs(fp.x),fp.y);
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
    vec2 cheekUV=vec2(f.x,side)*vec2(.134,.34)+vec2(.24,.63)*g_seed;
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



// Shared print screen. Units are metres. One set of masks after accumulating lamps.
const airGLSL=`#ifdef G_VOLUME
uniform vec4 uLampD[12]; // view direction and cosine of outer half angle, -1 for omni
uniform float uHaze;
uniform sampler2D uRayAtlas;
uniform float uRayDots,uRayPitch,uRayCuts,uRayBrush;
float rayNoise(vec2 id){
  vec3 a=fract(id.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
// Each mark has a stable dropout threshold. Keep surviving marks at full
// contrast except for a narrow transition, without rescaling the grid.
float retainMark(float density,float rank){
  return smoothstep(-.065,.065,density-mix(.065,.935,rank));
}
// A few slanted islands of ink, with a broken edge on each cluster.
float airStamps(vec2 p,float px,float tone,float density){
  vec2 span=vec2(8.,9.), block=floor(p/span);
  float k=rayNoise(block+6.54);
  vec2 q=mod(p,span)-.5*span;
  q.x+=q.y*(k-.46)*.19;
  vec2 cell=floor(q+.5);
  float ink=rayNoise(block*23.+cell);
  float edge=max(abs(cell.x),abs(cell.y))*.31+.175*ink;
  float weight=(1.-smoothstep(.65,1.14,edge))*smoothstep(.16,.41,k);
  float rad=weight*(.26+.12*ink)*(.76+.35*tone);
  vec2 corner=abs(fract(q+.5)-.5);
  float d=max(corner.x,corner.y);
  float aa=clamp(.61*px,.014,.29);
  float stamp=(1.-smoothstep(rad-aa,rad+aa,d))*smoothstep(0.,aa,rad);
  stamp*=retainMark(density,fract(ink*7.57+k));
  return stamp*(1.-smoothstep(.2,.43,px))*mix(-.79,1.68,step(.53,k));
}
#ifndef G_PHONE
float airCuts(vec2 p,float px,float density){
  vec2 block=floor(p);
  float k=rayNoise(block+2.);
  vec2 uv=fract(p)-.5;
  if(k<.29)uv=uv.yx;
  uv.x+=.13*uv.y*uv.y+(k-.46)*.69*uv.y;
  float lane=floor(uv.x*11.);
  float r=rayNoise(block+vec2(lane,13.2));
  float width=abs(fract(uv.x*11.)-.5);
  float lengthMask=1.-smoothstep(.19+r*.14,.25+r*.16,abs(uv.y+(r-.5)*.14));
  float strokes=(1.-smoothstep(.072,.16+min(.24,px*7.),width))*lengthMask;
  return strokes*retainMark(density,r)*step(abs(lane+.5),1.61)*step(.35,abs(k-.53))*(1.-smoothstep(.022,.071,px));
}
#endif
uniform float uRayBars,uRayLength,uRayTilt;
// A fan of parallel-sided strips. A diagonal chisel cut gives way to
// successively smaller square stamps in the same strip coordinates.
vec2 rayStrips(vec2 plane,float pixel,float pitch,float seed,float density){
  float slant=tan(radians(clamp(uRayTilt,-36.,36.)));
  float y=plane.y;
  float fan=.72+.27*max(0.,y);
  float lane=(plane.x-slant*(y-1.35))/(.22*fan)+seed*19.32;
  float column=floor(lane);
  float k=rayNoise(vec2(column,seed+.75));
  float h=rayNoise(vec2(seed+8.,column));
  float period=(2.02+.86*k)*max(.1,uRayLength);
  float offset=.16+.84*h+.47*k;
  float phase=(y-offset)/period;
  float id=floor(phase);
  float r=rayNoise(vec2(column+seed,id+2.));
  float x=(fract(lane)-.5)*.22*fan;
  float width=min(.095*fan,.030+.061*k);
  float aa=max(pixel*.85,.0006);
  float side=1.-smoothstep(width-aa,width+aa,abs(x));
  float lengthM=(.54+.29*r)*period;
  float along=fract(phase)*period-x*(.48+.57*h);
  float start=smoothstep(.064-aa,.064+aa,along);
  float t=along/max(.05,lengthM);
  float body=1.-smoothstep(.40+.09*h,.69,t);
  float tip=1.-smoothstep(.71,1.,t);
  float cellPitch=min(pitch,width*.91);
  vec2 grid=vec2(x,along+.26*x)/cellPitch;
  vec2 cell=floor(grid+.5);
  float jitter=rayNoise(cell+vec2(column,seed));
  float rad=(.35+.07*jitter)*tip;
  float fw=clamp(pixel*.6/cellPitch,.018,.34);
  vec2 f=abs(fract(grid+.5)-.5);
  float d=max(f.x,f.y);
  float stamp=(1.-smoothstep(rad-fw,rad+fw,d))*smoothstep(0.,fw,rad);
  float resolve=1.-smoothstep(.21,.42,pixel/cellPitch);
  float halftone=mix(.26*tip*density,stamp*1.87*retainMark(density,jitter),resolve)*min(uRayDots,1.4);
  float ink=side*start*mix(halftone,1.,body);
  float strength=uRayBars*(.48+.73*h)*smoothstep(.04,.27,k)*(1.-smoothstep(.35,.8,pixel/width));
  strength*=retainMark(density,fract(r*5.31+h));
  return vec2(ink*strength,side*start*body*min(strength,1.));
}

uniform float uRayArcs;
#ifndef G_PHONE
// Broken rings on the near wall of a beam. Restrict each set to part of a flank.
float arcCuts(vec2 plane,float slope,float pixel,float seed,float density){
  float y=plane.y;
  float radius=max(.025,y*slope);
  float u=plane.x/radius;
  float curve=y-.37*radius*sqrt(max(0.,1.-u*u));
  float row=floor(curve/.89+seed*.73);
  float k=rayNoise(vec2(row,seed));
  float side=mod(row,2.)<1.?-1.:1.;
  float at=u*side;
  float sector=smoothstep(.02,.20,at+.31*k)*(1.-smoothstep(.78,.99,at));
  float stripe=fract(curve/.89+seed*.73)-.29-.39*k;
  float sep=.032+.011*k;
  float lane=floor(stripe/sep+.5);
  float stroke=abs(stripe/sep-lane);
  float aa=clamp(.63*pixel/sep,.018,.43);
  float slice=rayNoise(vec2(lane,row));
  float ends=smoothstep(.08,.19,at+.32*k+.22*slice)*retainMark(density,fract(slice+k));
  return (1.-smoothstep(.16-aa,.19+aa,stroke))*step(abs(lane),1.5+step(.62,k))*
      sector*ends*smoothstep(.27,.56,y)*(1.-smoothstep(.011,.03,pixel));
}

#endif
vec3 beamPatch(vec2 plane,float pixel,float power,vec3 lamp,float seed,float slope,float density){
  vec2 p=plane+vec2(3.615,5.813)*seed;
  vec2 uv=p*vec2(.53,.32);
  vec4 dab=textureLod(uRayAtlas,uv,max(0.,log2(pixel*252.)))-.5;
  float broad=dab.a*.76+dab.r*.36;
  float streak=dab.g*.37+dab.b*.26;
  float textureInk=clamp(1.+uRayBrush*(broad+streak),.23,2.);
  float pitch=max(.001,uRayPitch);
  float dots=airStamps(p/pitch,pixel/pitch,dab.a+.5,density)*uRayDots;
  vec2 bars=rayStrips(plane,pixel,pitch,seed,density);
  dots*=1.-.82*bars.y;
  float arc=0.,cut=0.;
  #ifndef G_PHONE
    cut=airCuts(p/.54,pixel/.54,density)*uRayCuts;
    arc=arcCuts(plane,slope,pixel,seed,density)*uRayArcs;
  #endif
  float body=power*textureInk*max(.09,1.+min(dots,0.));
  vec3 hot=mix(lamp,vec3(max(lamp.r,max(lamp.g,lamp.b))),.19);
  return lamp*body+hot*power*(max(0.,dots)+cut*1.95+bars.x+arc*3.9);
}

vec3 paintShaft(vec3 q,vec3 dir,vec4 beam,float pixel,float power,vec3 lamp,float seed,float density){
  float slope=beam.w>0.?sqrt(max(.0,1.-beam.w*beam.w))/max(.1,beam.w):.77;
  if(uRayBrush+uRayCuts+uRayDots+uRayBars+uRayArcs<=0.)return lamp*power;
  // Use axes fixed to the light, in world space. Projection stays independent of screen roll.
  vec3 axis=beam.w<0.?vec3(0.,-1.,0.):normalize(beam.xyz*mat3(viewMatrix));
  vec3 side=normalize(cross(axis,abs(axis.z)<.95?vec3(0.,0.,1.):vec3(1.,0.,0.)));
  vec3 depth=cross(side,axis);
  vec3 w=q*mat3(viewMatrix),eye=dir*mat3(viewMatrix);
  vec3 wt=pow(abs(vec3(dot(eye,depth),dot(eye,side),dot(eye,axis))),vec3(8.));
  wt/=max(.0001,wt.x+wt.y+wt.z);
  vec3 local=vec3(dot(w,side),dot(w,axis),dot(w,depth));
  vec3 paint=vec3(0.);
  if(wt.x>.004)paint+=wt.x*beamPatch(local.xy,pixel,power,lamp,seed,slope,density);
  if(wt.y>.004)paint+=wt.y*beamPatch(local.zy,pixel,power,lamp,seed+7.,slope,density);
  if(wt.z>.004)paint+=wt.z*beamPatch(local.xz,pixel,power,lamp,seed+13.,slope,density);
  return paint;
}
float coneWeight(vec3 ray,vec4 beam){
  if(beam.w<0.)return 1.;
  float a=dot(ray,beam.xyz)*inversesqrt(max(dot(ray,ray),1.e-7));
  return smoothstep(beam.w,mix(beam.w,1.,.54),a);
}
// Clip the camera ray by range, the forward half-space and the cone sides.
// s measures signed distance along the camera ray from its closest approach.
vec3 paintAir(vec3 viewPoint,float protect){
  if(uHaze<=0.||uLampN==0)return vec3(0.);
  float stopAt=length(viewPoint);
  vec3 dir=viewPoint/max(.00001,stopAt),scatter=vec3(0.);
  float pixel=max(.000001,length(fwidth(dir))*.60);
  #ifdef G_PHONE
    const int samplesAir=3;
  #else
    const int samplesAir=6;
  #endif
  for(int i=0;i<12;i++){
    if(i>=uLampN)break;
    vec4 src=uLampP[i],beam=uLampD[i];
    float along=dot(src.xyz,dir);
    vec3 offset=dir*along-src.xyz;
    float delta=src.w*src.w-dot(offset,offset);
    if(delta<=0.||src.w<=0.)continue;
    float limit=sqrt(delta);
    float lo=max(-along,-limit),hi=min(stopAt-along,limit);
    if(hi<=lo)continue;
    if(beam.w>=0.){
      float dv=dot(dir,beam.xyz),ov=dot(offset,beam.xyz),c2=beam.w*beam.w;
      if(dv>.000001)lo=max(lo,-ov/dv);
      else if(dv<-.000001)hi=min(hi,-ov/dv);
      else if(ov<=0.)continue;
      float A=dv*dv-c2,B=dv*ov,C=ov*ov-c2*dot(offset,offset);
      float disc=B*B-A*C;
      if(abs(A)<.000001){
        if(abs(B)<.000001){if(C<0.)continue;}
        else if(B>0.)lo=max(lo,-.5*C/B);
        else hi=min(hi,-.5*C/B);
      }else if(disc>0.){
        float mid=-B/A,span=sqrt(disc)/abs(A);
        if(A<0.){lo=max(lo,mid-span);hi=min(hi,mid+span);}
        else if(dv>0.)lo=max(lo,mid+span);
        else hi=min(hi,mid-span);
      }else if(A<0.)continue;
    }
    if(hi<=lo)continue;
    float stride=(hi-lo)/float(samplesAir),v=0.,center=0.,travel=0.;
    for(int j=0;j<samplesAir;j++){
      vec3 q=offset+dir*(lo+(float(j)+.5)*stride);
      float r=length(q)/src.w;
      float falloff=(1.-r)*(1.-r)/(.13+r*r);
      float weight=falloff*coneWeight(q,beam);
      travel+=weight*r;
      v+=weight;center+=weight*(lo+(float(j)+.5)*stride);
    }
    if(v<=.00001)continue;
    center/=v;
    float amount=v*stride/max(.1,src.w);
    // Scattering-weighted source distance, normalized by this lamp's radius.
    float density=1.-smoothstep(.10,.93,travel/v);
    vec3 rayColor=paintShaft(offset+dir*center,dir,beam,pixel*(along+center),amount,uLampC[i],float(i)+.53,density);
    scatter+=mix(rayColor,uLampC[i]*amount,protect);
  }
  return scatter*uHaze*.081;
}
#endif

`;
export const printGLSL=`
uniform vec4 uLampP[12];
uniform vec3 uLampC[12];
uniform int uLampN;
float gKeyShade;uniform float uShareShadow;
${airGLSL}
float energy(vec3 c){return max(c.r,max(c.g,c.b));}
vec3 planesOf(vec3 n){
  vec3 w=n*n; w*=w; w*=w;
  return w/max(dot(w,vec3(1.)),.00001);
}
float pinHash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
// One small island of elliptical stamps. Adjacent islands change slant and length.
// Projected cell width is measured before fract(), so minification stays smooth.
float dots2(vec2 p,vec2 pixel,float radius){
  float footprint=max(pixel.x,pixel.y);
  vec2 block=floor(p/vec2(7.,9.));
  float seed=pinHash(block);
  vec2 q=p-block*vec2(7.,9.)-vec2(3.5,4.5);
  q.x+=(seed-.5)*.56*q.y;
  vec2 cell=floor(q+.5);
  float broken=pinHash(cell+block*17.);
  float limit=length((cell+vec2(.3,.1))*vec2(.34,.244));
  float patchMask=smoothstep(.02,.32,seed)*(1.-smoothstep(.71,1.05,limit+.16*broken));
  vec2 local=fract(q+.5)-.5;
  float r=radius*patchMask*(.87+.18*broken);
  float aa=clamp(footprint*.62,.012,.31);
  float d=length(local*vec2(1.05,.84));
  return (1.-smoothstep(r-aa,r+aa,d))*smoothstep(.0,aa,r)*(1.-smoothstep(.20,.44,footprint));
}
float dotLayer(vec3 p,vec3 widthM,vec3 w,float r){
  return dot(w,vec3(dots2(p.zy,widthM.zy,r),dots2(p.xz+3.71,widthM.xz,r),dots2(p.xy+8.51,widthM.xy,r)));
}
float screenPaint(vec3 p,vec3 w,float pitch,float radius,float distanceM){
  float l=clamp(log2(max(1.,distanceM/4.)),0.,3.);
  float spacing=max(.0001,pitch)*exp2(floor(l));
  vec3 grid=p/spacing, footprint=fwidth(p)/spacing;
  float fine=dotLayer(grid,footprint,w,radius);
  float coarse=dotLayer(grid*.5,footprint*.5,w,radius);
  return mix(fine,coarse,smoothstep(.35,.93,fract(l)));
}
float distanceFade(float z){
  return g_fadeDistance>0.?1.-smoothstep(g_fadeDistance*.66,g_fadeDistance,z):1.;
}
#ifndef G_PHONE
vec2 tools2(vec2 uv){
  float px=max(fwidth(uv.x),fwidth(uv.y));
  vec2 id=floor(uv);
  float k=pinHash(id);
  vec2 q=fract(uv)-.5;
  if(k<.29)q=q.yx;
  q.y+=q.x*(k-.57)*.77+.33*q.x*q.x;
  float a=max(.001,px);
  // Short fan of four broken, slightly curved comb lines.
  float strokeD=abs(fract(q.y*11.)-.5);
  float comb=(1.-smoothstep(.118,.16+min(a*9.,.31),strokeD))*
      (1.-smoothstep(.34,.42,abs(q.x)+.065*pinHash(vec2(floor(q.y*11.),k))))*
      (1.-smoothstep(.176,.19+a,abs(q.y)))*step(.58,k)*(1.-smoothstep(.026,.063,px));
  vec2 c=abs(q+vec2(k-.45,.6-k)*.23);
  float square=max(c.x,c.y);
  float tri=max(-q.y,max(q.y+1.35*q.x,q.y-1.35*q.x));
  float sdf=mix(square,tri,step(.68,k))-(.087+.125*k);
  float chip=(1.-smoothstep(-a,a,sdf))*step(.4,k)*(1.-smoothstep(.07,.2,px));
  return vec2(comb,chip);
}
vec2 accents(vec3 p,vec3 w){
  return tools2(p.zy)*w.x+tools2(p.xz+3.71)*w.y+tools2(p.xy+8.51)*w.z;
}
#endif
vec3 shadePigment(vec3 c,float l,float amount){
  float d=1.-smoothstep(.12,.79,l);
  float v=1.-smoothstep(.015,.34,l);
  vec3 wine=c*vec3(1.14,.43,.72)+energy(c)*vec3(.06,.0,.024);
  vec3 violet=c*vec3(.44,.36,.86)+energy(c)*vec3(.105,.028,.295)+vec3(.012,.003,.028);
  return mix(c,mix(wine,violet,v),d*amount);
}
// One unstepped RGB contribution, in view space. No dots or samples inside the loop.
vec3 paintLamp(vec3 albedo,vec3 N,vec3 V,vec3 worldPos,vec3 toLamp,float dist,float radius,vec3 color,float visibility){
  float x=max(0.,1.-dist/max(radius,.0001));
  vec3 L=toLamp/max(dist,.0001);
  float incidence=clamp((dot(N,L)+.08)*.926,0.,1.);
  return albedo*color*(visibility*incidence*x*(.65+.35*x));
}
float paintedRimShape(float silhouette,float facing,float rimMark,float g_rimWidth,float g_rimBrush){
  float reach=max(.015,g_rimWidth);
  float q=(1.-silhouette)/reach;
  float grazing=mix(q,max(facing,0.)/reach,g_rimBrush*.61);
  float brush=grazing-rimMark*.97;
  float wash=1.-smoothstep(.53,1.3,brush);
  float body=1.-smoothstep(.69,.82,brush);
  float tip=1.-smoothstep(.19,.30,brush);
  float cut=smoothstep(-.41,.085,rimMark+.07*wash);
  float dab=(.145*wash+.58*body+.49*tip)*mix(.085,1.19,cut);
  float edge=mix(1.-smoothstep(.12,1.,q),dab,g_rimBrush);

  return edge;
}
#ifdef G_LAMP_RIM
  uniform float uLampRim[12];
#endif
vec3 lampRimRGB;
vec3 gatherLamps(vec3 pos,vec3 N,vec3 V,vec3 world){
  lampRimRGB=vec3(0.);
  vec3 rgb=vec3(0.);
  for(int i=0;i<12;i++){
    if(i>=uLampN)break;
    vec3 dl=uLampP[i].xyz-pos;
    float rr=uLampP[i].w,d2=dot(dl,dl);
    if(rr<=0.||d2>=rr*rr)continue;
    float vis=1.;
    #ifdef G_VOLUME
      vis=coneWeight(-dl,uLampD[i]);
      if(i==0)vis*=mix(1.,gKeyShade,uShareShadow);
      if(vis<.0001)continue;
    #endif
    float dist=sqrt(d2);
    rgb+=paintLamp(vec3(1.),N,V,world,dl,dist,rr,uLampC[i],vis);
    #ifdef G_LAMP_RIM
      if(uLampRim[i]>0.){
        float x=1.-dist/rr;
        float side=smoothstep(-.08,.53,dot(N,dl)/max(.0001,dist));
        lampRimRGB+=uLampC[i]*(uLampRim[i]*vis*side*x*(.65+.35*x));
      }
    #endif
  }
  return rgb;
}
float washSteps(float l,float mark,float steps,float roughness){
  float v=clamp(l+roughness*mark*.145*smoothstep(.0,.135,l),0.,1.);
  float s=.37*smoothstep(.073,.19,v)+.63*smoothstep(.41,.62,v);
  float t=.24*smoothstep(.055,.155,v)+.32*smoothstep(.267,.41,v)+.44*smoothstep(.58,.76,v);
  return mix(s,t,clamp(steps-2.,0.,1.));
}
float poolFringe(float pool){
  return smoothstep(.005,.105,pool)*(1.-smoothstep(.14,.41,pool));
}
float softenPool(float exposure,float total,float pool){
  float outer=smoothstep(.0,.05,pool)*(1.-smoothstep(.08,.52,total));
  return mix(exposure,total*smoothstep(.0,.26,total),outer*.86);
}
vec3 poolStamp(vec3 lightRGB,float pool,float dab,float fade){
  vec3 hue=lightRGB/max(.001,pool);
  vec3 tint=mix(hue,vec3(1.,.84,.67),.24);
  return tint*(.059*g_warmLine*fade*poolFringe(pool)*smoothstep(.155,.355,dab));
}
float warmSeam(float v){return smoothstep(.08,.116,v)*(1.-smoothstep(.124,.16,v));}
float windowAt(float l,float at,float span){return 1.-smoothstep(span*.2,span,abs(l-at));}
`;

// A shared set of uniforms. Call updateLamps after the camera moves.
export function lampRig({volume=false,haze=.48}={}){
  const extra=volume?{uShareShadow:{value:0},uHaze:{value:haze},uRayAtlas:{value:brushes()},
      uRayBars:{value:1.42},uRayLength:{value:1},uRayTilt:{value:8},uRayArcs:{value:1.3},uRayDots:{value:.81},uRayPitch:{value:.046},uRayCuts:{value:1.1},uRayBrush:{value:.98},
      uLampD:{value:Array.from({length:12},()=>new T.Vector4(0,0,0,-1))}}:{};
  return {...extra,uLampRim:{value:new Float32Array(12)},uLampP:{value:Array.from({length:12},()=>new T.Vector4())},
          uLampC:{value:Array.from({length:12},()=>new T.Color(0))},uLampN:{value:0}};
}
export function updateLamps(rig,camera,lamps){
  camera.updateMatrixWorld();
  let i=0;
  for(const lamp of lamps){
    if(i===12)break;
    if(lamp.enabled===false||lamp.radius<=0)continue;
    const p=lamp.position;
    rig.uLampP.value[i].set(p.x,p.y,p.z,1).applyMatrix4(camera.matrixWorldInverse).w=lamp.radius;
    if(rig.uLampD){
      const d=rig.uLampD.value[i];
      if(lamp.direction && lamp.direction.lengthSq()>1.e-9 && lamp.angle>0){
        d.copy(lamp.direction).setW(0).applyMatrix4(camera.matrixWorldInverse).normalize();
        d.w=Math.cos(T.MathUtils.degToRad(T.MathUtils.clamp(lamp.angle,3,88)));
      }else d.set(0,0,0,-1);
    }
    if(rig.uLampRim)rig.uLampRim.value[i]=lamp.rim??0;
    rig.uLampC.value[i++].set(lamp.color).multiplyScalar(lamp.intensity??1);
  }
  rig.uLampN.value=i;
  return rig;
}

export const characterGLSL=`
float printLight,printSpec,cheekAllowance,printPool,printBreakup;
vec3 paintMarks(vec3 color,vec3 restPos,vec3 restNormal,float light,float highlight,float faceMask){
  float z=length(vViewPosition),fade=distanceFade(z);
  vec3 w=planesOf(normalize(restNormal));
  vec3 p=restPos*(g_modelScale>0.?g_modelScale:1.);
  float l=clamp(light,0.,1.);
  float hair=mix(1.,.3,clamp(g_hair,0.,1.));
  float safe=1.-step(.001,faceMask);
  float visible=fade*hair*safe;
  vec3 c=shadePigment(color,l,g_shadowHue*safe);
  float changeRate=clamp(fwidth(l)/max(.0001,length(fwidth(p)))*1.7,0.,1.);
  float dark=windowAt(l,.31,.197)*changeRate,bright=windowAt(l,.736,.165)*changeRate;
  float pool=poolFringe(printPool)*printBreakup;
  float radius=mix(.41-.24*l,.096+.213*l,smoothstep(.45,.76,l));
  radius=mix(radius,.34*smoothstep(.0,.16,printPool),smoothstep(.0,.05,pool)*(1.-smoothstep(.18,.25,printPool)));
  float spacing=max(.0001,g_dotSize*.82);
  if(g_dotSize>0. && (g_dotAmount+g_faceDots)>0.){
    float d=screenPaint(p,w,spacing,radius,z)*fade;
    float amount=hair*safe*g_dotAmount*(1.+.16*smoothstep(.015,.115,printPool));
    float pale=max(max(bright,pool),.13*windowAt(printPool,.94,.22)*changeRate)*amount;
    float deep=dark*amount*(1.-pool)+.105*g_faceDots*cheekAllowance*dark;
    c=mix(c,c*vec3(.22,.19,.49),clamp(d*deep,0.,1.));
    c+=d*pale*(vec3(.185,.109,.075)+c*.31);
  }
  #ifndef G_PHONE
  float change=max(max(fwidth(l)*6.,fwidth(energy(color))*3.),changeRate*max(windowAt(l,.31,.095),windowAt(l,.71,.087)));
  if(g_chips+g_scratches>0.){
    vec2 mark=accents(p/max(.092,spacing*10.),w);
    c+=visible*g_scratches*mark.x*smoothstep(.49,.84,highlight)*(.48*color+vec3(.32,.211,.134));
    vec3 fleck=mix(c*vec3(.68,.42,.88),c*vec3(1.32,.92,.64)+vec3(.19,.067,.031),step(.46,l));
    c=mix(c,fleck,clamp(visible*g_chips*mark.y*change,0.,1.));
  }
  #endif
  return c;
}
`;


const paper=`
varying vec3 paintPos,paintNormal;
uniform sampler2D paintAtlas, paintKeys;
${portraitGLSL}
${Object.keys(defaults).map(k=>'uniform float g_'+k+';').join('\n')}
${printGLSL}
${characterGLSL}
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
vec3 rimSum;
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
void gouacheLight(const in IncidentLight lamp,const in vec3 P,const in vec3 N,
  const in vec3 V,const in vec3 coat,const in LambertMaterial m,inout ReflectedLight sum){
  float nl=dot(N,lamp.direction);
  float observed=energy(lamp.color)*RECIPROCAL_PI;
  printLight+=observed*max(0.,nl);
  printSpec=max(printSpec,smoothstep(.67,.97,dot(N,normalize(lamp.direction+V)))*min(observed*2.,1.));
  float x=clamp((nl+.09)/1.09+paintedNoise*.22,0.,1.);
  float n=max(1.,floor(g_bands+.5)-1.);
  float w=clamp(g_softness*.49,.002,.49);
  float band=(floor(x*n)+smoothstep(.5-w,.5+w,fract(x*n)))/n;
  float spec=dot(N,normalize(lamp.direction+V));
  float shine=g_wet*(.12*smoothstep(.82,.94,spec)+.43*smoothstep(.952,.969,spec+paintedNoise*.04));
  // Split the grazing band into a scumbled outer wash, broad strokes and tips.
  // The unperturbed silhouette limits reach. Stroke normals steer the lit edge.
  float gate=smoothstep(-.21,.68,nl)*mix(.46,1.,smoothstep(.05,.87,abs(nl)));
  float edge=paintedRimShape(silhouette,dot(V,N),rimMark,g_rimWidth,g_rimBrush);
  vec3 tint=mix(vec3(1.),sqrt(max(m.diffuseColor,vec3(0.))),.27);
  vec3 rim=lamp.color*RECIPROCAL_PI*tint*gate*edge*g_rim*(1.-.48*softenSkin-.48*eyeGuard);
  rimSum+=rim;
  sum.directDiffuse+=lamp.color*RECIPROCAL_PI*(m.diffuseColor*mix(max(nl,0.),band,g_cel*(1.-softenSkin*.66-eyeGuard*.26))
     +vec3(shine*max(nl,0.)*(1.-.93*softenSkin)))+rim;
}
#undef RE_Direct
#define RE_Direct gouacheLight
`;
const surface=`
  ${portraitZones}
  printLight=0.;printSpec=0.;printPool=0.;printBreakup=0.;cheekAllowance=0.;
  if(faceBlend>0.){
    float jaw=smoothstep(1.05,1.56,f.x)*smoothstep(-2.83,-2.26,f.y)*(1.-smoothstep(-1.41,-.8,f.y));
    float cheeks=max(cheek,jaw)*smoothstep(.72,.94,f.x)*(1.-smoothstep(-.71,-.48,f.y));
    cheekAllowance=faceBlend*cheeks*(1.-step(.001,keep));
  }
  vec3 q=paintPos/max(.001,g_scale)+vec3(.71,.37,.11)*g_seed;
  vec3 weights=pow(abs(normalize(paintNormal)),vec3(6.));
  weights/=max(dot(weights,vec3(1.)),.0001);
  vec4 brush;
  if(g_mapping>.5) brush=strokes(g_mapping<1.5?q.xy:(g_mapping<2.5?q.zy:q.xz),paintKey);
  else {
    vec3 kx,ky,kz;
    vec4 bx=strokes(q.zy+vec2(.517,.263),kx),by=strokes(q.xz+vec2(.238,.751),ky),bz=strokes(q.xy,kz);
    brush=weights.x*bx+weights.y*by+weights.z*bz;
    paintKey=weights.x*kx+weights.y*ky+weights.z*kz;
  }
  float mask=smoothstep(.94-g_coverage,1.0-g_coverage,mix(brush.z,brush.w,g_broad));
  vec4 b=(brush-.5)*mask;
  float stroke=b.z*2.*g_impasto;
  b.x+=stroke*.24;
  paintedNoise=(b.x+.32*b.y+.17*b.z*g_detail)*g_relief*3.;
  softenSkin=faceBlend;eyeGuard=faceBlend*keep;
  float paintWeight=1.-faceBlend*(.84+.16*keep);
  paintedNoise*=paintWeight;
  rimSum=vec3(0.);
  vec3 brushEye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  silhouette=1.-clamp(dot(normal,brushEye),0.,1.);
  paintKey=mix(vec3(.5),paintKey,mask);
  vec3 bias=paintKey-.5;
  vec3 tilt=strokeTilt(vec3(bias.x,bias.y,bias.z)+vec3(b.y,-b.y,b.z)*.36,normal);
  normal=normalize(normal+tilt*g_relief*.89*paintWeight);
  rimMark=clamp(1.08*bias.x+.82*bias.z+.58*b.x+.83*b.y+.5*b.z,-.85,.85)*paintWeight;
  if(g_stripe>.5){
    float t=paintPos.y;
    float white=max(step(.28,t)-step(.455,t),step(.64,t)-step(.81,t));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.89,.74),white);
  }
  if(g_brick>.0){
    vec2 p=vec2(abs(paintNormal.x)>abs(paintNormal.z)?paintPos.z:paintPos.x,paintPos.y)*vec2(3.,8.)*g_brick;
    p.x+=.5*mod(floor(p.y),2.);
    vec2 dist=abs(fract(p)-.5);
    vec2 line=smoothstep(vec2(.482,.455)-fwidth(p)*.5,vec2(.496)+fwidth(p)*.5,dist);
    float mortar=max(line.x,line.y);
    float exposed=smoothstep(.45,.56,g_wear+b.w*.66+b.z*.32+b.y*.8);
    float tile=fract(sin(dot(floor(p),vec2(12.13,41.7)))*437.3);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*(.66+.35*tile),vec3(.69,.49,.39),mortar*.66),exposed);
  }
  // Split warm and cool pigments across strokes, with opaque bristle tips.
  float hue=(b.w*.71+b.x*.54+stroke*.26)*g_chroma;
  diffuseColor.rgb*=exp2(hue*vec3(-1.3,.45,1.6));
  diffuseColor.rgb+=max(stroke,0.)*(.24*diffuseColor.rgb+vec3(.042,.067,.098));
  diffuseColor.rgb*=max(vec3(.12),1.+g_jitter*(vec3(1.26,1.42,1.68)*(b.x+.68*b.y)+b.z*vec3(.65,.12,-.52)*g_detail+b.w*vec3(.36,.08,-.21)));
  ${portraitColor}
`;

// Pass ordinary MeshLambertMaterial parameters first. paint uniforms remain live.
export function gouache(params={},style={},rig=lampRig(),options={}){
  const mat=new T.MeshLambertMaterial(params);
  mat.lamps=rig;
  if(rig.uLampRim)mat.defines={...mat.defines,G_LAMP_RIM:''};
  if(rig.uLampD)mat.defines={...mat.defines,G_VOLUME:''};
  if(options.phone)mat.defines={...mat.defines,G_PHONE:''};
  mat.unit=1;
  const uniforms={paintAtlas:{value:brushes()},paintKeys:{value:strokeKeys}};
  mat.portraitFrame=uniforms.portraitFrame={value:new T.Matrix4()};
  mat.portraitBound=uniforms.portraitBound={value:0};
  mat.paint={};
  for(const k in defaults)mat.paint[k]=uniforms['g_'+k]={value:style[k]??defaults[k]};
  mat.setPaint=patch=>{
    for(const k in patch)if(Object.hasOwn(mat.paint,k))mat.paint[k].value=patch[k]*(k==='scale'?mat.unit:1);
    return mat;
  };
  mat.customProgramCacheKey=()=>'gouache-character-160'+(options.markHook||'');
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,rig);
    shader.vertexShader='varying vec3 paintPos,paintNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npaintPos=position; paintNormal=normal;');
    shareKeyShadow(shader,rig);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>','#include <lights_lambert_pars_fragment>\n'+paper)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+surface)
      .replace('#include <lights_lambert_fragment>', `
        if(g_pass==3.){diffuseColor.rgb=vec3(.46,.419,.405); totalEmissiveRadiance=vec3(0.);}
        #include <lights_lambert_fragment>
      `)
      .replace('#include <opaque_fragment>', `
        if(g_pass==0.||g_pass==4.){
          if(uLampN>0){
            vec3 world=cameraPosition-inverseTransformDirection(geometryViewDir,viewMatrix)*length(vViewPosition);
            vec3 rgb=gatherLamps(-vViewPosition,normal,geometryViewDir,world);
            float localEdge=paintedRimShape(silhouette,dot(normal,geometryViewDir),rimMark,g_rimWidth,g_rimBrush);
            vec3 localRim=lampRimRGB*localEdge*(1.-.48*softenSkin-.48*eyeGuard);
            rimSum+=localRim;
            outgoingLight+=localRim;
            printPool=energy(rgb);
            float lit=washSteps(printPool,paintedNoise,max(2.,g_steps),g_edgeRoughness);
            float lampExposure=softenPool((.77*lit+.23*printPool)*smoothstep(.0,.055,printPool),printPool,printPool);
            outgoingLight+=diffuseColor.rgb*rgb/max(.001,printPool)*lampExposure;
            printBreakup=.82*smoothstep(-.18,.11,.5-paintKey.x);
            outgoingLight+=poolStamp(rgb,printPool,b.z+.28*b.w,distanceFade(length(vViewPosition)))
                           *(1.-smoothstep(.0,.1,faceBlend))*(1.-.7*g_hair);
          }
          float fieldLight=printLight+printPool;
          float fieldHighlight=max(printSpec,max(fieldLight*.86,silhouette*g_metal));
          ${options.markHook||''}
          if(g_dotAmount+g_faceDots+g_chips+g_scratches+g_shadowHue>0.)
            outgoingLight=paintMarks(outgoingLight,paintPos,paintNormal,fieldLight,fieldHighlight,faceBlend);
        }
        if(g_pass==0. && g_ink>0.) {
          float line=smoothstep(.84,.94,silhouette+rimMark*.105);
          float gap=smoothstep(-.32,.12,.14-rimMark);
          outgoingLight=mix(outgoingLight,vec3(.016,.007,.016)+.32*rimSum,line*gap*g_ink*(1.-.96*softenSkin));
        }
        #ifdef G_VOLUME
          if(g_pass==0.)outgoingLight+=paintAir(-vViewPosition,mix(.48,1.,smoothstep(.0,.17,faceBlend)));
        #endif
        #include <opaque_fragment>
      `)
      .replace('#include <fog_fragment>', `
        #include <fog_fragment>
        if(g_pass==1.) gl_FragColor.rgb=clamp(.56+.91*(paintKey-.5),0.,1.);
        if(g_pass==2.) gl_FragColor.rgb=normal*.5+.5;
        if(g_pass==5. && g_portrait>0.)gl_FragColor.rgb=mix(vec3(.09,.09,.14),mix(vec3(.15,.64,.70),vec3(1.,.72,.28),keep),faceZone);
        if(g_pass==4.) gl_FragColor.rgb=linearToOutputTexel(vec4(rimSum,1.)).rgb;
      `);
  };
  return mat;
}

// Preserve groups, maps, vertex colors and alpha on ordinary glTF meshes.
export function paintModel(root,style={},rig=lampRig(),options={}){
  const cache=new Map(),all=new Set();
  function convert(m){
    if(!cache.has(m)){
      const params={};
      for(const k of ['name','color','map','vertexColors','alphaMap','alphaTest','opacity','transparent','side','depthWrite','emissive','emissiveMap','emissiveIntensity','normalMap','normalScale','aoMap','flatShading','fog'])
        if(m[k]!==undefined) params[k]=m[k];
      const look=typeof style==='function'?style(m):style;
      const hair=/hair|brow|lash|bangs|braid|beard/i.test(m.name||'')?1:0;
      const metal=m.metalness??0;
      cache.set(m,gouache(params,{hair,metal,...look},rig,options));
    }
    all.add(cache.get(m));return cache.get(m);
  }
  root.traverse(o=>{if(o.isMesh&&!o.userData.gouacheEdge){if(style.unique)cache.clear();o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material)}});
  if(style.fit){
    const sizes=new Map();
    root.traverse(o=>{
      if(!o.isMesh)return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const extent=o.geometry.boundingBox.getSize(new T.Vector3()).length();
      for(const m of [].concat(o.material))sizes.set(m,Math.max(sizes.get(m)||.00001,extent/3.8));
    });
    sizes.forEach((unit,m)=>{m.unit=unit;m.setPaint({scale:style.scale??defaults.scale})});
  }
  return [...all];
}


// Raised paint. Each strip is rooted at a barycentric surface sample.
// One child draw per selected mesh/material group, not one draw per stroke.
export const edgeDefaults=Object.freeze({
  edges:true,lift:1,reach:1,density:.68,edgeOpacity:.86
});

function ribbonMaterial(source,uniforms){
  const mat=new T.MeshLambertMaterial();
  mat.copy(source);
  mat.name='Raised paint • '+source.name;
  mat.side=T.DoubleSide;
  mat.normalMap=null;
  mat.flatShading=false;
  mat.depthWrite=false;
  mat.transparent=true;
  mat.forceSinglePass=true;
  mat.color=source.color;
  mat.emissive=source.emissive;
  mat.customProgramCacheKey=()=>'gouache-ribbon-'+source.customProgramCacheKey();mat.defines={...source.defines};
  mat.onBeforeCompile=shader=>{
    // Reuse pigment, procedural stripe boundaries, shadow and rim uniforms.
    source.onBeforeCompile(shader);
    Object.assign(shader.uniforms,uniforms);
    const vary='varying vec4 bristle; varying float graze;\n';
    shader.vertexShader=vary+`
      attribute vec4 sweep;
      attribute vec4 brushCorner;
      uniform float edgeLift,edgeReach,g_angle,g_scatter;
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
      float along=(u-.09+side*bend*.11)*edgeReach;
      float lateral=(side*thickness+bend*u*u*mix(.33,.05,seam))*edgeReach;
      float rise=mix(.095,.237,fract(salt*21.2))*(1.+1.25*seam);
      float h=rise*(sin(2.13*u)-.24+side*.53)*edgeLift;
      vec3 drift=sweep.w*(axis*along+crossAxis*lateral);
      transformed+=drift+sweep.w*h*N;
    `).replace('paintPos=position;', 'paintPos=position+drift*mix(.34,.01,seam);')
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 toward=isOrthographic?vec3(0.,0.,1.):normalize(-mvPosition.xyz);
        float facing=dot(normalize(transformedNormal),toward);
        graze=1.-smoothstep(.13,.54,abs(facing));
      `);
    shader.fragmentShader=vary+'uniform float edgeAlpha;\n'+shader.fragmentShader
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
        if(portraitBound>.5 && g_portrait>0.){
          vec3 localFace=(portraitFrame*vec4(paintPos,1.)).xyz;
          opacityEdge*=1.-g_portrait*(1.-smoothstep(.73,1.16,ellipseAt(localFace.xy,vec2(0.,-.36),vec2(2.47,3.69))))*(1.-smoothstep(1.14,1.96,abs(localFace.z)));
        }
        if(opacityEdge<.015)discard;
        diffuseColor.a*=opacityEdge;
      `)
      .replace('#include <lights_lambert_fragment>',`
        if(g_pass==0.)diffuseColor.rgb*=mix(.62,1.44,fract(bristle.z*25.2));
        #include <lights_lambert_fragment>
      `);
  };
  return mat;
}

function makeRibbons(mesh,first,end,count,extent,random,striped){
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
    const r=Math.sqrt(random()),s=random();
    let w=[1-r,r*(1-s),r*s],seam=0;
    // Sample both sides of the reflective bands on the demo traffic cones.
    if(striped&&i%3!==0){
      const y=[.28,.455,.64,.81][i%4]+(random()>.5?.003:-.003);
      const cuts=[];
      for(let j=0;j<3;j++){
        const k=(j+1)%3,p=pos.getY(vi[j]),q=pos.getY(vi[k]);
        if((p<y)===(q<y))continue;
        const t=(y-p)/(q-p),bary=[0,0,0];bary[j]=1-t;bary[k]=t;cuts.push(bary);
      }
      if(cuts.length===2){w=cuts[0].map((v,k)=>v*(1-s)+cuts[1][k]*s);seam=1}
    }
    P.set(0,0,0);N.set(0,0,0);
    vi.forEach((v,j)=>{
      P.addScaledVector(vec.fromBufferAttribute(pos,v),w[j]);
      N.addScaledVector(vec.fromBufferAttribute(attrs.normal,v),w[j]);
    });
    N.normalize();
    axis.set(0,1,0);
    if(Math.abs(N.y)>.94)axis.set(1,0,0);
    axis.addScaledVector(N,-axis.dot(N)).normalize();
    if(seam)axis.cross(N).normalize();
    if(random()<.5)axis.negate();
    const salt=random(),len=extent*(.018+.052*random()**1.5);
    const root=verts.length/3;
    let influences;
    if(skinned){
      const sums=new Map();
      vi.forEach((v,k)=>{
        for(let j=0;j<4;j++){
          const bone=attrs.skinIndex.getComponent(v,j);
          sums.set(bone,(sums.get(bone)||0)+w[k]*attrs.skinWeight.getComponent(v,j));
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
          for(let ch=0;ch<attr.itemSize;ch++)extra[key].push(vi.reduce((sum,v,k)=>sum+w[k]*attr.getComponent(v,ch),0));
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

// Call once after assigning Gouache materials. Density only changes draw ranges.
// Remove the returned layer with dispose() before replacing the source meshes.
export function addEdgeStrokes(root,options={}){
  const settings={...edgeDefaults,...options};
  const budget=Math.max(0,Math.floor(options.budget??2200));
  const uniforms={edgeLift:{value:1},edgeReach:{value:1},edgeAlpha:{value:1}};
  let seed=(options.edgeSeed??37531)>>>0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const jobs=[],layers=[],cache=new Map();
  root.updateWorldMatrix(true,true);
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.gouacheEdge||mesh.isInstancedMesh||mesh.isBatchedMesh)return;
    const g=mesh.geometry;
    if(!g.attributes.normal||g.morphAttributes.position?.length)return;
    if(!g.boundingBox)g.computeBoundingBox();
    const size=g.boundingBox.getSize(new T.Vector3()),extent=size.length();
    const world=size.multiply(mesh.getWorldScale(new T.Vector3())).length();
    if(!(extent>0&&world>0))return;
    const total=g.index?.count??g.attributes.position.count;
    const groups=Array.isArray(mesh.material)?g.groups:[{start:0,count:total,materialIndex:0}];
    for(const group of groups){
      const m=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;
      if(!m?.paint||!m.visible||m.transparent||options.filter?.(mesh,m)===false)continue;
      const first=Math.max(group.start,g.drawRange.start);
      const end=Math.min(total,group.start+group.count,g.drawRange.start+g.drawRange.count);
      if(end-first>=3)jobs.push({mesh,m,first,end,extent,weight:world**1.45*Math.sqrt((end-first)/total)});
    }
  });
  jobs.sort((a,b)=>b.weight-a.weight);
  jobs.length=Math.min(jobs.length,Math.max(0,options.maxLayers??36));
  const sum=jobs.reduce((s,j)=>s+j.weight,0);
  let remaining=budget;
  for(const {mesh,m,first,end,extent,weight} of jobs){
    const count=Math.min(remaining,Math.round(budget*weight/sum));
    if(count<4)continue;
    const g=makeRibbons(mesh,first,end,count,extent,rand,m.paint.stripe.value>.5);
    if(!g)continue;
    remaining-=count;
    if(!cache.has(m))cache.set(m,ribbonMaterial(m,uniforms));
    const ribbon=mesh.isSkinnedMesh?new T.SkinnedMesh(g,cache.get(m)):new T.Mesh(g,cache.get(m));
    ribbon.userData.gouacheEdge=true;
    ribbon.name='Edge paint';
    ribbon.receiveShadow=mesh.receiveShadow;
    ribbon.layers.mask=mesh.layers.mask;
    ribbon.raycast=()=>{};
    mesh.add(ribbon);
    if(mesh.isSkinnedMesh){
      ribbon.bindMode=mesh.bindMode;ribbon.bind(mesh.skeleton,mesh.bindMatrix);
      ribbon.frustumCulled=false;
    }
    layers.push({ribbon,count});
  }
  const api={
    count:budget-remaining,
    set(patch){
      Object.assign(settings,patch);
      uniforms.edgeLift.value=T.MathUtils.clamp(settings.lift,0,3);
      uniforms.edgeReach.value=T.MathUtils.clamp(settings.reach,0,3);
      uniforms.edgeAlpha.value=T.MathUtils.clamp(settings.edgeOpacity,0,1);
      for(const {ribbon,count} of layers){
        const n=Math.round(count*T.MathUtils.clamp(settings.density,0,1));
        ribbon.visible=!!settings.edges&&n>0&&settings.lift>0&&settings.reach>0&&settings.edgeOpacity>0;
        ribbon.geometry.setDrawRange(0,n*18);
      }
      return api;
    },
    dispose(){
      for(const {ribbon} of layers){ribbon.removeFromParent();ribbon.geometry.dispose()}
      layers.length=0;
      for(const m of cache.values())m.dispose();
      cache.clear();
    }
  };
  return api.set({});
}

// Points must be in world coordinates in the current neutral, front-facing pose.
// One frame per material. Use paintModel(...,{unique:true}) for shared GLB materials.
export function bindPortrait(root,left,right,mouth,include=()=>true){
  root.updateWorldMatrix(true,true);
  const center=left.clone().lerp(right,.5);
  const across=right.clone().sub(left),half=across.length()*.5;
  if(half<1e-8)throw Error('Select two separate eye centers.');
  across.normalize();
  const up=center.clone().sub(mouth);
  up.addScaledVector(across,-up.dot(across));
  const height=up.length()*.5;
  if(height<half*.28||height>half*2.5)throw Error('Select the mouth below both eyes.');
  up.normalize();
  const front=across.clone().cross(up);
  const frame=new T.Matrix4().makeBasis(across.multiplyScalar(half),up.multiplyScalar(height),front.multiplyScalar(half)).setPosition(center).invert();
  const seen=new Map();
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.gouacheEdge)return;
    for(const m of [].concat(mesh.material)){
      if(!m?.portraitFrame||!include(mesh,m))continue;
      const transform=frame.clone().multiply(mesh.matrixWorld);
      if(seen.has(m)&&!seen.get(m).equals(transform))throw Error('Assign a separate Gouache material to each face mesh.');
      seen.set(m,transform);
    }
  });
  for(const [m,transform] of seen){
    m.portraitFrame.value.copy(transform);
    m.portraitBound.value=1;
  }
  return seen.size;
}



// Architecture uses world coordinates, including instance transforms.
export const architectureDefaults=Object.freeze({
  dotSize:.052,dotAmount:.74,scratches:.57,chips:.53,brushSize:1.88,
  brushTexture:.47,colorVariation:.34,shadowHue:.77,fadeDistance:27,
  steps:3,edgeRoughness:.74,warmLine:.59,glowSize:.15,roughness:.71
});
const wallGLSL=`
varying vec3 worldSurface;
uniform sampler2D dryPaint;
#ifdef G_ROUGH
  uniform sampler2D surfaceRoughness;
  uniform mat3 roughTransform;
#endif
${Object.keys(architectureDefaults).map(k=>'uniform float g_'+k+';').join('\n')}
${printGLSL}
vec3 worldAxis,ambientPaint,sunRGB;
float surfaceGrain,surfaceRough,glint;
vec3 paintLight(vec3 albedo,vec3 N,vec3 V,float light,float shadow){
  vec3 p=worldSurface,w=planesOf(worldAxis);
  float z=length(vViewPosition),fade=distanceFade(z);
  // A single repeatable dry-brush tile, three planar samples per fragment.
  vec3 tex=p/max(.008,g_brushSize);
  vec4 b=texture2D(dryPaint,tex.zy+vec2(.31,.27))*w.x+
    texture2D(dryPaint,tex.xz+.616)*w.y+texture2D(dryPaint,tex.xy)*w.z-.5;
  surfaceGrain=.71*b.a+.42*b.g+.21*b.r;
  vec3 pigment=albedo*max(vec3(.09),vec3(1.)+g_colorVariation*(b.a*vec3(.92,.76,1.43)+b.g*vec3(-.13,.5,.68))+
     g_brushTexture*(.55*b.r+.25*b.g+.31*b.b));
  float direct=clamp(light*shadow,0.,1.);
  vec3 local=gatherLamps(-vViewPosition,N,V,p);
  float pool=energy(local);
  float total=direct+pool;
  float l=clamp(total,0.,1.);
  float stroke=surfaceGrain*g_edgeRoughness*smoothstep(.0,.15,l);
  float value=clamp(l+.105*stroke,0.,1.);
  float bands=washSteps(l,surfaceGrain,g_steps,g_edgeRoughness);
  float exposure=softenPool((.71*bands+.29*total)*smoothstep(.0,.054,total),total,pool);
  vec3 hue=(sunRGB*direct+local)/max(total,.001);
  vec3 c=pigment*(ambientPaint+exposure*hue);
  float fringe=poolFringe(pool)*(1.-smoothstep(.14,.46,direct));
  c=shadePigment(c,l,g_shadowHue*(1.-.48*fringe));
  // Keep the original sun treatment independent of the lamp perimeter.
  float sunStroke=surfaceGrain*g_edgeRoughness*smoothstep(.0,.15,direct);
  float line=warmSeam(max(.0,direct+.06*sunStroke))*smoothstep(.02,.08,direct)*(1.-smoothstep(.0,.26,pool));
  c+=poolStamp(local,pool,b.b+.28*b.a,fade)*(1.-smoothstep(.14,.46,direct));
  c+=g_warmLine*line*(vec3(.158,.022,.004)+albedo*vec3(.35,.049,.012));
  float facing=clamp(dot(N,V),0.,1.);
  // Suppress continuous grazing reflections across flat floors and walls.
  float form=clamp(length(fwidth(worldAxis))/max(.00001,length(fwidth(p))),0.,1.);
  c+=lampRimRGB*mix(.038,.88,form)*paintedRimShape(1.-facing,facing,clamp(surfaceGrain*1.65,-.85,.85),.32,.91);
  float metal=1.-surfaceRough;
  float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float highlight=max(glint*metal,edge*metal*smoothstep(.2,.74,l));
  c+=(.055+.245*metal)*smoothstep(.63,.87,highlight+.15*stroke)*hue;
  float variation=clamp((fwidth(l)+.18*fwidth(energy(albedo)))/max(.0001,length(fwidth(p)))*1.38,0.,1.);
  float dark=windowAt(value,.31,.18)*variation;
  float bright=windowAt(value,.715,.16)*variation;
  // Edge of the combined lamp field: small illuminated islands shrink outward.
  float border=fringe*.82*smoothstep(-.19,.10,-b.a+.24*b.g);
  float r=mix(.372-.24*l,.115+.187*l,smoothstep(.45,.70,l));
  r=mix(r,.336*smoothstep(.01,.18,pool),smoothstep(.0,.055,border)*(1.-smoothstep(.175,.22,pool)));
  if(g_dotSize>0. && g_dotAmount>0.){
    float hit=smoothstep(.015,.115,pool);
    float d=screenPaint(p,w,g_dotSize,r,z)*fade*g_dotAmount*(1.+.16*hit);
    bright=max(bright,.13*windowAt(pool,.94,.22)*variation);
    c=mix(c,c*vec3(.32,.26,.53),clamp(d*dark*(1.-border),0.,1.));
    c+=d*(bright*(.12+.24*c)+border*local/max(pool,.001)*(.16+.24*albedo));
  }
  #ifndef G_PHONE
  float boundary=clamp(max(fwidth(l)*7.,fwidth(energy(albedo))*5.),0.,1.);
  float stopLine=max(windowAt(value,.129,.069),windowAt(value,g_steps>2.5?.34:.515,.076));
  if(g_steps>2.5)stopLine=max(stopLine,windowAt(value,.669,.064));
  if(g_scratches+g_chips>0.){
    vec2 a=accents(p/max(.1,g_brushSize*.33),w);
    float shine=max(highlight,max(edge*.91,l*variation*.98));
    c+=g_scratches*fade*a.x*smoothstep(.54,.84,shine)*smoothstep(.16,.47,l)*(.14+.38*c);
    c=mix(c,c*vec3(1.18,.95,.91)+vec3(.105,.043,.016),a.y*fade*g_chips*max(boundary,stopLine*variation));
  }
  #endif
  return c;
}
`;

// Rig = shared view-space arrays. hook is optional GLSL to set incoming light.
// Both direct and indirect light already carry the renderer's visibility and AO.
export function architecture(params={},style={},rig=lampRig(),options={}){
  const {roughnessMap,roughness,...base}=params;
  const mat=new T.MeshLambertMaterial(base);
  mat.paint={};
  for(const k in architectureDefaults)mat.paint[k]={value:style[k]??(k==='roughness'?roughness:null)??architectureDefaults[k]};
  mat.setPaint=patch=>{
    for(const k in patch)if(Object.hasOwn(mat.paint,k))mat.paint[k].value=patch[k];
    return mat;
  };
  mat.lamps=rig;
  if(rig.uLampRim)mat.defines={...mat.defines,G_LAMP_RIM:''};
  if(rig.uLampD)mat.defines={...mat.defines,G_VOLUME:''};
  if(roughnessMap){mat.defines={...mat.defines,USE_UV:'',G_ROUGH:''};roughnessMap.updateMatrix()}
  if(options.phone)mat.defines={...mat.defines,G_PHONE:''};
  mat.customProgramCacheKey=()=>'gouache-architecture-160-'+(options.lightHook||'');
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,rig,{dryPaint:{value:brushes()}});
    if(roughnessMap){
      s.uniforms.surfaceRoughness={value:roughnessMap};
      s.uniforms.roughTransform={value:roughnessMap.matrix};
    }
    for(const k in mat.paint)s.uniforms['g_'+k]=mat.paint[k];
    s.vertexShader='varying vec3 worldSurface;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 paintWorld=vec4(transformed,1.);
      #ifdef USE_BATCHING
        paintWorld=batchingMatrix*paintWorld;
      #endif
      #ifdef USE_INSTANCING
        paintWorld=instanceMatrix*paintWorld;
      #endif
      worldSurface=(modelMatrix*paintWorld).xyz;
    `);
    shareKeyShadow(s,rig);
    s.fragmentShader=s.fragmentShader
      .replace('void main() {',wallGLSL+'\nvoid main() {')
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        worldAxis=inverseTransformDirection(normal,viewMatrix);
        surfaceRough=clamp(g_roughness,0.,1.);
        #ifdef G_ROUGH
          surfaceRough*=texture2D(surfaceRoughness,(roughTransform*vec3(vUv,1.)).xy).g;
        #endif`)
      .replace('#include <lights_lambert_fragment>',`#include <lights_lambert_fragment>
        material.diffuseColor=vec3(1.);`)
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',`
        ambientPaint=reflectedLight.indirectDiffuse;
        float incident=energy(reflectedLight.directDiffuse);
        sunRGB=reflectedLight.directDiffuse/max(.0001,incident);
        float visibility=1.;
        glint=0.;
        #if NUM_DIR_LIGHTS > 0
          vec3 sunL=directionalLights[0].direction;
          float possible=max(dot(normal,sunL),0.)*energy(directionalLights[0].color)*RECIPROCAL_PI;
          glint=smoothstep(.75,.97,dot(normal,normalize(sunL+geometryViewDir)))*smoothstep(.02,.2,incident);
          if(possible>incident){visibility=incident/max(possible,.0001);incident=possible;}
        #endif
        ${options.lightHook||''}
        vec3 outgoingLight=paintLight(diffuseColor.rgb,normal,geometryViewDir,incident,visibility)+totalEmissiveRadiance;
        #ifdef G_VOLUME
          outgoingLight+=paintAir(-vViewPosition,0.);
        #endif
      `);
  };
  return mat;
}

// Emissive fixture and a compact optional brush fringe on an expanded shell.
export function paintedBulb(color,style={},options={}){
  const uniforms={hot:{value:new T.Color(color)},glowSize:{value:style.glowSize??.15},scratches:{value:style.scratches??.7}};
  const shader=new T.ShaderMaterial({
    uniforms,defines:{...(options.phone?{G_PHONE:''}:{}),...(options.glow?{FRINGE:''}:{})},
    transparent:!!options.glow,depthWrite:!options.glow,side:options.glow?T.BackSide:T.FrontSide,
    vertexShader:`uniform float glowSize;
      varying vec3 point,n,v;
      void main(){
        point=position;vec3 p=position;
        #ifdef FRINGE
          p*=1.+clamp(glowSize,0.,.45);
        #endif
        vec4 mv=modelViewMatrix*vec4(p,1.);
        n=normalMatrix*normal;v=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`varying vec3 point,n,v;uniform vec3 hot;uniform float glowSize,scratches;
      void main(){
        float x=abs(dot(normalize(n),normalize(v)));
        vec3 u=normalize(point);
        float stroke=sin(u.x*13.+u.y*16.)*.039+sin(u.y*33.)*.021;
        float band=x+stroke;
        vec3 c=hot*(.48+.45*smoothstep(.14,.18,band)+.7*smoothstep(.46,.52,band));
        c=mix(c,vec3(1.,.925,.7),smoothstep(.67,.72,band));
        c+=vec3(.61)*smoothstep(.89,.93,band);
        float a=1.;
        #ifndef G_PHONE
          float scratch=abs(fract((u.y+.35*u.x)*25.)-.5);
          c+=scratches*(1.-smoothstep(.1,.13+fwidth(u.y)*16.,scratch))*step(abs(u.y+.35*u.x-.38),.09)*step(abs(u.x),.51);
        #endif
        #ifdef FRINGE
          if(glowSize<=0.)discard;
          c=hot;
          a=.37*smoothstep(.06,.46,band)*smoothstep(.0,.05,glowSize);
        #endif
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  shader.paint=uniforms;
  shader.setPaint=p=>{for(const k of ['glowSize','scratches'])if(k in p)uniforms[k].value=p[k];return shader};
  return shader;
}

// Sharp creases and open boundaries only. Pass trim and roof meshes selectively.
export function addCornerStrokes(root,{budget=180,angle=34,width=.017,length=.26,seed=928,filter=()=>true}={}){
  const segments=[];
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||o.userData.gouacheTrim||!filter(o))return;
    const geo=new T.EdgesGeometry(o.geometry,angle),a=geo.attributes.position;
    const inst=new T.Matrix4(),m=new T.Matrix4();
    for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
      if(o.isInstancedMesh)o.getMatrixAt(j,inst);
      m.multiplyMatrices(o.matrixWorld,inst);
      for(let i=0;i<a.count;i+=2){
        const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m);
        const q=new T.Vector3().fromBufferAttribute(a,i+1).applyMatrix4(m);
        if(p.distanceTo(q)>width*3)segments.push([p,q]);
      }
    }
    geo.dispose();
  });
  const flat=[],v=new T.Vector3(),up=new T.Vector3(),inverse=root.matrixWorld.clone().invert();
  const count=segments.length?Math.max(0,Math.floor(budget)):0;
  for(let i=0;i<count;i++){
    const [a,b]=segments[Math.floor(rand()*segments.length)];
    const len=Math.min(a.distanceTo(b),length*(.35+rand()*.85));
    v.subVectors(b,a).normalize();
    up.set(rand()-.5,rand()-.5,rand()-.5).cross(v).normalize().multiplyScalar(width*(.5+rand()));
    const start=a.clone().addScaledVector(v,rand()*(a.distanceTo(b)-len));
    for(const [x,y] of [[0,-.13],[.45,1],[1,.07],[0,-.13],[1,.07],[.59,-.29]]){
      flat.push(...start.clone().addScaledVector(v,len*x).addScaledVector(up,y).applyMatrix4(inverse).toArray());
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(flat,3));g.computeVertexNormals();
  const stroke=new T.Mesh(g,new T.MeshLambertMaterial({color:0xf8bc85,side:T.DoubleSide,transparent:true,forceSinglePass:true,opacity:.74,depthWrite:false}));
  stroke.userData.gouacheTrim=true;stroke.raycast=()=>{};stroke.receiveShadow=true;root.add(stroke);
  return {mesh:stroke,count,dispose(){stroke.removeFromParent();g.dispose();stroke.material.dispose()}};
}


// Covers empty rays at the far plane. Add once to the scene.
export function hazeBackdrop(rig,background=0x100f1b,{phone=false}={}){
  if(!rig.uLampD)throw Error('Create the lamp rig with {volume:true}');
  const shader=new T.ShaderMaterial({
    defines:{G_VOLUME:'',...(phone?{G_PHONE:''}:{})},
    uniforms:{...rig,base:{value:new T.Color(background)}},
    depthWrite:false,depthTest:true,
    vertexShader:`varying vec3 farRay;
      void main(){
        vec4 ray=inverse(projectionMatrix)*vec4(position.xy,1.,1.);
        farRay=ray.xyz/ray.w;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`varying vec3 farRay;uniform vec3 base;
      uniform vec4 uLampP[12]; uniform vec3 uLampC[12]; uniform int uLampN;
      ${airGLSL}
      void main(){
        gl_FragColor=vec4(base+paintAir(farRay,0.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),shader);
  sky.frustumCulled=false;sky.renderOrder=10000;sky.raycast=()=>{};
  return sky;
}


// Capture visibility from the first directional shadow lookup that Lambert already makes.
// The Studio places that existing shadow camera on the key when its stage is active.
function shareKeyShadow(s,rig){
  if(!rig.uLampD)return;
  const chunk=T.ShaderChunk.lights_fragment_begin.replace(
    /directLight\.color \*= (.*getShadow\( directionalShadowMap\[ i \].*);/,
    'float visibilityKeyUNROLLED_LOOP_INDEX = $1;\n'+
    'directLight.color *= visibilityKeyUNROLLED_LOOP_INDEX;\n'+
    'if(UNROLLED_LOOP_INDEX==0)gKeyShade=visibilityKeyUNROLLED_LOOP_INDEX;');
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>', 'gKeyShade=1.;\n'+chunk);
}



// Painted VFX • one reusable strip batch, optional solid and lettering.
// Dimensions are local meters. Muzzle jets point down local +X.
export const vfxPresets=Object.freeze({
  dash:{color:'#70eaff',shade:'#6847ee',hot:'#fff6d3',duration:.53,size:1,speed:1,density:1,dots:1,comb:1,brush:.84,spread:1,spill:1.1,label:''},
  jump:{color:'#ffd479',shade:'#df6042',hot:'#fff9cd',duration:.59,size:1,speed:1,density:1,dots:1,comb:1,brush:.81,spread:1,spill:1.3,label:''},
  landing:{color:'#eda575',shade:'#724458',hot:'#ffe7b1',duration:.72,size:1,speed:1,density:1,dots:1,comb:.86,brush:.88,spread:1,spill:.46,label:''},
  fire:{color:'#ff681d',shade:'#c21943',hot:'#ffea81',duration:1.65,size:1,speed:1,density:1,dots:.74,comb:.57,brush:.89,spread:1,spill:2.65,label:''},
  smoke:{color:'#9b9ab7',shade:'#443454',hot:'#f6cbac',duration:3.4,size:1,speed:1,density:1,dots:.84,comb:.43,brush:.83,spread:1,spill:0,label:''},
  energy:{color:'#25e6ff',shade:'#6339ea',hot:'#fffee1',duration:3,size:1,speed:1,density:1,dots:1,comb:1,brush:.76,spread:1,spill:1.4,label:''},
  muzzle:{color:'#ffac26',shade:'#ff3932',hot:'#fffacf',duration:.32,size:1,speed:1,density:1,dots:.87,comb:.82,brush:.91,spread:1,spill:3.4,label:''},
  power:{color:'#55ffc5',shade:'#1676df',hot:'#ffed99',duration:3.6,size:1,speed:1,density:1,dots:1,comb:.74,brush:.64,spread:1,spill:1.1,label:'+ 100'},
  impact:{color:'#ff5464',shade:'#832cce',hot:'#fff598',duration:.58,size:1,speed:1,density:1,dots:1,comb:1,brush:.87,spread:1,spill:2.3,label:''}
});
const fxVertex=`
attribute vec4 ink;
attribute vec2 mark;
varying vec4 tint;
varying vec2 vUv, kind;
void main(){
 tint=ink; kind=mark; vUv=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fxFragment=`
uniform sampler2D paper;
uniform float dry;
varying vec4 tint;
varying vec2 vUv, kind;
void main(){
 float x=vUv.x,y=vUv.y*2.-1.,k=kind.x,id=kind.y;
 vec4 tile=texture2D(paper,vec2(y*.052,x*.42)+id*vec2(.72,.21));
 float bristle=fract(sin(floor(y*15.)+id*41.)*1342.97);
 float brk=dry*((tile.r-.5)*.29+(tile.b-.5)*.22+(bristle-.5)*.14);
 float body=1.-abs(y),a=1.,pigment=1.;
 if(k<.5){
   // Chiselled, tapered slash with loose bristles at the trailing edge.
   a=min(body-.72*pow(x,2.)+.62*brk,min(x-.047+.034*y+brk*.61,1.-x-.06*y+brk)*4.);
   pigment=.85+.25*step(.4,tile.g)+brk;
 }else if(k<1.5){
   // A patch of square impressions, with smaller impressions toward the edge.
   vec2 g=vec2(x-.5,y*.5)*vec2(9.,6.);
   vec2 cell=floor(g)+.5;
   float b=length(cell/vec2(4.5,3.))+.29*fract(sin(dot(cell,vec2(7.6,41.1))+id)*231.92)-.08;
   float d=max(abs(fract(g.x)-.5),abs(fract(g.y)-.5));
   float fw=max(fwidth(g.x),fwidth(g.y));
   a=.415-.235*b-d+.12*brk;
   a=min(a,1.-b);a*=.6;
   a=(1.-smoothstep(.25,.78,fw))*smoothstep(-.035-.21*fw,.035+.21*fw,a);
 }else if(k<2.5){
   // Comb cuts track a common arc.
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
 if(k<.5||k>1.5){
   float aa=max(.008,fwidth(a)*.59);
   a=smoothstep(-aa,aa,a);
 }
 if(a*tint.a<.005)discard;
 gl_FragColor=vec4(tint.rgb*pigment,a*tint.a);
 #include <colorspace_fragment>
}`;
const fxSolid=`
uniform vec3 hue,shade,hot;
uniform sampler2D paper;
uniform float phase,dry,gem,dots;
varying vec3 rest,eye,n;
void main(){
 vec3 q=normalize(rest),v=normalize(eye);
 vec3 N=normalize(n);float f=clamp(dot(N,v),0.,1.);
 float angle=phase*6.283185;
 mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
 q.xy=rot*q.xy;
 vec3 w=pow(abs(q),vec3(4.));w/=dot(w,vec3(1.));
 vec4 b=texture2D(paper,q.yz*.54)*w.x+texture2D(paper,q.zx*.54)*w.y+texture2D(paper,q.xy*.54)*w.z;
 float light=.5+.5*dot(N,normalize(vec3(-.5,.75,.42)));
 float brush=dry*dot(b-.5,vec4(.25,.37,.17,.21));
 float swirl=sin(q.y*8.+q.x*3.+q.z*4.);
 float t=.67*f+.23*light+.10*swirl+brush;
 if(gem>.5)t=.79*light+.2*rest.y+brush*.53;
 vec3 c=mix(shade*.38,shade,smoothstep(.16,.38,t));
 c=mix(c,hue*.57,smoothstep(.38,.414,t));
 c=mix(c,hue*1.21,smoothstep(.58,.605,t));
 c=mix(c,mix(hot,hue,.35),smoothstep(.735,.78,t));
 c=mix(c,hot*1.45,smoothstep(.88,.899,t));
 c=mix(c,hue*1.2,1.-smoothstep(.03,.27,f+brush*.7));
 vec2 st=(q.xy+q.z*.29)*15.;
 vec2 cell=abs(fract(st)-.5);
 float inkBand=smoothstep(.22,.32,t)*(1.-smoothstep(.39,.58,t))*smoothstep(.12,.51,b.a);
 float stip=(1.-smoothstep(.19,.31,max(cell.x,cell.y)))*(1.-smoothstep(.24,.64,length(fwidth(st))));
 c=mix(c,hot,clamp(.87*inkBand*stip*dots,0.,1.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

export function paintedVFX(type='energy',options={}){
  if(!Object.hasOwn(vfxPresets,type))throw Error('Unknown Gouache effect '+type);
  const continuous=['energy','power','fire','smoke'].includes(type);
  const settings={...vfxPresets[type],loop:continuous,...options};
  const root=new T.Group();root.name='Gouache VFX · '+type;
  const V=T.Vector3, TAU=2*Math.PI, {sin,cos,pow}=Math;
  const hue=new T.Color(),shade=new T.Color(),hot=new T.Color(),mid=new T.Color(),pale=new T.Color();
  const uniforms={paper:{value:brushes()},dry:{value:0},dots:{value:0},phase:{value:0},
    hue:{value:hue},shade:{value:shade},hot:{value:hot},gem:{value:+(type==='power')}};
  const solid=type==='energy'||type==='power', burst=!continuous;
  let core;
  if(solid){
    const mat=new T.ShaderMaterial({uniforms,fragmentShader:fxSolid,vertexShader:`
      varying vec3 rest,eye,n;
      void main(){
       vec4 mv=modelViewMatrix*vec4(position,1.);
       rest=position;n=normalMatrix*normal;eye=-mv.xyz;gl_Position=projectionMatrix*mv;
      }`});
    const shape=type==='energy'?new T.IcosahedronGeometry(.57,5):new T.OctahedronGeometry(.56);
    core=new T.Mesh(shape,mat);root.add(core);
  }
  // A strip uses pairs of vertices along its length. Keep allocations fixed
  // while seeking, looping, moving the emitter or replaying short bursts.
  const capacity=options.phone?2200:4800;
  const geo=new T.BufferGeometry();
  function channel(name,n){
    const attr=new T.BufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,attr);return attr;
  }
  const xyz=channel('position',3),uv=channel('uv',2),ink=channel('ink',4),mark=channel('mark',2);
  const idx=new T.BufferAttribute(new Uint16Array(3*capacity),1).setUsage(T.DynamicDrawUsage);
  geo.setIndex(idx);geo.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({uniforms,vertexShader:fxVertex,fragmentShader:fxFragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const batch=new T.Mesh(geo,mat);batch.frustumCulled=false;batch.renderOrder=6;root.add(batch);
  let j=0,n=0;
  const right=new V(),up=new V(),ahead=new V(),center=new V(),axis=new V(),point=new V(),edge=new V(),pivot=new V();
  const basis=new T.Quaternion(),camQ=new T.Quaternion(),worldScale=new V();
  const light={position:new V(),color:hue,radius:3,intensity:0,enabled:false,rim:.78};
  const hash=i=>{const t=sin(i*157.785+9.45)*48842.231;return t-Math.floor(t)};
  const frac=x=>x-Math.floor(x),clamp=x=>Math.min(1,Math.max(0,x));
  function pair(p,e,u,k,col,alpha,id){
    for(let d=-1;d<=1;d+=2){
      xyz.setXYZ(j,p.x+d*e.x,p.y+d*e.y,p.z+d*e.z);
      uv.setXY(j,u,d>0?1:0);ink.setXYZW(j,col.r,col.g,col.b,alpha);mark.setXY(j,k,id);j++;
    }
    if(u>0){
      idx.setXYZ(n,j-4,j-3,j-2);idx.setXYZ(n+3,j-2,j-3,j-1);n+=6;
    }
  }
  // Straight strips use a world-space tangent, with width perpendicular to the camera.
  function stroke(p,d,len,width,k,col,alpha,id){
    if(alpha<.01||len<.001||width<.0005||j+4>capacity)return;
    edge.crossVectors(ahead,d);
    if(edge.lengthSq()<.0001)edge.copy(up);
    edge.setLength(width*.5);
    point.copy(p).addScaledVector(d,-len*.5);pair(point,edge,0,k,col,alpha,id);
    point.addScaledVector(d,len);pair(point,edge,1,k,col,alpha,id);
  }
  function stamp(p,a,len,width,k,col,alpha,id){
    axis.copy(right).multiplyScalar(cos(a)).addScaledVector(up,sin(a));
    stroke(p,axis,len,width,k,col,alpha,id)
  }
  // Tilted arcs are actual 3D strips. Width varies with angle and tapers at the tips.
  function arc(p,r,a,span,width,tilt,roll,k,col,alpha,id,vertical=false){
    if(alpha<.01||width<=.001)return;
    const steps=Math.max(9,Math.ceil(Math.abs(span)*(options.phone?5:10)));
    if(j+(steps+1)*2>capacity)return;
    const cr=cos(roll),sr=sin(roll),ct=cos(tilt),st=sin(tilt);
    for(let i=0;i<=steps;i++){
      const u=i/steps,theta=a+u*span,x=cos(theta),y=sin(theta);
      edge.set(cr*x-sr*ct*y,sr*x+cr*ct*y,st*y);
      if(vertical)edge.set(edge.z,edge.x,edge.y);
      point.copy(p).addScaledVector(edge,r*(1+.017*sin(theta*5+id)));
      edge.multiplyScalar(width*(.25+.26*sin(u*3.14)));
      pair(point,edge,u,k,col,alpha,id);
    }
  }
  function flare(p,r,a,id){
    stamp(p,a,r*1.5,r*.19,4,pale,.97,id);stamp(p,a+1.57,r,r*.13,4,hot,1,id+1);
    stamp(p,a,r*.55,r*.27,4,hot,1,id+2)
  }
  // One-shot dash keeps its path in world space as the parent moves.
  const path=[],inverse=new T.Matrix4(),delta=new V(),end=new V(),sample=new V();
  function pathAt(t,to){
    if(path.length<2)return to.set(0,0,0);
    let i=path.length-1;while(i>1&&path[i-1].t>t)i--;
    const p=path[i-1],q=path[i];
    return to.copy(p.point).lerp(q.point,clamp((t-p.t)/Math.max(.00001,q.t-p.t))).applyMatrix4(inverse);
  }
  let word,wordMap,prev='',elapsed=0,active=true;
  function lettering(){
    const label=String(settings.label||'').trim().slice(0,16);
    if(label===prev)return;
    prev=label;
    if(!label){if(word)word.visible=false;return}
    if(typeof document==='undefined')return;
    if(!word){
      const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
      wordMap=new T.CanvasTexture(canvas);wordMap.colorSpace=T.SRGBColorSpace;
      word=new T.Sprite(new T.SpriteMaterial({map:wordMap,depthWrite:false,transparent:true,toneMapped:false}));
      word.renderOrder=7;root.add(word);
    }
    word.visible=true;
    const c=wordMap.image.getContext('2d');c.clearRect(0,0,768,192);c.save();
    c.font='italic 1000 136px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.translate(384,102);c.scale(Math.min(1,716/c.measureText(label).width),1);
    c.lineWidth=19;c.strokeStyle='#17112e';c.strokeText(label,-5,7);
    c.lineWidth=9;c.strokeStyle=shade.getStyle();c.strokeText(label,0,0);
    const grad=c.createLinearGradient(0,-54,0,49);
    grad.addColorStop(0,'#ffffff');grad.addColorStop(.56,hot.getStyle());grad.addColorStop(.58,hue.getStyle());grad.addColorStop(1,hue.getStyle());
    c.fillStyle=grad;c.fillText(label,0,0);c.globalCompositeOperation='source-atop';
    c.fillStyle='#ffffff78';for(let y=9;y<54;y+=9)for(let x=-372;x<376;x+=9)c.fillRect(x,y,4,4);
    c.fillStyle='#ffffff5e';c.rotate(-.06);
    for(let i=0;i<40;i++)c.fillRect(hash(i)*760-380,hash(i+79)*95-55,15+hash(i+12)*90,1+hash(i+60)*3);
    c.restore();wordMap.needsUpdate=true;
  }
  function set(patch={}){
    Object.assign(settings,patch);hue.set(settings.color);hot.set(settings.hot);shade.set(settings.shade);
    mid.copy(hue).lerp(shade,.53);pale.copy(hue).lerp(hot,.51);
    uniforms.dry.value=settings.brush;uniforms.dots.value=settings.dots;
    if('hot'in patch||'color'in patch||'shade'in patch)prev=null;
    lettering();return api;
  }
  function pose(t,camera){
    const s=settings,a=t*TAU, quality=options.phone?.54:1, amount=s.density*quality;
    const burstFade=burst?clamp((1-t)*3.8):1;
    uniforms.phase.value=t;
    j=0;n=0;
    root.getWorldQuaternion(basis).invert();camera.getWorldQuaternion(camQ);basis.multiply(camQ);
    right.set(1,0,0).applyQuaternion(basis);up.set(0,1,0).applyQuaternion(basis);ahead.set(0,0,1).applyQuaternion(basis);
    pivot.set(0,0,0);
    if(type==='dash'){
      root.updateWorldMatrix(true,false);
      inverse.copy(root.matrixWorld).invert();
      const traced=path.length>1&&path[0].point.distanceToSquared(path[path.length-1].point)>.0001;
      const tail=(f,p)=>traced?pathAt(t*(1-f),p):p.set(-f*(.21+2.45*clamp(2.3*t))*s.spread,.08*sin(5*f),0);
      const fade=clamp((1-t)*2.1);
      for(let i=0;i<Math.round(7+7*amount);i++){
        const b=2.4*i,rad=(i===0?0:.18+.36*hash(i))*s.spread;
        const len=.38+.62*hash(i+11),w=(i<3?.16:.034+.055*hash(i))*fade;
        if(j+38>capacity)break;
        for(let m=0;m<=18;m++){
          const f=m/18,tw=b+f*1.37+a*.41;
          tail(f*len,point);point.y+=rad*sin(tw);point.z+=rad*cos(tw);
          tail(f*len+.025,end);tail(f*len-.025,sample);
          delta.subVectors(end,sample);edge.crossVectors(ahead,delta);
          if(edge.lengthSq()<1e-8)edge.copy(up);
          edge.setLength(w*(.31+.25*sin(Math.PI*f)));
          pair(point,edge,f,i%5===4?2:0,i%4===0?hot:i%2?shade:hue,fade*(i%5===4?clamp(s.comb):.94),i);
        }
      }
      for(let i=0;i<38*amount;i++){
        const f=frac(hash(i)+t*.87);tail(f,center);
        center.y+=(hash(i+30)-.5)*1.42*s.spread;center.z+=(hash(i+9)-.5)*.92;
        stamp(center,.08*sin(i),.13+.36*hash(i),i%4?.04:.19,i%4?3:1,i%3?hue:hot,fade*(1-f)*(i%4?1:clamp(s.dots)),i);
      }
      for(let i=0;i<4;i++)arc(pivot,.47*s.spread,a+i*1.57,1.39,.08,.34,0,0,i%2?hot:hue,fade,i,true);
      flare(pivot,.67*fade,.08,4);
    }else if(type==='jump'||type==='landing'){
      const jump=type==='jump',rise=1-pow(1-t,3),radius=(.12+rise*(jump?.91:1.59))*s.spread;
      const f=clamp(1.43-t*1.55)*burstFade;
      center.set(0,.05,0);
      for(let i=0;i<8;i++){
        const b=i*TAU/8;
        arc(center,radius,b,.73,.17*(1-t),1.565,0,0,i%3?hue:hot,f,i);
        arc(center,radius*.8,b+.12,.57,.12,1.56,0,2,pale,f*clamp(s.comb),i+18);
      }
      for(let i=0;i<Math.round(23*amount);i++){
        const b=i*2.4,r=radius*(.58+.53*hash(i)),sz=(.31+.66*hash(i+2))*(.52+t);
        center.set(r*cos(b),sz*.25+.14*sin(t*3.14),r*sin(b));
        stamp(center,.33*sin(i),sz,sz*.89,5,i%2?mid:shade,.78*f,i);
        center.y+=sz*.21;stamp(center,.3*sin(i),sz*.74,sz*.47,5,hue,.64*f,i+23);
        if(i%3===0)stamp(center,.18,sz*.66,sz*.47,1,hot,clamp(s.dots)*f,i);
      }
      for(let i=0;i<12+amount*21;i++){
        const b=i*2.4,r=radius*(.48+.75*hash(i+13)),h=hash(i)*.83+.37;
        const lift=jump?2.0*rise:.94*sin(t*3.14);
        center.set(r*cos(b),lift*h*.61,r*sin(b));
        axis.set(cos(b)*(jump?.29:.93),jump?-1:.84-1.16*t,sin(b)*(jump?.29:.93)).normalize();
        stroke(center,axis,(jump?1.22:.69)*h*f,.037+hash(i+7)*.105,0,i%3?hue:hot,f,i);
      }
    }else if(type==='fire'||type==='smoke'){
      const fire=type==='fire';
      // Paint large plumes first, then the light-facing secondary shapes.
      for(let layer=0;layer<3;layer++){
        const count=Math.round((fire&&layer===2?3:6)+amount*(fire&&layer===2?4:6));
        for(let i=0;i<count;i++){
          const id=i+29*layer,b=id*2.4,f=frac(t*(fire?2+id%2:1)+hash(id));
          const rad=(.08+.47*hash(id+7))*s.spread*(fire?(1-.87*f)*(1-.19*layer):.53+f);
          const swell=sin(Math.PI*f),w=(.66+hash(id+4)*.6)*(fire?.78-.56*f:.31+.58*f);
          const h=fire?(1.67-.41*layer)*f:(1.94+.24*hash(id))*f;
          center.set(rad*cos(b)+f*(fire?.14:.54)+sin(f*6+b)*.122,h+.07,rad*sin(b));
          const col=layer===0?shade:layer===1?hue:fire?hot:pale;
          const alpha=clamp(3*swell)*(fire?.98:layer===2?.51:.87);
          if(fire){
            const len=w*(1.93+.79*hash(id))*(1-.12*layer);
            center.y+=len*.28;
            stamp(center,1.72+.33*sin(b+f*7),len,w*(.84-.12*layer),6,col,alpha,id);
          }else{
            stamp(center,.48*sin(b+f*4),w*1.34,w,5,col,alpha,id);
          }
          if(i%3===0&&layer>0)stamp(center,.43*sin(b)+1.21,.39,.28,1,layer===2?hot:shade,alpha*clamp(s.dots),id+7);
          if(i%4===1&&layer>0)stamp(center,1.63+.3*cos(b),.36,.093,2,hot,.64*alpha*clamp(s.comb),id);
        }
      }
      for(let i=0;i<amount*37;i++){
        const f=frac(t*(fire?2:1)+hash(i)),b=i*2.4;
        center.set((.54+f*.42)*cos(b)*s.spread+f*.24,.19+2.13*f,sin(b)*.31);
        stamp(center,1.3+.41*sin(b+f*4),(.06+.16*hash(i))*sin(f*3.14),.046,i%2?3:4,i%2?hue:hot,(fire?1:.58)*sin(f*3.14),i);
      }
      pivot.y=.56;
    }else if(type==='energy'){
      core.scale.setScalar(1+.045*sin(a*3));core.rotation.set(.25*sin(a),a,.18*sin(2*a));
      // Off-axis loops circle the core in opposite directions.
      for(let i=0;i<3;i++){
        const turn=i===1?-1:1, tilt=[1.19,.86,1.32][i]+.16*sin(a+i);
        const start=a*turn+2.17*i,roll=[.44,-.84,1.75][i]+.12*cos(a+i);
        const r=(.82+.093*i)*s.spread;
        for(let h=0;h<2;h++){
          const b=start+h*Math.PI;
          arc(pivot,r,b,2.56,.157,tilt,roll,0,shade,.8,13+i+h);
          arc(pivot,r*.984,b+.06,2.22,.107,tilt,roll,0,hue,.96,i+h);
          arc(pivot,r*.96,b+.05,1.38,.038,tilt,roll,0,h===i%2?hot:pale,1,23+i);
          arc(pivot,r*1.117,b+.53,1.15,.118,tilt,roll,2,pale,clamp(.88*s.comb),52+i);
        }
      }
      for(let i=0;i<6;i++){
        const b=a*(i%2?1:-1)+i*2.4;
        arc(pivot,.58+i*.012,b,1.54,.076,.36+.17*i,i,0,i%2?hue:pale,.91,31+i);
      }
      for(let i=0;i<Math.round(10*quality*s.dots);i++){
        const b=i*2.4+a,rad=(.81+.51*hash(i))*s.spread;
        center.set(cos(b)*rad,sin(b)*rad*.78,sin(b+i)*.53);
        stamp(center,b+1.12,.32,.23,1,i%2?hue:mid,.91*clamp(s.dots),i);
      }
    }else if(type==='power'){
      pivot.y=.13*sin(a*2);core.position.copy(pivot);core.rotation.set(0,a,.06*sin(a));core.scale.set(.81,1.34,.81);
      for(let i=0;i<3;i++){
        center.set(0,-.64-.124*i,0);
        const r=(.67+i*.162+.065*sin(a*2+i))*s.spread;
        for(let h=0;h<3;h++){
          const b=a*(i===1?-1:1)+h*TAU/3;
          arc(center,r,b,1.92,.127,1.53,0,0,i===1?mid:hue,.96,h+i);
          arc(center,r*.99,b+.02,1,.043,1.48,0,0,hot,.94,h+41);
        }
      }
      for(let i=0;i<4;i++){
        const b=a+i*1.57;
        arc(pivot,.83*s.spread,b,1.22,.073,.54,.26,0,i%2?hue:hot,.89,i);
        arc(pivot,.925*s.spread,b+.23,.7,.115,.54,.26,2,pale,clamp(s.comb),i+8);
      }
      for(let i=0;i<8*quality*s.dots;i++){
        const f=frac(t+i*.19),b=i*2.4+a;
        center.set(cos(b)*.79*s.spread,f*1.86-.79,sin(b)*.75*s.spread);
        stamp(center,1.5,.42,.17,1,pale,sin(f*3.14)*clamp(s.dots),i);
      }
    }else if(type==='muzzle'){
      const reach=.15+1.85*pow(1-t,2),alpha=clamp((.61-t)*4.2);
      // Layered, forward-directed flame with painted side lobes.
      for(let i=0;i<16;i++){
        const b=i*2.4,r=(i===0?0:.055+hash(i)*.56)*s.spread;
        axis.set(1,cos(b)*r,sin(b)*r).normalize();
        const len=reach*(i===0?1:.28+hash(i+6)*.57);
        center.copy(axis).multiplyScalar(len*.48);
        stroke(center,axis,len,.19+hash(i)*.29,0,i%2?hue:shade,alpha*.84,i);
      }
      for(let i=0;i<6;i++){
        const l=reach*(1-i*.118);
        axis.set(1,.09*sin(i*2.4),.09*cos(i*2.4)).normalize();
        center.copy(axis).multiplyScalar(l*.46);
        stroke(center,axis,l,.4-i*.049,0,i<2?hue:hot,alpha,33+i);
      }
      for(let i=0;i<3;i++){
        center.set(.15+t*.92,0,0);
        arc(center,(.21+t*.75)*s.spread,a+i*2.1,1.91,.135,.07,.3,0,i?hue:hot,alpha,i,true);
        arc(center,(.31+t*.82)*s.spread,a+i*2.1,.99,.126,.07,.3,2,pale,alpha*clamp(s.comb),i+31,true);
      }
      if(alpha>0){center.set(.17,0,0);flare(center,alpha*.84,.16,3)}
    }else{
      const r=(.23+1.54*(1-pow(1-t,3)))*s.spread;
      for(let i=0;i<7;i++){
        const b=i*TAU/7+.51*t;
        arc(pivot,r,b,.78,.23*(1-t),.38,-.54,0,i%2?shade:hue,burstFade,i);
        arc(pivot,r*.96,b,.55,.044,.38,-.54,0,hot,burstFade,i+14);
        arc(pivot,r*1.09,b+.2,.44,.19,.38,-.54,2,pale,burstFade*clamp(s.comb),i+46);
      }
      for(let i=0;i<15;i++){
        const b=i*2.4,l=(.74+hash(i))*clamp(1.-t*1.33)*s.spread;
        center.copy(right).multiplyScalar(cos(b)*l*.43).addScaledVector(up,sin(b)*l*.43);
        stamp(center,b,l,.11+.23*hash(i),0,i%3?hue:hot,clamp(1.5-t*2),i);
      }
      flare(pivot,1.52*clamp(1.-t*1.8),.28,0);
    }
    // Deterministic lifetimes let a paused stroke be edited and replayed.
    const count=solid||type==='muzzle'||type==='impact'?Math.round((burst?52:68)*amount):0;
    for(let i=0;i<count;i++){
      const rnd=hash(i),b=i*2.39996+(solid?a:0),speed=hash(i+157),f=solid?frac(t*(1+i%2)+rnd):clamp(t*(.89+.62*rnd));
      const fade=sin(Math.PI*f),r=(.64+.91*speed)*s.spread;
      let dir=b+.83,len=.06+.23*rnd;
      if(type==='energy'){
        const radius=r*(1.27-.44*f);
        center.set(radius*cos(b),radius*sin(b)*.91,radius*.57*sin(i*5+a));
        dir=b+1.26;
      }else if(type==='power'){
        center.set(cos(b)*r*.76,-.9+2.29*f,sin(b)*r*.76);
        dir=1.57+.09*cos(b);len*=1.56;
      }else{
        const muzzle=type==='muzzle',extent=(.25+1.94*(1-pow(1-f,2)))*(.38+.73*speed);
        axis.set(muzzle?.41+speed:cos(b),muzzle?cos(b)*s.spread*.51:sin(b),sin(i*5)*.47);
        if(!muzzle)axis.multiplyScalar(s.spread);
        center.copy(axis).multiplyScalar(extent);center.y-=.54*f*f;
        dir=Math.atan2(axis.dot(up)-f*.33,axis.dot(right));
        len*=2.4*(1.-f);
        if(i%5===0&&s.dots>0)stamp(center,dir,.32,.214,1,i%3?mid:hue,fade*clamp(s.dots),i);
      }
      const col=i%4===0?hot:i%3===0?shade:hue;
      if(i%11===0&&solid)flare(center,.07+.17*fade,.24,20+i);
      else stamp(center,dir,len*(.29+fade),(.025+.057*speed)*fade,i%4===0?3:i%3?0:4,col,clamp(2.4*fade)*burstFade,i+58);
    }
    geo.setDrawRange(0,n);
    for(const attr of [xyz,uv,ink,mark,idx]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,attr===idx?n:j*attr.itemSize);attr.needsUpdate=true;
    }
    const flash=burst?pow(1-t,3):type==='fire'?.81+.1*cos(5*a)+.087*sin(9*a):.78+.22*cos(2*a);
    light.position.copy(pivot);if(type==='muzzle')light.position.x=.35;
    root.localToWorld(light.position);root.getWorldScale(worldScale);
    light.radius=2.65*worldScale.x;light.intensity=s.spill*flash;light.enabled=light.intensity>.002;
    if(word){
      word.position.set(0,(type==='fire'||type==='smoke'?2.32:1.19)+(burst?.74*t:.09*sin(a*2)),0);
      word.scale.set(1.9,.475,1);word.material.rotation=.09;word.material.opacity=burstFade;
    }
  }
  function seek(phase,camera){
    const t=Math.max(0,Math.min(1,phase));
    elapsed=t*settings.duration;active=settings.loop||t<1;
    root.visible=active;root.scale.setScalar(settings.size);
    if(active)pose(t,camera);else light.enabled=false;
    return api;
  }
  function trace(f){
    if(path.length&&f<path[path.length-1].t)path.length=0;
    if(!path.length||f-path[path.length-1].t>=.007){
      path.push({t:f,point:root.getWorldPosition(new V())});
    }
  }
  function update(dt,camera){
    if(!active)return api;
    const t=(elapsed+Math.max(0,dt)*settings.speed)/Math.max(.01,settings.duration);
    if(type==='dash')trace(settings.loop?t%1:t);
    return seek(settings.loop?t%1:t,camera);
  }
  function restart(){elapsed=0;active=true;path.length=0;return api}
  function dispose(){
    root.removeFromParent();light.enabled=false;active=false;
    for(const mesh of [core,batch])if(mesh){mesh.geometry.dispose();mesh.material.dispose()}
    word?.material.dispose();wordMap?.dispose();
  }
  const api={root,light,settings,set,seek,trace,update,restart,dispose,get active(){return active},get phase(){return elapsed/settings.duration}};
  root.visible=false;return set();
}



// A world-space trail batch for skinning, morphs and ordinary node animation.
// Attach the returned mesh to the scene and call update AFTER the mixer.
export function motionBrushes(root,options={}){
  const s={length:.24,width:.048,amount:.72,response:1.15,particles:.68,dots:.76,
    comb:.6,color:'#65e9ff',tint:.34,brush:.89,...options};
  const V=T.Vector3,phone=!!options.phone,budget=phone?42:96,H=26;
  let seed=4291;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const a=new V(),b=new V(),c=new V(),tmp=new V(),offset=new V(),prev=new V(),now=new V(),older=new V();
  const inst=new T.Matrix4(),inv=new T.Matrix4();
  const pool=[];
  // SkinnedMesh refreshes its inverse bind matrix in updateMatrixWorld.
  // Calling only Object3D.updateWorldMatrix can count the parent's transform twice.
  function syncPose(){
    root.parent?.updateWorldMatrix(true,false);
    root.updateMatrixWorld(true);
  }
  syncPose();
  // Bound setup work on large assets. Sample triangles by world area.
  let area=0;
  const parts=[];
  root.traverseVisible(o=>{
    if(!o.isMesh||o.userData.gouacheEdge||o.userData.gouacheTrim||o.userData.stage||o.isBatchedMesh||!o.geometry.attributes.position)return;
    if(s.only&&s.only!==o)return;
    parts.push(o);
  });
  const jobs=parts.reduce((n,o)=>n+(o.isInstancedMesh?Math.min(o.count,96):1),0);
  for(const o of parts){
    const g=o.geometry,pos=g.attributes.position,idx=g.index;
    const count=Math.floor((idx?.count??pos.count)/3);
    const step=Math.max(1,Math.ceil(count*Math.max(1,jobs)/16000));
    const vertex=k=>idx?idx.getX(k):k;
    for(let q=0;q<(o.isInstancedMesh?Math.min(o.count,96):1);q++){
      const instance=o.isInstancedMesh?Math.floor(q*o.count/Math.min(96,o.count)):null;
      if(instance!=null){o.getMatrixAt(instance,inst);inst.premultiply(o.matrixWorld)}else inst.copy(o.matrixWorld);
      for(let t=0;t<count;t+=step){
        const n=Math.min(count-t,step),i=3*(t+Math.floor(rand()*n));
        const ids=[vertex(i),vertex(i+1),vertex(i+2)];
        a.fromBufferAttribute(pos,ids[0]).applyMatrix4(inst);b.fromBufferAttribute(pos,ids[1]).applyMatrix4(inst);c.fromBufferAttribute(pos,ids[2]).applyMatrix4(inst);
        let weight=b.sub(a).cross(c.sub(a)).length()*n;
        // A GLB burst can start at zero scale, then grow into view.
        if(weight===0){
          a.fromBufferAttribute(pos,ids[0]);b.fromBufferAttribute(pos,ids[1]);c.fromBufferAttribute(pos,ids[2]);
          weight=b.sub(a).cross(c.sub(a)).length()*n;
        }
        if(!(weight>1e-14))continue;
        area+=weight;pool.push({area,mesh:o,ids,instance});
      }
    }
  }
  const samples=[];
  for(let i=0;i<budget&&pool.length;i++){
    const x=(i+rand())/budget*area;
    let lo=0,hi=pool.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(pool[mid].area<x)lo=mid+1;else hi=mid}
    const {mesh,ids,instance}=pool[lo],u=Math.sqrt(rand()),v=rand();
    const rgb=(Array.isArray(mesh.material)?mesh.material[0]:mesh.material)?.color?.clone()||new T.Color();
    if(mesh.geometry.attributes.color)rgb.multiply(new T.Color().fromBufferAttribute(mesh.geometry.attributes.color,ids[0]));
    samples.push({mesh,ids,instance,weights:new V(1-u,u*(1-v),u*v),rgb,seed:rand(),phase:rand(),kind:rand(),p:new V(),history:Array.from({length:H},()=>new V())});
  }
  pool.length=0;
  function locate(pt,out){
    const {mesh,ids,weights,instance}=pt;
    out.copy(mesh.getVertexPosition(ids[0],a)).multiplyScalar(weights.x)
       .addScaledVector(mesh.getVertexPosition(ids[1],b),weights.y)
       .addScaledVector(mesh.getVertexPosition(ids[2],c),weights.z);
    if(instance!=null){mesh.getMatrixAt(instance,inst);out.applyMatrix4(inst)}
    return out.applyMatrix4(mesh.matrixWorld);
  }
  // The local +X direction is the first triangle edge. Ignore collapsed
  // faces rather than creating an invalid orientation during a scale key.
  const frame=new T.Matrix4();
  function orientation(pt,out){
    const {mesh,ids,instance}=pt;
    mesh.getVertexPosition(ids[0],a);mesh.getVertexPosition(ids[1],b);mesh.getVertexPosition(ids[2],c);
    if(instance!=null){mesh.getMatrixAt(instance,inst);inst.premultiply(mesh.matrixWorld)}else inst.copy(mesh.matrixWorld);
    a.applyMatrix4(inst);b.applyMatrix4(inst).sub(a);c.applyMatrix4(inst).sub(a);
    a.crossVectors(b,c);
    if(a.lengthSq()<1e-20||b.lengthSq()<1e-16)return false;
    b.normalize();a.normalize();c.crossVectors(a,b);
    out.setFromRotationMatrix(frame.makeBasis(b,c,a));return true;
  }
  const cap=budget*32,g=new T.BufferGeometry(),index=new T.BufferAttribute(new Uint16Array(cap*3),1).setUsage(T.DynamicDrawUsage);
  const attribute=(name,size)=>{
    const data=new T.BufferAttribute(new Float32Array(cap*size),size).setUsage(T.DynamicDrawUsage);g.setAttribute(name,data);return data;
  };
  const xyz=attribute('position',3),uv=attribute('uv',2),ink=attribute('ink',4),mark=attribute('mark',2);
  g.setIndex(index);g.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({vertexShader:fxVertex,fragmentShader:fxFragment,
    uniforms:{paper:{value:brushes()},dry:{value:s.brush}},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false});
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=5;mesh.userData.stage=true;mesh.name='Gouache motion paint';
  let head=-1,used=0,time=0,j=0,k=0;
  const stamps=new Float64Array(H),eye=new V(),tangent=new V(),side=new V(),pigment=new T.Color(),tint=new T.Color(),viewPos=new V();
  function pair(p,d,u,type,id,opacity){
    for(let sign=-1;sign<=1;sign+=2){
      tmp.copy(p).addScaledVector(d,sign).applyMatrix4(inv);
      xyz.setXYZ(j,tmp.x,tmp.y,tmp.z);uv.setXY(j,u,sign>0?1:0);
      ink.setXYZW(j,pigment.r,pigment.g,pigment.b,opacity);mark.setXY(j++,type,id);
    }
    if(u>0){
      index.setXYZ(k,j-4,j-3,j-2);index.setXYZ(k+3,j-2,j-3,j-1);k+=6;
    }
  }
  function past(sample,seconds,out){
    const at=time-seconds;
    let later=sample.p,laterT=time;
    for(let m=0;m<used;m++){
      const n=(head-m+H)%H,earlier=sample.history[n];
      if(stamps[n]<=at)return out.copy(earlier).lerp(later,(at-stamps[n])/Math.max(1e-7,laterT-stamps[n]));
      later=earlier;laterT=stamps[n];
    }
    return out.copy(later);
  }
  function capture(dt){
    syncPose();
    time+=Math.max(0,dt);
    const commit=!used||time-stamps[head]>=Math.max(.006,s.length/(H-2))-.000001;
    if(commit){head=(head+1)%H;used=Math.min(used+1,H);stamps[head]=time}
    for(const sample of samples){
      locate(sample,sample.p);
      if(commit)sample.history[head].copy(sample.p);
    }
    return api;
  }
  function render(camera){
    j=0;k=0;mat.uniforms.dry.value=s.brush;tint.set(s.color);
    camera.getWorldPosition(viewPos);mesh.updateWorldMatrix(true,false);inv.copy(mesh.matrixWorld).invert();
    const age=used?Math.min(s.length,time-stamps[(head+H-used+1)%H]):0;
    const steps=phone?5:9;
    if(age>.0001)for(const sample of samples){
      const {seed,kind,phase,p}=sample;
      if(seed>s.amount&&kind>s.particles)continue;
      const span=age*(.46+.54*phase);
      past(sample,span,older);past(sample,span*.5,prev);
      const travel=p.distanceTo(prev)+prev.distanceTo(older),move=Math.min(1,travel/Math.max(span,.013)*s.response*.49);
      if(move<.033||travel<.003)continue;
      const w=s.width*(.48+phase)*Math.sqrt(move);
      pigment.copy(sample.rgb).lerp(tint,Math.min(1,s.tint*(.24+phase*1.46))).multiplyScalar(.89+kind*1.54);
      if(seed<=s.amount){
        const comb=kind<.22*s.comb;
        prev.copy(p);
        for(let m=0;m<=steps;m++){
          const f=m/steps;
          past(sample,span*f,now);past(sample,span*(f+1/steps),older);
          tangent.subVectors(older,prev);
          eye.subVectors(viewPos,now).normalize();
          side.crossVectors(eye,tangent).setLength(w*(comb?1.34:.54)*(1-.55*f));
          prev.copy(now);
          now.addScaledVector(eye,w*.29);
          pair(now,side,f,comb?2:0,seed*83,.94*move*(1-f*f));
        }
      }
      if(kind<=s.particles){
        const t=(time/Math.max(.05,s.length)*.71+phase)%1;
        past(sample,t*age,now);past(sample,(t+.15)*age,older);
        eye.subVectors(viewPos,now).normalize();
        tangent.subVectors(older,now).normalize();side.crossVectors(eye,tangent).normalize();
        if(side.lengthSq()<.1)continue;
        const isDots=seed<.43*s.dots;
        offset.copy(side).multiplyScalar((phase-.5)*s.width*(1+t*10)).addScaledVector(eye,w*.59);
        now.add(offset);tangent.crossVectors(side,eye).setLength(w*(isDots?2.3:1.3));
        side.multiplyScalar(w*(isDots?1.55:.4));
        const alpha=Math.sin(Math.PI*t)*move;
          pigment.multiplyScalar(1.25);
          now.sub(tangent);pair(now,side,0,isDots?1:3,phase*41,alpha);
        now.addScaledVector(tangent,2);pair(now,side,1,isDots?1:3,phase*41,alpha);
      }
    }
    g.setDrawRange(0,k);
    if(k)for(const attr of [xyz,uv,ink,mark,index]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,attr===index?k:j*attr.itemSize);attr.needsUpdate=true;
    }
    return api;
  }
  function clear(){used=0;time=0;head=-1;g.setDrawRange(0,0);return api}
  function dispose(){mesh.removeFromParent();g.dispose();mat.dispose()}
  const api={mesh,samples,settings:s,locate,orientation,syncPose,capture,render,clear,dispose,
    update(dt,camera){return capture(dt).render(camera)},set(patch){Object.assign(s,patch);return api}};
  return api;
}

