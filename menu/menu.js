const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],body=document.body,stage=$('main')
const names=['HISTORIA','ARENA','MULTIJUGADOR','HÉROES','ARMAS','GRÁFICOS','CONTROLES'],actions=['story','play','mp','heroes','weapons','graphics','controls']
const symbols=['M4 22V3M4 5Q9 2 13 5T21 5V15Q17 18 13 15T4 16','M3 3L8 4 20 16 16 20 4 8ZM14 21L21 14M18 18L22 22M14 7L17 4 21 3 20 8 17 11M3 14L10 21M2 22L9 15','M2 20V18Q2 13 9 13T16 18V20ZM9 10A4 4 0 1 1 9.01 10M16 3Q22 6 16 10M18 13Q23 14 22 20H19','M12 2L21 6V12Q20 18 12 22Q4 18 3 12V6ZM12 7L14 10 17 11 14 13 15 16 12 14 9 16 10 13 7 11 10 10Z','M3 7H22V12H13L11 16H9L8 20H3L6 12H3ZM6 4H12','M3 4H21V17H3ZM8 21H16M12 17V21','M9 17H15L19 20Q23 21 22 15L20 7Q19 4 15 5H9Q5 4 4 7L2 15Q1 21 5 20ZM6 11H10M8 9V13M15 12H15.1M18 10H18.1']
let hero=0,saved=0,index=0,screen='menu',dir='a',reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,notice,flash=0,turn=0,controller=false
const sounds=window.sunSounds=Object.fromEntries(['hover','press','confirm','back','heroChange','screenChange','loaded'].map(k=>[k,()=>{}]))
function emit(action,extra={}){let detail={source:'sun-menu',action,hero:heroes[hero].id,dir,...extra};dispatchEvent(new CustomEvent('sun:pick',{detail}));if(parent!==window&&location.hash==='#game')parent.postMessage(detail,'*')}
function tell(s){clearTimeout(notice);$('output').textContent=s;notice=setTimeout(()=>$('output').textContent='',1850)}
function animate(el,k,t=310){if(!reduced)el.animate(k,{duration:t,easing:'cubic-bezier(.14,.8,.18,1)'})}
function specks(el,n=9){
 if(reduced)return
 let r=el.getBoundingClientRect()
 for(let i=0;i<n;i++){
 let p=document.createElement('i');p.style.cssText='left:'+(r.x+r.width*Math.random())+'px;top:'+(r.y+r.height*.5)+'px;background:'+['#ff9b28','#ef5314','#fff1cf'][i%3];$('#fx').append(p)
 p.animate([{transform:'scale(1.6)'},{transform:'translate('+(Math.random()*140-60)+'px,'+(Math.random()*140-70)+'px) rotate(90deg)',opacity:0}],{duration:280+Math.random()*150}).onfinish=()=>p.remove()
 }}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;sounds.press();specks(b);animate(b,[{scale:.9},{scale:1}],170);if(!reduced&&performance.now()-flash>380){flash=performance.now();animate(b,[{backgroundColor:'#fff'},{backgroundColor:'transparent'}],155)}},true)
function focusButton(b){b.focus({preventScroll:true})}
function choose(i,user=true){
 index=(i+7)%7;let b=$('nav').children[index]
 all('nav button').forEach((el,k)=>el.classList.toggle('active',k===index))
 const h=heroes[hero];body.style.setProperty('--accent',screen==='heroes'?h.color:[h.color,'#ff9b28','#d14540',h.color,'#ffdf59','#b289e2','#53b49d'][index])
 $('#scene').style.backgroundPosition=(35+index*5)+'% '+(index%2?35:65)+'%'
 $('#scene').style.opacity=[.95,.68,.47,.77,.4,.58,.82][index]
 if(user){sounds.hover();specks(b,6);animate($('.disc'),[{scale:.93},{scale:1}]);animate($('.back'),[{opacity:.78},{opacity:1}])}
}
names.forEach((name,i)=>{let b=document.createElement('button');b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+symbols[i]+'"/></svg>'+name;b.onpointerenter=b.onfocus=()=>{if(index!==i)choose(i)};b.onclick=()=>openOption(i);$('nav').append(b)})
heroes.forEach((h,i)=>{let b=document.createElement('button');b.title=h.name;b.setAttribute('aria-label',h.name);b.innerHTML=(h.face?'<img alt="" src="'+h.face+'">':'<small>SIN RETRATO</small>')+'<span>'+h.name.split(' ').pop()+'</span>';b.onclick=()=>{if(i!==hero)setHero(i)};b.onfocus=()=>{if(screen==='heroes'&&hero!==i)setHero(i)};$('#grid').append(b)})
for(let j=0;j<4;j++)$('#partners').insertAdjacentHTML('beforeend','<div class="wing"><img alt=""></div>')
let parallax=[...all('.wing'),$('#scene'),$('#star')]
function move(x,y){if(reduced||stage.hidden)return;parallax.forEach((el,k)=>{let d=[8,11,5,6,-12,19][k]*(dir==='c'?.43:1);el.style.transform='translate('+x*d+'px,'+y*d*.55+'px)'})}
let swipe=null;stage.onpointerdown=e=>{if(e.pointerType==='touch'&&!e.target.closest('button,#spin'))swipe=e.clientX}
stage.onpointerup=e=>{if(screen==='menu'&&swipe!=null&&Math.abs(e.clientX-swipe)>48)setHero(hero+Math.sign(swipe-e.clientX));swipe=null}
stage.onpointermove=e=>{if(e.pointerType==='mouse')move(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1)}
const viewer=document.createElement('div');viewer.id='spin';viewer.hidden=true;viewer.innerHTML='<div><button aria-label="Girar a la izquierda">‹</button><span>ARRASTRA PARA GIRAR</span><button aria-label="Girar a la derecha">›</button></div>';stage.append(viewer);$('#spin div').insertAdjacentHTML('beforeend','<button id="zoom">CUERPO</button>')

var paintModel=false;
const artToggle=document.createElement('button');
artToggle.id='artToggle';artToggle.textContent='VISTA 3D';stage.append(artToggle);
artToggle.onclick=()=>{paintModel=!paintModel;artToggle.textContent=paintModel?'VISTA DE ARTE':'VISTA 3D';drawHero()};
function drawHero(){
 let h=heroes[hero],star=$('#star')
 choose(index,false)
 $('#giant').textContent=h.name.split(' ').pop().toUpperCase()
 $('#inspect b').textContent=h.name;$('#inspect small').textContent=h.role.toUpperCase()
 star.classList.toggle('missing',!h.art);star.hidden=false
 if(h.art)$('#star img').src=h.art
 $('#star img').style.maxHeight=h.id==='sara'?'52vh':'';$('#star img').style.objectFit='contain'
 const other=[10,4,1,11,0,...heroes.map((_,i)=>i)].filter((n,i,a)=>n!==hero&&heroes[n].art&&a.indexOf(n)===i)
 all('.wing img').forEach((el,i)=>el.src=heroes[other[i]].art)
 artToggle.hidden=screen!=='heroes'||!h.mesh||!h.art;let use=dir==='c'&&screen==='heroes'&&!stage.hidden&&(paintModel||!h.art)&&!!h.mesh
 viewer.hidden=!use;window.spinView?.stop()
 viewer.classList.toggle("flat",!h.mesh);if(use){all('#spin button').forEach(b=>b.hidden=!h.mesh);$('#spin span').textContent=h.mesh?'CARGANDO MODELO…':'MODELO 3D PENDIENTE'
 if(h.mesh&&window.spinView)window.spinView.load(h,hero,reduced).then(ok=>{if(screen!=='heroes'||hero!==heroes.indexOf(h)||viewer.hidden)return;star.hidden=ok;viewer.classList.toggle("flat",!ok);all('#spin button').forEach(b=>b.hidden=!ok);$('#spin span').textContent=ok?'ARRASTRA PARA GIRAR':'3D NO DISPONIBLE'})
 else if(h.mesh)$('#spin span').textContent='3D NO DISPONIBLE'}
 $('#cls').textContent=h.role.toUpperCase();$('h2').textContent=h.name
 $('#stats').innerHTML=(h.stats||[['Vida',h.hp/3]]).map(([n,v])=>'<div>'+n+'<i><u style="width:'+v+'%"></u></i></div>').join('')
 $('#kit').innerHTML='<div>Cuerpo a cuerpo<b>'+h.melee+'</b></div><div>Definitiva<b>'+h.X+'</b></div>'
 all('#grid button').forEach((b,i)=>{b.classList.toggle('selected',hero===i);b.setAttribute('aria-pressed',i===hero)})
 animate(star,[{opacity:.1,scale:.85,marginLeft:'5vw'},{opacity:1,scale:1,marginLeft:0}],330)
}
function setHero(v){let i=typeof v==='number'?v:heroes.findIndex(h=>h.id===(v?.id||v));if(i===-1&&typeof v!=='number')return;hero=(i+16)%16;drawHero();sounds.heroChange();emit('preview')}
function direction(d){tell('');$('footer').innerHTML=(d==='c'?'← → &nbsp; MENÚ &nbsp; &nbsp; ↑ ↓':'↑ ↓ &nbsp; MENÚ &nbsp; &nbsp; ← →')+' &nbsp; HÉROE &nbsp; &nbsp; <b>ENTER</b> &nbsp; ELEGIR';dir=d;body.dataset.v=d;all('[data-dir]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dir===d));drawHero();animate($('.back'),[{opacity:.35},{opacity:1}]);emit('direction')}
function motion(){body.classList.toggle('reduce',reduced);$('#motion').setAttribute('aria-pressed',reduced);$('#motion').textContent=reduced?'▶':'Ⅱ';$('#motion').title=reduced?'Activar movimiento':'Reducir movimiento';parallax.forEach(el=>el.style.transform='');window.spinView?.reduce(reduced);if(reduced)document.getAnimations().forEach(a=>a.finish&&a.effect.getTiming().iterations!==Infinity&&a.finish())}
$('#motion').onclick=()=>{reduced=!reduced;motion()}
all('[data-dir]').forEach(b=>b.onclick=()=>direction(b.dataset.dir))
$('#prev').onclick=()=>setHero(hero-1);$('#next').onclick=()=>setHero(hero+1);$('#inspect').onclick=()=>showScreen('heroes')
$('#back').onclick=()=>{sounds.back();hero=saved;showScreen(fromPause?'pause':'menu')}
$('#ok').onclick=()=>{saved=hero;sounds.confirm();emit('confirm');if(fromPause)return;showScreen('menu');let h=heroes[hero];$('#inspect small').textContent='✓ CONFIRMADO';setTimeout(()=>{if(hero===saved)$('#inspect small').textContent=heroes[hero].role.toUpperCase()},1100);animate($('#star'),[{scale:1.14,rotate:(hero%2?1:-1)*(2+hero%4)+'deg'},{scale:1,rotate:'0deg'}],410);specks($('#inspect'),22)}
function menuKeys(k){
 if(stage.hidden)return
 if(['1','2','3'].includes(k))return direction('abc'[Number(k)-1])
 if(k==='Escape'&&screen==='heroes')return $('#back').click()
 if(k==='Enter'||k===' '){let el=document.activeElement;if(!el.matches('button'))el=screen==='menu'?$('nav').children[index]:$('#ok');if(el.closest('#grid'))el=$('#ok');el.click();return}
 if(k.toLowerCase()==='r'&&screen==='heroes'&&dir==='c')return window.spinView?.rotate(.45);if(k.toLowerCase()==='h')return showScreen('heroes')
 if(k.toLowerCase()==='q'||k.toLowerCase()==='e'){setHero(hero+(k.toLowerCase()==='q'?-1:1));return}
 if(!k.startsWith('Arrow'))return
 let h=k==='ArrowLeft'||k==='ArrowRight',n=k==='ArrowLeft'||k==='ArrowUp'?-1:1
 if(screen==='heroes'){focusButton($('#grid').children[(hero+n*(h?1:dir==='b'?8:4)+16)%16]);return}
 if(h!==(dir==='c'))setHero(hero+n);else focusButton($('nav').children[(index+n+7)%7])
}
let lastPad={}
function poll(){
 if(stage.hidden||document.hidden)return
 const p=navigator.getGamepads?.()?.find(Boolean);if(!p)return
 let a=p.axes,buttons=['Enter','Escape',null,null,'q','e',null,null,null,null,null,null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
 buttons.forEach((k,i)=>{let on=p.buttons[i]?.pressed||[a[1]<-.65,a[1]>.65,a[0]<-.65,a[0]>.65][i-12];if(on&&!lastPad[i]&&k)keys(k);lastPad[i]=on})
 if(dir==='c'&&screen==='heroes'&&Math.abs(a[2])>.15)window.spinView?.rotate(a[2]*.09);else move(a[2]||0,a[3]||0)
}
setInterval(poll,45)
addEventListener('message',e=>{if(e.source!==parent||!e.data?.sunHost)return;if(e.data.key)keys(e.data.key);else if(e.data.screen==='error'){hush=true;errActions=e.data.labels.map((label,i)=>[label,()=>emit('retryHost',{i})]);showScreen('error',{message:e.data.message,provided:true,external:true});hush=false;focusButton($('#board .primary'))}else if(e.data.screen==='progress')hostLoad(e.data);else fromHost(e.data)})
for(let i=0;i<19;i++)$('#fx').insertAdjacentHTML('beforeend','<i class="ember" style="left:'+Math.random()*100+'%;top:'+Math.random()*120+'%;animation-delay:-'+Math.random()*8+'s"></i>')


// Gouache image pass. The 3D model pass remains in Gouache.js.
;(() => {
  const vertex = `attribute vec2 p; varying vec2 uv;
    void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const fragment = `precision highp float;
    uniform sampler2D image; uniform vec2 size; varying vec2 uv;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
        mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
    }
    void main(){
      vec2 p=uv*size;
      vec2 q=mat2(.86,-.51,.51,.86)*p;
      float broad=noise(q*vec2(.016,.045));
      float bristle=noise(q*vec2(.055,.75)+broad*2.);
      float grit=hash(floor(p));
      vec4 c=texture2D(image,uv);
      float light=dot(c.rgb,vec3(.2126,.7152,.0722));
      float band=floor(light*12.+.5)/12.;
      vec3 col=c.rgb+(band-light)*.29;
      col*=1.+(broad-.5)*.085+(bristle-.5)*.065+(grit-.5)*.026;
      col+=vec3(.012,.004,-.008)*(broad-.5);
      gl_FragColor=vec4(clamp(col,0.,1.),c.a);
    }`;
  let canvas,gl,program,texture,failed=false;
  const cache=new Map(), done=new WeakMap();
  function init(){
    if(gl)return true;
    try{
      canvas=document.createElement('canvas');
      gl=canvas.getContext('webgl',{preserveDrawingBuffer:true,alpha:true});
      if(!gl)throw Error('WebGL unavailable');
      function shader(type,source){
        const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
        return s;
      }
      program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed');
      gl.useProgram(program);
      const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
      texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      return true;
    }catch(e){failed=true;return false}
  }
  function apply(img){
    if(failed||!img.matches('#star img,.wing img,#grid img,#board .artSide img')||
      !img.complete||!img.naturalWidth)return;
    const src=img.currentSrc||img.src;
    if(!src||done.get(img)===src)return;
    if(cache.has(src)){
      const result=cache.get(src);done.set(img,result);img.src=result;return;
    }
    if(!init())return;
    try{
      const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.useProgram(program);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.uniform2f(gl.getUniformLocation(program,'size'),canvas.width,canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      /* made in the background: toDataURL froze the whole page for each picture */
      cache.set(src,src);canvas.toBlob(b=>{if(!b)return;const result=URL.createObjectURL(b);cache.set(src,result);if((img.currentSrc||img.src)===src){done.set(img,result);img.src=result}},'image/webp',.92);
    }catch(e){/* Local file restrictions: keep the original artwork. */}
  }
  document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement)apply(e.target)},true);
  new MutationObserver(records=>{
    for(const r of records){
      if(r.type==='attributes'&&r.target instanceof HTMLImageElement)apply(r.target);
      for(const n of r.addedNodes||[])if(n.nodeType===1){
        if(n instanceof HTMLImageElement)apply(n);
        n.querySelectorAll?.('img').forEach(apply);
      }
    }
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
  document.querySelectorAll('img').forEach(apply);
  window.sunGouachePreview={enabled:true,apply};
})();

// Lightweight, event-driven painted impacts. All effects are decorative.
;(() => {
  const stage=document.querySelector('main');
  if(!stage)return;
  const fx=document.createElement('div');
  fx.id='impactFX';fx.setAttribute('aria-hidden','true');stage.append(fx);
  const live=new Set();
  const quiet=()=>reduced||document.body.classList.contains('reduce')||document.hidden||stage.hidden;
  const track=a=>{live.add(a);a.finished.then(()=>live.delete(a),()=>live.delete(a));return a};
  function clear(){
    for(const a of live)a.cancel();
    live.clear();fx.replaceChildren();
  }
  new MutationObserver(()=>{if(quiet())clear()}).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>{if(quiet())clear()});
  document.querySelectorAll('nav button').forEach(b=>{
    for(const n of [...b.childNodes])if(n.nodeType===3&&n.textContent.trim()){
      const s=document.createElement('span');s.className='menuWord';s.textContent=n.textContent.trim();n.replaceWith(s);
    }
  });
  let last=0,lastBrush=0;
  function brush(strong=false){
    if(quiet())return;
    if(performance.now()-lastBrush<380)return;
    lastBrush=performance.now();
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 1000 500');svg.setAttribute('preserveAspectRatio','none');
    const paths=[
      ['M-80 430 L205 332 167 351 304 308 243 344 280 339 108 402 -40 460Z','#ff9b28'],
      ['M-45 455 L166 379 125 401 204 379 107 417 -25 472Z','#fff1cf'],
      ['M735 113 L911 41 875 60 1040 -14 1040 11 880 83 901 64 773 118Z','#ffdf59'],
      ['M825 115 L974 56 949 71 1040 33 1040 43 917 100Z','#ef5314']
    ];
    paths.forEach(([d,c],i)=>{
      const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill',c);p.classList.add('slash');
      svg.append(p);
      track(p.animate([
        {transform:'translate('+(i<2?'-34%':'34%')+', 0) scaleX(.65)',opacity:0},
        {transform:'translate(0,0) scaleX(1)',opacity:strong?.92:.64,offset:.30},
        {transform:'translate('+(i<2?'9%':'-9%')+',0) scaleX(1.08)',opacity:0}
      ],{duration:strong?850:650,delay:i*24,easing:'cubic-bezier(.16,.8,.22,1)',fill:'both'}));
    });
    fx.append(svg);setTimeout(()=>svg.remove(),1100);
  }
  function hit(el){
    if(quiet()||!el||performance.now()-last<130)return;
    last=performance.now();
    const r=el.getBoundingClientRect(),s=stage.getBoundingClientRect();
    if(!s.width||!s.height)return;
    const x=(r.left+r.width*.5-s.left)/s.width*100,y=(r.top+r.height*.5-s.top)/s.height*100;
    const ring=document.createElement('i');ring.className='hitRing';
    ring.style.cssText='left:'+x+'%;top:'+y+'%;width:'+Math.min(18,r.width/s.width*100)+'%;height:'+Math.max(3,r.height/s.height*70)+'%';
    fx.append(ring);
    track(ring.animate([{transform:'translate(-50%,-50%) scale(.65)',opacity:.85},{transform:'translate(-50%,-50%) scale(1.8)',opacity:0}],
      {duration:440,easing:'cubic-bezier(.15,.8,.2,1)'})).onfinish=()=>ring.remove();
    for(let i=0;i<9;i++){
      const chip=document.createElement('i');chip.className='chip';
      const a=(i/9)*Math.PI*2,dx=Math.cos(a)*(35+i*7),dy=Math.sin(a)*(13+i*3);
      chip.style.cssText='left:'+x+'%;top:'+y+'%;width:'+(5+i%3*3)+'px;height:'+(3+i%2*3)+'px;background:'+(i%3===0?'#fff1cf':'#ff9b28');
      fx.append(chip);
      track(chip.animate([{transform:'translate(0,0) rotate(0)',opacity:1},
        {transform:'translate('+dx+'px,'+dy+'px) rotate(65deg) scale(.25)',opacity:0}],
        {duration:390+i*17,easing:'ease-out'})).onfinish=()=>chip.remove();
    }
  }
  function popWord(b){
    if(quiet())return;
    const word=b?.querySelector('.menuWord');if(!word)return;
    track(word.animate([{transform:'translateX(-.2em) scale(.86)',opacity:.65},
      {transform:'translateX(.05em) scale(1.12)',opacity:1,offset:.62},{transform:'none'}],
      {duration:310,easing:'cubic-bezier(.15,.85,.2,1)'}));
  }
  function panels(){
    if(quiet()||!['start','menu','heroes'].includes(document.body.dataset.screen))return;
    document.querySelectorAll('#star img,.wing img').forEach((img,i)=>{
      if(!img.getClientRects().length)return;
      const side=i===0?0:i%2?1:-1;
      track(img.animate([
        {transform:'translateX('+side*3+'%) scale(1.16)',opacity:.75},
        {transform:'translateX('+side*-.7+'%) scale(1.035)',opacity:1,offset:.72},
        {transform:'scale(1.025)',opacity:1}
      ],{duration:460,delay:i*28,easing:'cubic-bezier(.16,.85,.2,1)',fill:'backwards'}));
    });
  }
  document.addEventListener('focusin',e=>{
    const b=e.target.closest('nav button');
    if(b&&document.body.dataset.screen==='menu'){popWord(b);hit(b);brush(false)}
  });
  document.querySelectorAll('nav button').forEach(b=>b.addEventListener('pointerenter',()=>{
    if(document.body.dataset.screen==='menu'){popWord(b);hit(b);brush(false)}
  }));
  addEventListener('sun:pick',e=>{
    const d=e.detail||{};
    if(d.action==='screen'&&['start','menu','heroes'].includes(d.screen)){brush(true);panels()}
    if(d.action==='preview'&&document.body.dataset.screen==='menu'){
      brush(false);panels();hit(document.querySelector('#inspect'));
    }
    if(d.action==='confirm'){brush(true);hit(document.querySelector('#ok'))}
  });
  // A slow peripheral brush flourish keeps the main screen alive between inputs.
  setInterval(()=>{if(document.body.dataset.screen==='menu'&&!quiet())brush(false)},6800);
})();
