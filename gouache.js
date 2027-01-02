// Gouache: the user's painterly shader (Gouache-kit, 31 Dec 2026), cut down to what SUNBURNT draws.
// The kit's brushes, pigment, face mask and raised strokes are unchanged; the light is the game's own (paintShade, PAINT_GLSL in index.html).
import * as T from 'three';

// the Courier preset at full strength, with a slim edge light and raised strokes that are tall but short (PAINT_DEF)
const STYLE = { broad: .71, detail: .12, angle: 32, scatter: .9, stretch: 1, jitter: .49, coverage: 1, relief: .32, bands: 3, softness: .18, cel: .93, rimBrush: .85, ink: .34, portrait: 1, planes: .35, warmth: .22 };
const ALPHA = .86, MOST = 1.2;
// what GRÁFICOS can change while playing: raised strokes (height, length, amount), brush size, brush texture, colour variation, edge light width,
// edge light from the map's lamps, printed dots, comb cuts and chips, violet in the shadows, pen lines and coloured shadows on characters, brushwork on architecture, marks inside the light beams
export const PAINT_DEF = { lift: 2, reach: .5, amount: .59, scale: 1.98, impasto: .54, chroma: .96, rimWidth: .2, lampRim: 3.2, dots: 1, cuts: 1, hue: .5, ink: .6, wash: .35, wall: 1, rays: 1 };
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

// ---- the kit's printed marks (dots, comb cuts, chips, wine-to-violet shadows, stepped lamp pools), shared by characters and architecture.
// The only changes: planes that face away are skipped, and pixel sizes come in from outside so the marks can sit behind a distance test
const PRINT = `
uniform float k_dots, k_cuts, k_hue, k_lampRim;
const float WARM=.59, REF=1.25; // REF: how bright a lamp pool is when it counts as fully lit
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
  float d=0.; // a plane that hardly faces the surface is skipped
  if(w.x>.02)d+=w.x*dots2(p.zy,widthM.zy,r);
  if(w.y>.02)d+=w.y*dots2(p.xz+3.71,widthM.xz,r);
  if(w.z>.02)d+=w.z*dots2(p.xy+8.51,widthM.xy,r);
  return d;
}
float screenPaint(vec3 p,vec3 fp,vec3 w,float pitch,float radius,float distanceM){
  float l=clamp(log2(max(1.,distanceM/4.)),0.,3.);
  float spacing=max(.0001,pitch)*exp2(floor(l));
  vec3 grid=p/spacing, footprint=fp/spacing;
  float k=smoothstep(.35,.93,fract(l)),d=0.; // a scale that adds nothing is skipped
  if(k<1.)d+=(1.-k)*dotLayer(grid,footprint,w,radius);
  if(k>0.)d+=k*dotLayer(grid*.5,footprint*.5,w,radius);
  return d;
}
vec2 tools2(vec2 uv,float px){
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
vec2 accents(vec3 p,vec3 fp,vec3 w){
  vec2 d=vec2(0.);
  if(w.x>.02)d+=w.x*tools2(p.zy,max(fp.z,fp.y));
  if(w.y>.02)d+=w.y*tools2(p.xz+3.71,max(fp.x,fp.z));
  if(w.z>.02)d+=w.z*tools2(p.xy+8.51,max(fp.x,fp.y));
  return d;
}
vec3 shadePigment(vec3 c,float l,float amount){
  float d=1.-smoothstep(.12,.79,l);
  float v=1.-smoothstep(.015,.34,l);
  vec3 wine=c*vec3(1.14,.43,.72)+energy(c)*vec3(.06,.0,.024);
  vec3 violet=c*vec3(.44,.36,.86)+energy(c)*vec3(.105,.028,.295)+vec3(.012,.003,.028);
  vec3 q=mix(wine,violet,v);q*=mix(1.,min(energy(c)/max(energy(q),.0001),2.2),.8); // the game's levels are at night: the shadow turns violet but keeps most of its brightness
  return mix(c,q,d*amount);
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
  return tint*(.059*WARM*fade*poolFringe(pool)*smoothstep(.155,.355,dab));
}
float warmSeam(float v){return smoothstep(.08,.116,v)*(1.-smoothstep(.124,.16,v));}
float windowAt(float l,float at,float span){return 1.-smoothstep(span*.2,span,abs(l-at));}
float fadeAt(float z,float far){return 1.-smoothstep(far*.66,far,z);}
// the summed lamps, painted: steps with a brushed edge, dry stamps where the pool ends. Beyond REF the light goes on growing
// rough: how far the brush breaks the steps; architecture takes less, or big floors turn to camouflage
vec3 paintPool(vec3 albedo,vec3 rgb,float mark,float dab,float fade,float rough,out float v){
  float e=energy(rgb);v=e/REF;
  float s=mix(min(v,1.),washSteps(v,mark,3.,rough),mix(.35,.71,smoothstep(.3,.76,rough)))*smoothstep(0.,.055,v);
  s=softenPool(s,min(v,1.),v)+max(v-1.,0.);
  return albedo*rgb/max(e,.001)*s*REF+poolStamp(rgb/REF,v,dab,fade);
}
`;

// ---- painted light beams: slanted strips that end in square stamps, dot islands, comb cuts and arcs (beamPatch), for the lamp halos and the sky shafts
export const RAYS = `
uniform sampler2D uRayAtlas; uniform float k_rays;
#define uRayBars (1.42*k_rays)
#define uRayDots (.81*k_rays)
#define uRayCuts (1.1*k_rays)
#define uRayArcs (1.3*k_rays)
#define uRayBrush min(1.,.98*k_rays)
const float uRayPitch=.046,uRayLength=1.,uRayTilt=8.;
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
    cut=airCuts(p/.54,pixel/.54,density)*uRayCuts;
    arc=arcCuts(plane,slope,pixel,seed,density)*uRayArcs;
  float body=power*textureInk*max(.09,1.+min(dots,0.));
  vec3 hot=mix(lamp,vec3(max(lamp.r,max(lamp.g,lamp.b))),.19);
  return lamp*body+hot*power*(max(0.,dots)+cut*1.95+bars.x+arc*3.9);
}
`;
export const rayUniforms = () => { brushes(); return { uRayAtlas: { value: atlas }, k_rays: U.k_rays }; };

// ---- architecture: dry brush over the packs' own textures, then the marks. World space, so the paint runs on across merged and instanced walls
const WALL = `
uniform sampler2D paintAtlas; uniform float k_wall;
${PRINT}
float surfaceGrain; vec4 wallB; vec3 wallP,wallW,wallFp;
void wallPigment(inout vec3 albedo,vec3 p,vec3 n){
  wallP=p;wallW=planesOf(n);wallFp=fwidth(p);
  vec3 t=p/2.36;vec4 b=vec4(0.);float lod=log2(max(wallFp.x,max(wallFp.y,wallFp.z))*150.); // the mip by hand: gradients can't be taken inside a branch
  if(wallW.x>.02)b+=wallW.x*textureLod(paintAtlas,t.zy+vec2(.31,.27),lod);
  if(wallW.y>.02)b+=wallW.y*textureLod(paintAtlas,t.xz+.616,lod);
  if(wallW.z>.02)b+=wallW.z*textureLod(paintAtlas,t.xy,lod);
  b=b/max(.001,step(.02,wallW.x)*wallW.x+step(.02,wallW.y)*wallW.y+step(.02,wallW.z)*wallW.z)-.5;
  wallB=b;surfaceGrain=(.71*b.a+.42*b.g+.21*b.r)*min(k_wall,1.3);
  albedo*=max(vec3(.09),vec3(1.)+k_wall*(.25*(b.a*vec3(.92,.76,1.43)+b.g*vec3(-.13,.5,.68))+.28*(.55*b.r+.25*b.g+.31*b.b)));
}
// c: lit colour; direct: moon or sun reaching here; local, pool: the lamps; form: how curved the surface is (0 flat)
vec3 wallMarks(vec3 c,vec3 albedo,vec3 N,vec3 V,float direct,vec3 local,float pool,vec3 lampRim,float glint,float rough,float form){
  float z=length(vViewPosition),l=clamp(direct+pool,0.,1.),facing=clamp(dot(N,V),0.,1.);
  float inv=1./max(.0001,length(wallFp)),variation=clamp((fwidth(l)+.18*fwidth(energy(albedo)))*inv*1.38,0.,1.);
  float boundary=clamp(max(fwidth(l)*7.,fwidth(energy(albedo))*5.),0.,1.);
  float fringe=poolFringe(pool)*(1.-smoothstep(.14,.46,direct));
  c=shadePigment(c,l,k_hue*(1.-.48*fringe));
  form*=1.-smoothstep(.006,.022,length(wallFp)); // a rail thinner than a few pixels would sparkle
  c+=min(lampRim,vec3(1.6))*(.12+1.1*albedo)*mix(.038,.88,form)*paintedRimShape(1.-facing,facing,clamp(surfaceGrain*1.65,-.85,.85),.32,.91);
  float fade=fadeAt(z,27.);if(fade<=0.)return c;
  float stroke=surfaceGrain*.76*smoothstep(0.,.15,l),value=clamp(l+.105*stroke,0.,1.);
  vec3 hue=local/max(energy(local),.001);
  float line=warmSeam(max(0.,direct+.06*stroke))*smoothstep(.02,.08,direct)*(1.-smoothstep(0.,.26,pool));
  c+=WARM*line*(vec3(.158,.022,.004)+albedo*vec3(.35,.049,.012));
  float metal=1.-rough,edge=pow(1.-facing,3.),highlight=max(glint*metal,edge*metal*smoothstep(.2,.74,l));
  c+=(.055+.245*metal)*smoothstep(.63,.87,highlight+.15*stroke)*hue*min(k_cuts,1.);
  if(k_dots>0.){
    float dark=windowAt(value,.31,.18)*variation,bright=max(windowAt(value,.715,.16),.13*windowAt(pool,.94,.22))*variation;
    float border=fringe*.82*smoothstep(-.19,.10,-wallB.a+.24*wallB.g);
    float r=mix(.372-.24*l,.115+.187*l,smoothstep(.45,.70,l));
    r=mix(r,.336*smoothstep(.01,.18,pool),smoothstep(0.,.055,border)*(1.-smoothstep(.175,.22,pool)));
    if(max(dark,max(bright,border))>.01){
      float d=screenPaint(wallP,wallFp,wallW,.064,r,z)*fade*.85*k_dots*(1.+.16*smoothstep(.015,.115,pool));
      c=mix(c,c*vec3(.32,.26,.53),clamp(d*dark*(1.-border),0.,1.));
      c+=d*(bright*(.12+.24*c)+border*hue*(.16+.24*albedo));
    }
  }
  if(k_cuts>0.){
    float stopLine=max(max(windowAt(value,.129,.069),windowAt(value,.34,.076)),windowAt(value,.669,.064));
    float shine=smoothstep(.54,.84,max(highlight,max(edge*.91,l*variation*.98)))*smoothstep(.16,.47,l),flake=max(boundary,stopLine*variation);
    if(max(shine,flake)>.01){
      vec2 a=accents(wallP/.78,wallFp/.78,wallW)*fade*k_cuts;
      c+=.55*a.x*shine*(.14+.38*c);
      c=mix(c,c*vec3(1.18,.95,.91)+vec3(.105,.043,.016),clamp(.54*a.y*flake,0.,1.));
    }
  }
  return c;
}
`;
export function wallPaint() { brushes(); return { u: { ...U, paintAtlas: { value: atlas } }, pars: WALL }; }

// ---- painted bulbs: a hot core inside flat bands of the lamp's own colour
export function paintBulb(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 bN,bV,bW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 bn=normal; vec4 bw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        bn=mat3(instanceMatrix)*bn; bw=instanceMatrix*bw;
      #endif
      bN=normalMatrix*bn; bV=-mvPosition.xyz; bW=(modelMatrix*bw).xyz;`);
    s.fragmentShader = 'varying vec3 bN,bV,bW;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 u=bW*4.; float band=abs(dot(normalize(bN),normalize(bV)))+sin(u.x*13.+u.y*16.)*.039+sin(u.y*33.)*.021;
        vec3 hot=outgoingLight; float peak=max(hot.r,max(hot.g,hot.b));
        outgoingLight=hot*(.48+.45*smoothstep(.14,.18,band)+.35*smoothstep(.46,.52,band));
        outgoingLight=mix(outgoingLight,mix(hot,vec3(1.,.925,.7)*peak,.55),smoothstep(.67,.72,band))+peak*1.4*smoothstep(.86,.95,band); } // the core is brighter than the picture can show: it burns white and glows
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'paintBulb'; return m;
}
// ---- corner strokes: short dabs that ride the hard edges of a building. segs: [a, b, n1, n2, colour], n1 and n2 the two faces that meet there
export function cornerStrokes(segs, budget) {
  let seed = 928, sum = 0; const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296), at = segs.map((s) => (sum += s[0].distanceTo(s[1]))), pos = [], nor = [], col = [], uv = [], warm = new T.Color(0xf8bc85), c = new T.Color(), v = new T.Vector3(), up = new T.Vector3(), p = new T.Vector3();
  for (let i = 0; i < budget; i++) {
    const k = rand() * sum; let lo = 0, hi = at.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (at[m] < k) lo = m + 1; else hi = m; }
    const [a, b, n1, n2, cc] = segs[lo], flip = rand() < .5, n = flip ? n1 : n2, L = a.distanceTo(b), len = Math.min(L, .34 * (.35 + rand() * .85));
    v.subVectors(b, a).normalize(); up.copy(flip ? n2 : n1).multiplyScalar(-.026 * (.5 + rand())); const back = p.crossVectors(up, v).dot(n) < 0, s0 = rand() * (L - len); // back: wind the dab the other way, so it faces out c.set(cc).lerp(warm, .45);
    for (const [x, y] of [[0, -.13], [.45, 1], [1, .07], [0, -.13], [1, .07], [.59, -.29]]) { p.copy(a).addScaledVector(v, s0 + len * (back ? 1 - x : x)).addScaledVector(up, y).addScaledVector(n, .006); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); uv.push(0, 0); }
  }
  const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return g;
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
${PRINT}
uniform float g_scale, k_scale, k_impasto, k_chroma, k_rimWidth, k_ink, k_wash;
vec3 artNormal, artBase; float artNoise;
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
float paintedNoise, paintDab, rimMark, silhouette, softenSkin, eyeGuard;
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
// an edge light broken by the brush: scumbled wash, body and tips. gouEdge is the shape on the silhouette, gouGate the side a light falls on
float gouEdge(vec3 N, vec3 V) { return paintedRimShape(silhouette, dot(V, N), rimMark, k_rimWidth, g_rimBrush) * (1. - .48 * softenSkin - .48 * eyeGuard); }
float gouGate(float nl) { return smoothstep(-.21, .68, nl) * mix(.46, 1., smoothstep(.05, .87, abs(nl))); }

float paintLit,paintSpec,paintPoolV,paintMetal,cheekAllowance; vec3 paintRim;
uniform float g_unit; // metres per unit of the model's rest pose
vec3 gouMarks(vec3 color){
  vec3 p=paintPos*g_unit,fp=fwidth(p),w=planesOf(normalize(paintNormal));
  float z=length(vViewPosition),fade=fadeAt(z,27.),l=clamp(paintLit+paintPoolV,0.,1.),safe=1.-step(.001,softenSkin),v=paintPoolV;
  float fl=fwidth(l),changeRate=clamp(fl/max(.0001,length(fp))*1.7,0.,1.),change=max(fl*6.,fwidth(energy(color))*3.);
  vec3 c=shadePigment(color,l,k_hue*.8*(1.-.35*softenSkin)); // the face darkens with the rest, or it looks like a mask
  if(fade<=0.)return c;
  float highlight=max(paintSpec,max((paintLit+v)*.86,silhouette*paintMetal));
  if(k_dots>0.){
    float dark=windowAt(l,.31,.197)*changeRate,bright=windowAt(l,.736,.165)*changeRate,pool=poolFringe(v)*.82*smoothstep(-.18,.11,.5-paintKey.x);
    float radius=mix(.41-.24*l,.096+.213*l,smoothstep(.45,.76,l));
    radius=mix(radius,.34*smoothstep(0.,.16,v),smoothstep(0.,.05,pool)*(1.-smoothstep(.18,.25,v)));
    float near=max(dark,max(bright,max(pool,windowAt(v,.94,.22)*changeRate))),d=near>.01?screenPaint(p,fp,w,.0377,radius,z)*fade:0.,amount=safe*1.1*k_dots*(1.+.16*smoothstep(.015,.115,v));
    float pale=max(max(bright,pool),.13*windowAt(v,.94,.22)*changeRate)*amount,deep=dark*amount*(1.-pool)+.105*.28*k_dots*cheekAllowance*dark;
    c=mix(c,c*vec3(.22,.19,.49),clamp(d*deep,0.,1.));
    c+=d*pale*(vec3(.185,.109,.075)+c*.31);
  }
  if(k_cuts>0.){
    change=max(change,changeRate*max(windowAt(l,.31,.095),windowAt(l,.71,.087)));
    vec2 mark=accents(p/.377,fp/.377,w)*fade*safe*k_cuts;
    c+=.85*mark.x*smoothstep(.49,.84,highlight)*(.48*color+vec3(.32,.211,.134));
    vec3 fleck=mix(c*vec3(.68,.42,.88),c*vec3(1.32,.92,.64)+vec3(.19,.067,.031),step(.46,l));
    c=mix(c,fleck,clamp(.63*mark.y*change,0.,1.));
  }
  return c;
}
// the kit's ink and shadow controls (finishArt): shadows washed with violet, folds darkened, a dry pen on outlines and inside edges. The face stays clean, and the pen gives way where a light paints the edge
vec3 penAndWash(vec3 c) {
  float facing = clamp(abs(dot(artNormal, normalize(vViewPosition))), 0., 1.), crease = smoothstep(.055, .36, length(fwidth(artNormal))), guard = 1. - softenSkin, light = clamp(paintLit + paintPoolV, 0., 1.);
  float dark = 1. - smoothstep(.035, .69, light + artNoise * .15);
  const vec3 tint = vec3(.305, .0935, 1.), pen = vec3(.0185, .0056, .0307); // the kit's #6537ab at full strength and #251331, linear
  c = mix(c, c * (.46 + .60 * tint) + tint * (dot(c, vec3(.22, .69, .09)) * .18), clamp(k_wash * dark * guard, 0., 1.));
  c *= 1. - min(.81, k_wash * .7 * guard * crease * (.22 + .58 * dark));
  float width = .25 * (1. + artNoise * .35), aa = clamp(fwidth(facing), .004, .12), edge = 1. - smoothstep(width - aa, width + aa, facing);
  float dry = mix(1., smoothstep(-.48, .03, artNoise + .155), .43), inside = max(crease, smoothstep(.14, .59, length(fwidth(artBase)))) * .55;
  float lit = smoothstep(.08, .4, energy(paintRim));
  return mix(c, pen * (.62 + .61 * light) + .078 * c, clamp(k_ink * max(edge, inside) * dry * guard * (1. - lit), 0., 1.));
}
// coloured lamps turned skin to lava and eyes to skin: on a face part of the light's hue gives way to its brightness, most of it in the eyes and teeth
vec3 faceLight(vec3 c) {
  vec3 w = vec3(.299, .587, .114); float pale = 1. - smoothstep(.3, .6, 1. - min(artBase.r, min(artBase.g, artBase.b)) / max(.001, max(artBase.r, max(artBase.g, artBase.b))));
  return mix(c, artBase * dot(c, w) / max(.02, dot(artBase, w)), .5 * softenSkin + .38 * eyeGuard * pale);
}
vec3 gouInk(vec3 c) { if (softenSkin > 0.) c = faceLight(c); if (k_ink + k_wash > 0.) c = penAndWash(c); return mix(c, vec3(.016, .007, .016) + .32 * paintRim, smoothstep(.84, .94, silhouette + rimMark * .105) * smoothstep(-.32, .12, .14 - rimMark) * g_ink * (1. - .96 * softenSkin)); }
`;
const surface=`
  artNormal=normal; artBase=diffuseColor.rgb;
  ${portraitZones}
  cheekAllowance=0.;
  if(faceBlend>0.){
    float jaw=smoothstep(1.05,1.56,f.x)*smoothstep(-2.83,-2.26,f.y)*(1.-smoothstep(-1.41,-.8,f.y));
    float cheeks=max(cheek,jaw)*smoothstep(.72,.94,f.x)*(1.-smoothstep(-.71,-.48,f.y));
    cheekAllowance=faceBlend*cheeks*(1.-step(.001,keep));
  }
  vec3 q=paintPos/max(.001,(g_scale*k_scale));
  vec3 weights=pow(abs(normalize(paintNormal)),vec3(6.));
  weights/=max(dot(weights,vec3(1.)),.0001);
  vec4 brush;
  {
    vec3 kx,ky,kz;
    vec4 bx=strokes(q.zy+vec2(.517,.263),kx),by=strokes(q.xz+vec2(.238,.751),ky),bz=strokes(q.xy,kz);
    brush=weights.x*bx+weights.y*by+weights.z*bz;
    paintKey=weights.x*kx+weights.y*ky+weights.z*kz;
  }
  artNoise=(brush.a-.5)*.72+(brush.b-.5)*.68;
  float mask=smoothstep(.94-g_coverage,1.0-g_coverage,mix(brush.z,brush.w,g_broad));
  vec4 b=(brush-.5)*mask;
  float stroke=b.z*2.*k_impasto;
  b.x+=stroke*.24;
  paintedNoise=(b.x+.32*b.y+.17*b.z*g_detail)*g_relief*3.;
  softenSkin=faceBlend;
  if(portraitBound>.5){ // neck and ears: skin-coloured and close to the face, so they match it
    float hi=max(artBase.r,max(artBase.g,artBase.b)),sat=1.-min(artBase.r,min(artBase.g,artBase.b))/max(.001,hi);
    softenSkin=max(softenSkin,smoothstep(.2,.32,sat)*(1.-smoothstep(.86,.95,sat))*smoothstep(.1,.22,hi)*step(artBase.b,artBase.g)*step(artBase.g,artBase.r)*(1.-smoothstep(4.2,5.6,length((fp-vec3(0.,-2.6,-1.5))*vec3(1.25,1.,.9)))));
  }
  eyeGuard=faceBlend*keep;paintDab=(b.z+.28*b.w)*(1.-smoothstep(0.,.1,faceBlend));
  float paintWeight=1.-max(softenSkin*.84,faceBlend*(.84+.16*keep));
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
  const u = { ...U, paintAtlas: { value: atlas }, paintKeys: { value: strokeKeys }, g_scale: { value: 1 }, g_unit: { value: 1 }, portraitFrame: { value: new T.Matrix4() }, portraitBound: { value: 0 } };
  return { u, vertex: (s) => 'varying vec3 paintPos,paintNormal;\n' + s.replace('#include <begin_vertex>', '#include <begin_vertex>\npaintPos=position; paintNormal=normal;'),
    pars: paper, fragment: (s) => s.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + surface) };
}
const box = (g) => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.getSize(new T.Vector3()).length(); };
// strokes sized to the model; tall: its longest side in metres, for the printed dots; face: left eye, right eye, mouth in the mesh's rest pose (9 numbers), which keeps the paint off the features
export function fitPaint(mesh, tall, face) {
  const u = mesh.material.gou; if (!u) return; u.g_scale.value = box(mesh.geometry) / 3.8; const z = mesh.geometry.boundingBox.getSize(new T.Vector3()); u.g_unit.value = tall / Math.max(z.x, z.y, z.z); if (!face) return;
  const [a, b, m] = [0, 3, 6].map((i) => new T.Vector3().fromArray(face, i)), c = a.clone().lerp(b, .5), x = b.clone().sub(a), half = x.length() / 2; x.normalize();
  const y = c.clone().sub(m); y.addScaledVector(x, -y.dot(x)); const h = y.length() / 2; y.normalize(); const w = x.clone().cross(y);
  u.portraitFrame.value.makeBasis(x.multiplyScalar(half), y.multiplyScalar(h), w.multiplyScalar(half)).setPosition(c).invert(); u.portraitBound.value = 1;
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
