const photos={play:"barrio.jpg",market:"market.jpg",temple:"temple.jpg",sewer:"sewer.jpg",hotel:"hotel.jpg",campo:"campo.jpg",pista:"pista.jpg"};
const board=$('#board'),embedded=parent!==window&&location.hash==='#game'
const maps=['Campo de entrenamiento','El Templo','Pista de movimiento'],modes=['Todos contra todos','Por equipos','Rey de la colina'],missions=['Mercado de Olocuilta','Alcantarillas','Hotel Aurora'],mapIds=['campo','templo','pista'],modeIds=['dm','tdm','koth']
const states={start:'Inicio',device:'Dispositivo',menu:'Menú principal',heroes:'Héroes',weapons:'Armas',story:'Historia',arena:'Arena',mp:'Multijugador',graphics:'Gráficos',controls:'Controles',pause:'Pausa',boot:'Primera carga',loadArena:'Carga · Arena',loadMarket:'Carga · Mercado',loadSewer:'Carga · Alcantarillas',zero:'Carga al 0 %',half:'Carga al 50 %',stuck:'Carga detenida',error:'Error de carga',waiting:'Sala de espera',intro:'Presentación',victory:'Victoria',defeat:'Derrota',score:'Marcador final',mission:'Inicio de misión',complete:'Misión completada',failed:'Misión fallida',checkpoint:'Punto de control',eliminated:'Eliminación',quit:'Confirmar salida',lost:'Sin conexión'}
let weapons=[],gears=[],gear='odm',keyList=[],hush=false // the game sends the real guns, heroes and controls (fromHost)
const tips=['Pulsa F justo antes del impacto para bloquear.','Con C puedes deslizarte mientras corres.','En la historia, mantén T junto a un aliado caído para levantarlo.','E activa tu poder y X, tu definitiva.','Mantén el clic derecho para cargar el disparo.']
let device='',map=1,mode=0,mission=0,squad=[10,4],loadout=[0,5],weapon=0,tab=0,stepTimer,at=0,previous='menu',returnFrom='menu',fromPause=false,playing=false,custom={},errActions=[],flags={quality:1,fov:70,brightness:100},seq=0,channel,room='',members=[],host=false,ready=false,heartbeat,lastRoom=0
const playerId=crypto.randomUUID?.()||String(Math.random())
try{device=localStorage.getItem('banda-device')||''}catch{}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(s,cmd,cl='')=>'<button class="'+cl+'" data-do="'+esc(cmd)+'">'+esc(s)+'</button>'
const go=(s,n,cl='')=>btn(s,'go:'+n,cl)
const confirm=(s,cmd)=>btn(s,cmd,'primary')
const backTo=(n='menu')=>go('‹ VOLVER',n)
const tag=s=>'<div class="kicker">'+esc(s)+'</div>',title=(s,c='')=>'<h3 class="'+c+'">'+esc(s)+'</h3>',p=(s,c='')=>'<p class="'+c+'">'+esc(s)+'</p>'
const art=(i=hero,label=true)=>'<div class="artSide">'+(heroes[i]?.art?'<img alt="" src="'+heroes[i].art+'">':'<label>ILUSTRACIÓN PENDIENTE</label>')+'</div>'+(label?'<div class="posterName">'+esc(heroes[i].name)+'</div>':'')
const photo=(id,label='')=>'<div class="scene '+(!id?'missing':'')+'" '+(id?'style="background-image:url('+photos[id]+')"':'')+'>'+(label?'<span>'+esc(label)+'</span>':'')+'</div>'
const shot=()=>photo('play',embedded?'':'CAPTURA DEL JUEGO')
const set=(content,actions='',bg=art(),wide=false,live=false)=>{board.innerHTML='<section class="sheet '+(live?'live':'')+'">'+bg+'<div class="content '+(wide?'long':'')+'">'+content+'</div><div class="by">'+actions+'</div></section>'}
const list=(a,cmd,i)=>a.map((x,j)=>btn(x,cmd+':'+j,i===j?'on':'')).join('')
const bar=(s,n,max)=>'<div><span>'+s+'</span><i><u style="width:'+100*n/max+'%"></u></i>'+String(n).replace('.',',')+'</div>'
const chooseMission=()=>photo(['market','sewer','hotel'][mission])
const chooseMap=()=>photo(['campo','temple','pista'][map])
const connected=()=>room.length===4&&!!channel
function closeRoom(){
 if(channel){channel.postMessage({t:host?'end':'leave',id:playerId});channel.close()}
 channel=null;room='';members=[];clearInterval(heartbeat);ready=false;host=false
}
function sendRoster(){channel?.postMessage({t:'roster',members,mode,map});if(screen==='waiting')drawRoom()}
function localRoom(code){
 closeRoom();host=!code
 room=code||Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>String.fromCharCode(65+x%26)).join('')
 if(!window.BroadcastChannel)return showError('Este navegador no admite salas locales.')
 channel=new BroadcastChannel('sunburnt-banda-v1-'+room);lastRoom=Date.now()
 const me=()=>({id:playerId,hero,ready,last:Date.now()})
 if(host)members=[me()]
 channel.onmessage=({data:d})=>{
 if(host&&d.t==='join'){
 let i=members.findIndex(m=>m.id===d.m.id)
 if(i<0&&members.length<4)members.push(d.m);else if(i>=0)members[i]=d.m
 else channel.postMessage({t:'full',id:d.m.id})
 sendRoster()
 }else if(host&&d.t==='leave'){members=members.filter(m=>m.id!==d.id);sendRoster()}
 else if(!host&&d.t==='roster'){lastRoom=Date.now();members=d.members;mode=d.mode;map=d.map;if(screen==='waiting')drawRoom()}
 else if(!host&&d.t==='full'&&d.id===playerId){closeRoom();showError('La sala está llena.',[['Volver',()=>showScreen('mp')]])}
 else if(!host&&d.t==='end'){closeRoom();showScreen('lost')}
 else if(!host&&d.t==='start'){showScreen('intro',{players:members})}
 }
 if(!host)channel.postMessage({t:'join',m:me()})
 heartbeat=setInterval(()=>{if(host){members=members.filter(m=>m.id===playerId||Date.now()-m.last<12000);sendRoster()}else if(Date.now()-lastRoom>8000){closeRoom();showScreen('lost')}else channel.postMessage({t:'join',m:me()})},2600)
 showScreen('waiting')
}
function drawRoom(){
 let roster=$('#members');if(!roster)return
 roster.innerHTML=Array.from({length:4},(_,i)=>{let m=members[i];return '<div class="row">'+(m?esc(heroes[m.hero]?.name)+(m.id===playerId?' · Tú':''):'Espacio libre')+'<i>'+(m?(m.ready?'LISTO':'En espera'):'—')+'</i></div>'}).join('')
 $('#roomMode').textContent=modes[mode]
}
function controlsPage(){
 set(tag('SUNBURNT  /  '+(device==='mobile'?'CELULAR':'PC'))+title('CONTROLES')+'<div class="guide">'+keyList.map(([key,label])=>'<div class="key" data-key="'+esc(key)+'"><i>'+esc(key)+'</i>'+esc(label)+'</div>').join('')+'</div>'+(device==='mobile'?'':p('Prueba los controles aquí. Esc vuelve.','subdued')),backTo(fromPause?'pause':'menu')+(fromPause?'':go('Cambiar dispositivo','device')),'',true)
}
function light(k){all('.key').forEach(el=>{let name=el.dataset.key;if(name===k||name==='WASD'&&k.length===1&&name.includes(k)||name==='1 / 3 / 2'&&'123'.includes(k)){el.classList.add('lit');clearTimeout(el.off);el.off=setTimeout(()=>el.classList.remove('lit'),330)}})}
board.addEventListener('pointerdown',e=>{if(screen==='controls'){light(e.target.closest('.key')?.dataset.key||'');light(e.button===2?'Clic der.':'Clic izq.')}})
board.oncontextmenu=e=>{if(screen==='controls')e.preventDefault()}
function renderSettings(){
 const slider=(id,label,min,max)=>'<label class="range"><span>'+label+'</span><input type="range" min="'+min+'" max="'+max+'" data-range="'+id+'" value="'+flags[id]+'"><strong>'+flags[id]+(id==='fov'?'°':'%')+'</strong></label>'
 set(tag(embedded?'Vista del juego':'Vista previa · captura')+title('GRÁFICOS')+'<h4>Calidad</h4>'+list(['Rendimiento','Alta'],'quality',flags.quality)+slider('fov','Campo visual',45,95)+slider('brightness','Brillo',65,140)+btn(reduced?'Movimiento reducido':'Movimiento normal','motion'),backTo(fromPause?'pause':'menu')+btn('Restablecer','reset'),embedded?'':shot(),false,true)
 applySettings()
}
function applySettings(){
 let im=$('#board .scene');if(im){im.style.backgroundSize=(110+(95-flags.fov)*1.2)+'% auto';im.style.filter='brightness('+flags.brightness+'%) saturate('+(flags.quality?1:.75)+')';im.style.imageRendering=flags.quality?'auto':'pixelated'}
 emit('settings',{flags})
}
board.oninput=e=>{let id=e.target.dataset.range;if(id){flags[id]=+e.target.value;e.target.nextElementSibling.textContent=flags[id]+(id==='fov'?'°':'%');applySettings()}else if(e.target.id==='code')e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4)}
function weaponPage(){
 const w=weapons[weapon];if(!w)return
 const row=(slot,cmd)=>weapons.map((x,j)=>x.slot===slot?btn(x.name,cmd+':'+j,loadout.includes(j)?'on':''):'').join('')
 set(tag('Arsenal · '+heroes[hero].name)+title('ELIGE TUS ARMAS','compact')+'<h4>Principal · tecla 1</h4>'+row('gun','weapon')+'<h4>Secundaria · tecla 3</h4>'+row('sec','secondary')+(gears.length?'<h4>Movimiento · tecla Q</h4>'+gears.map(g=>btn(g.name,'gear:'+g.id,g.id===gear?'on':'')).join('')+p(gears.find(g=>g.id===gear).desc,'subdued'):'')+'<h4>'+esc(w.name)+'</h4>'+p(w.desc,'subdued')+'<div class="bars">'+w.bars.map(([s,v])=>'<div><span>'+esc(s)+'</span><i><u style="width:'+v+'%"></u></i></div>').join('')+'</div>',confirm('Listo','arm'),art(-1,false))
 viewer.hidden=false;viewer.classList.remove('flat');$('#zoom').hidden=true
 all('#spin button:not(#zoom)').forEach(b=>b.hidden=false);$('#spin span').textContent='CARGANDO…'
 let rev=seq
 window.spinView?.load({id:w.id,mesh:'../models/weapons/'+w.mesh+'.glb',weapon:true},weapon,reduced).then(ok=>{if(rev===seq&&weapons[weapon]===w)$('#spin span').textContent=ok?'GIRAR · '+w.name.toUpperCase():'MODELO PENDIENTE'})
}
function displayPage(n,d){
 const normal=backTo(),pauseBack=backTo('pause')
 if(n==='start'){board.innerHTML=confirm('COMENZAR »','start').replace('primary','primary start');drawHero();return}
 if(n==='gallery')return set(tag('Banda   /   Vista previa')+title('PANTALLAS','compact')+'<div class="gallery">'+Object.entries(states).map(([key,s])=>go(s,key)).join('')+'</div>'+p('Las escenas de partida y las pruebas de carga se muestran sin alterar el juego.','subdued'),backTo(previous),'',true)
 if(n==='device')return set(tag('SUNBURNT ARENA')+title('¿DÓNDE VAS A JUGAR?')+'<div class="device">'+[['mobile','CELULAR','Controles táctiles','M8 1H24V31H8ZM13 27H19'],['pc','PC','Teclado y ratón','M1 4H31V24H1ZM16 24V29M9 29H23']].map(([id,name,s,path])=>'<button class="cream" data-do="device:'+id+'"><svg viewBox="0 0 32 32"><path d="'+path+'"/></svg>'+name+'<small>'+s+'</small></button>').join('')+'</div>',backTo(device?'menu':'start'),art(4))
 if(n==='weapons')return weaponPage()
 if(n==='controls')return controlsPage()
 if(n==='graphics')return renderSettings()
 if(n==='story'){
 squad=squad.filter(i=>i!==hero&&i!==1)
 set(tag('Historia')+title('ELIGE TU ESCUADRÓN','compact')+list(missions.map((m,i)=>'Misión '+(i+1)+' · '+m),'mission',mission)+'<h4>'+esc(heroes[hero].name)+' + '+squad.length+' / 2 aliados</h4><div class="choiceGrid">'+heroes.map((h,i)=>i===hero||i===1?'':btn(h.name.split(' ').pop(),'ally:'+i,squad.includes(i)?'on':'')).join('')+'</div>'+p('Elige dos aliados.'+(mission?'':' El general Isma espera en el parqueo.'),'subdued'),normal+confirm('Comenzar','begin'),chooseMission());return}
 if(n==='arena')return set(tag('Arena')+title('ELIGE UN MAPA')+'<div class="stack">'+list(maps,'map',map)+'</div>',normal+confirm('Jugar','play'),chooseMap())
 if(n==='mp'&&map===2)map=1
 if(n==='mp')return set(tag('Hasta 4 jugadores')+title('MULTIJUGADOR')+list(modes,'mode',mode)+'<h4>Mapa</h4>'+list(maps.slice(0,2),'map',map)+'<h4>Código de sala</h4><input id="code" maxlength="4" autocomplete="off" aria-label="Código de sala" placeholder="ABCD">'+btn('Unirme','join')+p(embedded?'Hasta 4 jugadores. Quien crea la sala elige mapa y modo. Funciona por internet y en la misma red.':'Sala local entre pestañas de este navegador.','subdued'),normal+confirm('Crear sala','create'),art(10))
 if(n==='waiting'){set(tag('Sala de espera · Hasta 4 jugadores')+title('MULTIJUGADOR','compact')+'<span class="roomCode">'+esc(room||d.code||'— — — —')+'</span>'+btn('Copiar','copy')+'<h4 id="roomMode"></h4><div id="members"></div>'+p(room?'Comparte el código en otra pestaña.':'Crea una sala para recibir tu código.','subdued'),btn('Salir','leave')+(room?btn(ready?'✓ LISTO':'LISTO','ready',ready?'on':'')+(host?confirm('Comenzar','match'):''):go('Multijugador','mp','primary')));drawRoom();return}
 if(n==='pause')return set(tag('SUNBURNT ARENA')+title('PAUSA')+'<div class="stack">'+btn('Reanudar','resume','on')+go('Gráficos','graphics')+go('Controles','controls')+go('Salir al menú','quit')+'</div>','',embedded?'':shot(),false,true)
 if(n==='quit'||n==='lost')return set(tag('SUNBURNT ARENA')+title(n==='quit'?'¿SALIR AL MENÚ?':'CONEXIÓN PERDIDA')+p(n==='quit'?'Se cerrará la partida actual.':'No se pudo mantener la conexión con la sala.'),n==='quit'?pauseBack+confirm('Salir','quit'):normal+confirm('Reintentar','reconnect'),art(12))
 if(n==='intro'){
 const team=(i,s)=>'<div class="team">'+(heroes[i]?.art?'<img alt="" src="'+heroes[i].art+'">':'')+'<b>'+esc(s)+'</b></div>'
 let rival=d.players?.find(m=>m.id!==playerId)
 board.innerHTML='<div class="duel">'+team(hero,heroes[hero].name)+team(rival?.hero,rival?heroes[rival.hero].name:'Rival pendiente')+'</div><div class="versus">VS</div><div class="banner">'+esc(d.map||maps[map])+'<small>'+esc(d.mode||modes[mode])+'</small></div><div class="by">'+normal+go('Ver marcador','score','primary')+'</div>';return}
 if(['victory','defeat','score'].includes(n)){
 let rows=d.rows||[],mvp=d.best
 set(tag('Fin de partida · '+(d.mode||modes[mode]))+title(n==='score'?'MARCADOR FINAL':states[n])+ '<div><div class="score"><b>Jugador</b><b>Bajas</b><b>Muertes</b><b>Puntos</b></div>'+rows.map(r=>'<div class="score">'+[r.name,r.kills,r.deaths,r.points].map(v=>'<span>'+esc(v??'—')+'</span>').join('')+'</div>').join('')+'</div>'+p(rows.length?'':'Sin resultados. Se completará al terminar una partida.')+'<h4>Mejor jugador</h4>'+p(mvp?.name||'Pendiente del resultado'),normal+(n!=='score'?confirm('Marcador final','results'):go('Arena','arena','primary')),art(mvp?heroes.findIndex(h=>h.id===mvp.id):-1,false));return}
 if(['mission','complete','failed','checkpoint'].includes(n)){
 let m=mission?2:1
 set(tag('Misión '+m+' · '+missions[mission])+title(n==='mission'?missions[mission]:n==='failed'?'MISIÓN FALLIDA':n==='complete'?'MISIÓN COMPLETADA':'PUNTO DE CONTROL')+p(d.objective||(mission?'Datos de misión pendientes.':'Evacúa el Mercado de Olocuilta.'))+p([hero,...squad].map(i=>heroes[i].name).join('   /   ')),backTo('story')+(n==='complete'?confirm('Continuar','nextMission'):n==='failed'?go('Continuar desde el punto de control','checkpoint','primary'):confirm(n==='checkpoint'?'Continuar':'Comenzar','launchStory')),chooseMission());return}
 if(n==='eliminated'){
 set(tag('Arena')+title('ELIMINADO')+'<div id="seconds" class="num"></div>'+p(d.seconds==null?'Sin tiempo de regreso del juego.':'Tiempo hasta el regreso'),normal+btn('Probar cuenta atrás','count'),shot())
 let until=Date.now()+1000*(d.seconds||0);let tick=()=>{let t=Math.max(0,Math.ceil((until-Date.now())/1000));$('#seconds').textContent=d.seconds==null?'—':t?t+' s':'LISTO';if(!t)clearInterval(stepTimer)};stepTimer=setInterval(tick,250);tick();return}
 if(['boot','loadArena','loadMarket','loadSewer','zero','half','stuck'].includes(n)){
 let label=({boot:'SUNBURNT',loadArena:maps[map],loadMarket:missions[0],loadSewer:missions[1]})[n]||'SUNBURNT'
 set(tag(d.sub||'Cargando')+title(d.title||label,'compact')+'<h4 id="step"></h4><div class="progress"><b></b><i></i></div><div class="loadRow"><strong id="percent"></strong><span id="files"></span><span id="clock"></span></div><p id="advice"></p><p id="slow"></p>',d.external?'':normal+btn('Reintentar','retry'),art(({loadMarket:4,loadArena:10,loadSewer:12})[n]??hero,false))
 if(d.external)return
 at=Date.now();let tick=()=>{let t=Math.floor((Date.now()-at)/1000);$('#clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');$('#advice').textContent='CONSEJO   /   '+tips[Math.floor(t/6)%tips.length]}
 tick();stepTimer=setInterval(tick,1000)
 if(['zero','half','stuck'].includes(n)){setLoading(n==='zero'?0:50,'Vista previa de carga',null,null);if(n==='stuck')$('#slow').textContent='Conexión lenta. La descarga no ha avanzado.'}
 else loadArt(n)
 return}
 if(n==='error')return set(tag('Error de carga')+title('NO SE PUDO CARGAR','compact')+p(d.message||'Prueba de error. Comprueba la conexión y vuelve a intentarlo.'),(d.external?'':normal)+(errActions.length?errActions.map((a,i)=>btn(a[0],'error:'+i,'primary')).join(''):confirm('Reintentar','retry')),art(10))
}
let loadName=''
function hostLoad(d){ // the game's loading, called a few times a second
 if(screen!=='boot'||stage.hidden||loadName!==d.title+d.sub){loadName=d.title+d.sub;hush=true;showScreen('boot',{external:true,title:d.title,sub:d.sub});hush=false}
 const n=Math.round(d.percent??0)
 $('#step').textContent=d.step;$('#files').textContent=d.count||d.file;$('#clock').textContent=d.clock;$('#advice').textContent=d.tip;$('#percent').textContent=d.percent==null?'…':n+'%'
 $('.progress b').style.transform='scaleX('+n/100+')'
}
function setLoading(percent,step,done,total){
 if(!$('#percent'))showScreen('boot',{external:true,percent,step,done,total})
 let n=Math.max(0,Math.min(100,Math.round(percent||0)))
 $('#percent').textContent=n+'%';$('#step').textContent=step||'Preparando archivos';$('#files').textContent=total==null?'':done+' / '+total+' archivos'
 $('.progress b').style.transform='scaleX('+n/100+')'
 if(n===100)sounds.loaded()
}
function showError(message,buttons=[]){errActions=buttons.map(b=>Array.isArray(b)?b:[b.label,b.action]);showScreen('error',{message,provided:true})}
async function loadArt(n){
 const id=seq,a=heroes.filter(h=>h.art).map(h=>h.art);let count=0
 setLoading(0,'Preparando ilustraciones',0,a.length)
 try{for(let url of a){let img=new Image();img.src=url;await img.decode();if(id!==seq)return;count++;setLoading(count*100/a.length,count===a.length?'Ilustraciones listas':'Preparando ilustraciones',count,a.length)}
 if(id===seq)$('.by').innerHTML=backTo()+confirm('Continuar','loaded')
 }catch{if(id===seq)showError('No se pudo leer una ilustración.',[['Reintentar',()=>showScreen(n)]])}
}
