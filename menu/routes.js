function showScreen(n,data={}){
 if(n==='graphics'&&embedded){emit('gfx');return} // the game's own panel: every slider, with the picture behind it
 if(n==='game'){seq++;viewer.hidden=true;playing=true;stage.hidden=true;clearInterval(stepTimer);window.spinView?.stop();return}
 if(!states[n]&&n!=='gallery')return
 if(n==='gallery'&&screen!=='gallery')previous=screen
 if(n==='pause')fromPause=true
 if(['start','menu'].includes(n))fromPause=false
 if(!data.provided&&n==='error')errActions=[]
 if(n==='story'&&squad.length===2&&squad.includes(hero))squad=squad.filter(x=>x!==hero)
 if(data.hero){let i=heroes.findIndex(h=>h.id===data.hero);if(i>=0)hero=i}
 if(data.flags)Object.assign(flags,data.flags)
 if('device' in data)device=data.device
 if(data.mission!=null)mission=data.mission
 custom=data;playing=false;stage.hidden=false;clearInterval(stepTimer);seq++;window.spinView?.stop();viewer.hidden=true;board.replaceChildren();tell('')
 if(screen==='menu'&&n==='heroes')saved=hero
 screen=n;body.dataset.screen=n
 document.documentElement.style.background=embedded&&['pause','graphics'].includes(n)?'transparent':''
 body.dataset.live=String(embedded&&['pause','graphics'].includes(n))
 if(n==='heroes'||n==='menu'){drawHero();focusButton(n==='heroes'?$('#grid').children[hero]:$('nav').children[index])}
 else displayPage(n,data)
 if(!reduced&&n!=='pause'&&n!=='graphics'){
 let w=$('#wipe');w.getAnimations().forEach(a=>a.cancel());w.style.display='block'
 let a=w.animate([{transform:'translateX(-110%)'},{transform:'translateX(110%)'}],{duration:295,easing:'ease-in-out'});a.onfinish=()=>w.style.display='none'
 }else $('#wipe').style.display='none'
 sounds.screenChange();emit('screen',{screen})
}
function localUpdate(cmd){
 let old=$('.content')?.scrollTop;seq++;window.spinView?.stop();displayPage(screen,custom)
 let b=all('#board button').find(b=>b.dataset.do===cmd)
 if(b)focusButton(b)
 if(old&&$('.content'))$('.content').scrollTop=old
}
function openOption(i){choose(i,false);if(i===3)return showScreen('heroes');showScreen(({play:'arena'})[actions[i]]||actions[i])}
function roomAction(creating){
 const code=$('#code').value
 if(!creating&&!/^[A-Z0-9]{4}$/.test(code)){$('#code').focus();return tell('Escribe el código de cuatro caracteres')}
 if(embedded){emit(creating?'host':'join',{map:mapIds[map],mode:modeIds[mode],code})}
 else localRoom(creating?'':code)
}
function act(cmd){
 let [a,k]=cmd.split(':'),j=Number(k)
 if(a==='go')return showScreen(k)
 if(['mission','ally','map','mode','tab','weapon','secondary','gear','quality'].includes(a)){
 if(a==='mission')mission=j
 if(a==='ally')squad=squad.includes(j)?squad.filter(x=>x!==j):[...squad,j].slice(-2)
 if(a==='map')map=j
 if(a==='mode')mode=j
 if(a==='tab')tab=j
 if(a==='weapon'||a==='secondary'){weapon=j;loadout[+(a==='secondary')]=j;emit('arm',{id:weapons[j].id})}
 if(a==='gear'){gear=k;emit('gear',{id:k})}
 if(a==='quality')flags.quality=j
 emit('select',{kind:a,value:j});return localUpdate(cmd)
 }
 switch(a){
 case 'start':sounds.confirm();showScreen(fromPause?'pause':device?'menu':'device');break
 case 'device':device=k;try{localStorage.setItem('banda-device',k)}catch{}flags.quality=+(k==='pc');showScreen('menu');emit('device',{device});break
 case 'arm':if(fromPause)return emit('resume');showScreen('menu');break
 case 'begin':if(squad.length!==2)return tell('Elige dos aliados');if(embedded)return emit('begin',{mission:mission+1,squad:squad.map(i=>heroes[i].id)});emit('squad',{mission,squad});showScreen('mission');break
 case 'launchStory':if(embedded&&!mission&&screen!=='checkpoint'&&squad.length===2){emit('begin',{squad:squad.map(i=>heroes[i].id)})}else{emit('missionRequest',{mission,checkpoint:screen==='checkpoint'});tell(screen==='checkpoint'?'No hay un punto de control guardado.':embedded?'Misión no disponible en esta versión.':'Vista previa · Se requiere el juego para iniciar la misión.')}break
 case 'nextMission':mission=1;showScreen('story');break
 case 'play':if(embedded){emit('arenaGo',{map:mapIds[map]})}else showScreen('intro');break
 case 'create':roomAction(true);break
 case 'join':roomAction(false);break
 case 'leave':closeRoom();showScreen('mp');break
 case 'copy':if(!room)return tell('Sin código de sala');navigator.clipboard?.writeText(room).then(()=>tell('Código copiado')).catch(()=>tell('Código: '+room));break
 case 'ready':ready=!ready;members.forEach(m=>{if(m.id===playerId)m.ready=ready});if(host)sendRoster();else channel?.postMessage({t:'join',m:{id:playerId,hero,ready,last:Date.now()}});localUpdate(cmd);break
 case 'match':if(members.length<2||members.some(m=>!m.ready))return tell('Se necesitan dos jugadores o más y todos deben estar listos.');channel.postMessage({t:'start'});showScreen('intro',{players:members});break
 case 'results':showScreen('score',custom);break
 case 'count':showScreen('eliminated',{seconds:5});break
 case 'motion':$('#motion').click();localUpdate(cmd);break
 case 'reset':flags={quality:1,fov:70,brightness:100};localUpdate(cmd);break
 case 'retry':showScreen(['loadArena','loadMarket','loadSewer'].includes(screen)?screen:'boot');break
 case 'loaded':showScreen(({loadArena:'arena',loadMarket:'story',loadSewer:'story'})[screen]||'start',{mission:screen==='loadSewer'?1:0});break
 case 'error':errActions[j]?.[1]?.();break
 case 'resume':if(embedded)emit('resume');else showScreen('menu');break
 case 'reconnect':if(embedded)emit('reconnect');else showScreen('mp');break
 case 'quit':closeRoom();if(embedded)emit('quit');else showScreen('start');break
 }
}
board.onclick=e=>{const b=e.target.closest('button');if(b?.dataset.do)act(b.dataset.do)}
$('#all').onclick=()=>showScreen(screen==='gallery'?previous:'gallery')
function keys(k){
 if(stage.hidden)return
 if(screen==='controls')light(({Shift:'Shift',' ':'Espacio',Escape:'Esc',Tab:'Tab'})[k]||k.toUpperCase())
 if(k==='F2'&&!embedded)return $('#all').click()
 if(embedded&&(screen==='boot'||screen==='error'&&k==='Escape'))return // only the buttons, as the game decides
 if(k==='Escape'){
 if(screen==='start')return
 if(screen==='menu')return showScreen('start')
 if(screen==='heroes')return $('#back').click()
 if(screen==='waiting')return act('leave')
 if(screen==='pause')return act('resume')
 return showScreen(screen==='gallery'?previous:screen==='quit'||fromPause?'pause':'menu')
 }
 if(screen!=='menu'&&screen!=='heroes'){
 let els=all('#board button:not([disabled]),#board input'),el=document.activeElement
 if(k==='Enter'||k===' '){
 if(el.closest('#toolbar'))return el.click()
 if(el.id==='code')return act('join')
 if(el.matches('#board button'))el.click();else (el.matches('input')?el:$('#board .primary')||els[0])?.click()
 return}
 if(k.startsWith('Arrow')){
 let n=['ArrowUp','ArrowLeft'].includes(k)?-1:1
 if(el.type==='range'&&['ArrowLeft','ArrowRight'].includes(k)){el.value=Number(el.value)+n;el.dispatchEvent(new Event('input',{bubbles:true}));return}
 if(screen==='gallery'&&['ArrowUp','ArrowDown'].includes(k))n*=5
 let j=els.indexOf(el);if(els.length)els[j<0?0:(j+n+els.length)%els.length].focus()
 }
 return}
 if(['1','2','3'].includes(k))return
 if(k==='Tab')return
 menuKeys(k)
}
onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Tab'){if(screen==='controls')light('Tab');return}
 if(e.target.id==='code'&&!['Escape','Enter','ArrowDown','ArrowUp'].includes(e.key))return
 if([' ','Enter','Escape'].includes(e.key)&&e.repeat)return
 e.preventDefault();keys(e.key)
}
window.addEventListener('pagehide',closeRoom)
Object.assign(window,{showScreen,setHero,setLoading,showError})
$('#all').hidden=embedded;$('#all').disabled=embedded
motion();dir='c';hero=saved=0;index=0
// the game's side of the bridge is next to showMenu in ../index.html
function fromHost(d){
 if(d.hello)return emit('ready')
 if(d.cast){
  d.cast.forEach(c=>Object.assign(heroes.find(h=>h.id===c.id)||{},c));weapons=d.arms;gears=d.gears;gear=d.gear;keyList=d.keys
  loadout=[d.lo.gun,d.lo.sec].map(id=>weapons.findIndex(w=>w.id===id));weapon=loadout[0]
  map=Math.max(0,mapIds.indexOf(d.map));mode=Math.max(0,modeIds.indexOf(d.mode));fromPause=d.live;playing=false
 }
 hush=true;showScreen(d.screen,{...d,map:undefined,mode:undefined,mission:undefined});hush=false
}
if(embedded){for(const k in sounds)sounds[k]=()=>{if(!hush)emit('sound',{k})};stage.hidden=true;emit('ready')}else showScreen(location.hash==='#gallery'?'gallery':'start')
