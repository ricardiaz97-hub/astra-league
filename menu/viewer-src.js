import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {lampRig,updateLamps,paintModel} from './Gouache.js'
const rig=lampRig(),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20),v=(...a)=>new T.Vector3(...a)
let isGun=false,wide=false;let renderer,host,active,request=0,angle=.22,current=0,timer,quiet=false,drag,head,base,spine,rest
cam.position.set(0,1.32,4);cam.lookAt(0,1.32,0)
let sun=new T.DirectionalLight(0xffebcc,2.1);sun.position.set(3,4,4)
scene.add(sun,new T.HemisphereLight(0xffeadb,0x9776df,1.25))
const lamps=[{position:v(-1,1.8,-.6),color:new T.Color('#7fd5ff'),radius:2.7,intensity:1.6,rim:1.7},{position:v(.9,1.8,-.35),color:new T.Color('#ff8734'),radius:2.6,intensity:2,rim:2.2}]
function setup(){
 if(renderer)return
 host=document.querySelector('#spin')
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(1);host.prepend(renderer.domElement)
 host.onpointerdown=e=>{if(e.target.closest('button'))return;drag=e.clientX;host.setPointerCapture(e.pointerId)}
 host.onpointermove=e=>{if(drag==null)return;rotate((e.clientX-drag)*.012);drag=e.clientX}
 host.onpointerup=host.onpointercancel=()=>drag=null
 host.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>rotate(i?.45:-.45))
 document.querySelector("#zoom").onclick=()=>{wide=!wide;document.querySelector("#zoom").textContent=wide?"ROSTRO":"CUERPO";resize()}
 new ResizeObserver(resize).observe(host)
}
function resize(){
 if(!active||!host.clientHeight)return
 let ratio=host.clientWidth/host.clientHeight,y=Math.min(580,host.clientHeight*1.2)
 renderer.setSize(Math.round(y*ratio),Math.round(y),false)
 let z=isGun?Math.max(.8,1.14/ratio):wide?1.16:.56;cam.position.y=isGun?0:wide?.74:1.32;cam.left=-z*ratio;cam.right=z*ratio;cam.top=z;cam.bottom=-z;cam.updateProjectionMatrix();draw()
}
function rotate(a){angle+=a;draw()}
function draw(){
 if(!active||document.hidden)return
 let t=quiet?0:performance.now()*.001
 active.rotation.y=angle+(isGun&&!quiet?.64*Math.sin(t*.78):0)
 if(head)head.quaternion.copy(base).multiply(new T.Quaternion().setFromEuler(new T.Euler(.016*Math.sin(t*2),.085*Math.sin(t*.85),0)))
 if(spine)spine.quaternion.copy(rest).multiply(new T.Quaternion().setFromEuler(new T.Euler(.018*Math.sin(t*2),0,0)))
 updateLamps(rig,cam,lamps);renderer.render(scene,cam)
}
function aim(b,end,axis){
 if(!b||!end)return
 let q=new T.Quaternion().setFromUnitVectors(end.getWorldPosition(v()).sub(b.getWorldPosition(v())).normalize(),axis.normalize())
 const parent=b.parent.getWorldQuaternion(new T.Quaternion())
 b.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent));b.updateMatrixWorld(true)
}
function dispose(obj){obj.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(let m of [].concat(o.material)){m.map?.dispose();m.dispose()}})}
function stop(){clearInterval(timer);request++;if(active){scene.remove(active);dispose(active);active=null}if(renderer)renderer.domElement.hidden=true}
function reduce(value){quiet=value;clearInterval(timer);if(active){draw();if(!quiet)timer=setInterval(draw,50)}}
async function load(h,i,r){
 const ticket=++request
 try{
 setup()
 const gltf=new GLTFLoader()
 let root=(await (window.packed?gltf.parseAsync(Uint8Array.from(atob(window.packed[h.id]),x=>x.charCodeAt(0)).buffer,''):gltf.loadAsync(h.mesh))).scene
 if(ticket!==request){dispose(root);return false}
 let f=new T.Group();f.add(root);root.updateMatrixWorld(true)
 
 isGun=!!h.weapon
 if(isGun){
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(v())
 root.position.sub(bounds.getCenter(v()))
 const pivot=new T.Group();pivot.add(root)
 if(size.z>size.x&&size.z>size.y)pivot.rotation.y=Math.PI/2
 else if(size.y>size.x)pivot.rotation.z=Math.PI/2
 pivot.scale.setScalar(1.86/Math.max(size.x,size.y,size.z))
 pivot.rotation.z+=.19;f.add(pivot);head=spine=null;angle=.15
 paintModel(root,{fit:true,unique:true,metal:.75,dotAmount:.7,rim:.6},rig,{phone:innerWidth<900})
 scene.add(f);active=f;renderer.domElement.hidden=false;resize();reduce(r)
 if(!r)renderer.domElement.animate([{translate:'-6% 0',scale:1.11},{translate:'0 0',scale:1}],{duration:240})
 return true
 }
 let height=new T.Box3().setFromObject(root).getSize(v()).y
 root.scale.multiplyScalar(1.8/height);root.updateMatrixWorld(true);root.position.y-=new T.Box3().setFromObject(root).min.y
 const bone=n=>root.getObjectByName('mixamorig'+n)||root.getObjectByName('mixamorig:'+n)||root.getObjectByName(n)
 let toe=bone('LeftToeBase'),foot=bone('LeftFoot')
 if(toe&&foot&&toe.getWorldPosition(v()).z<foot.getWorldPosition(v()).z)root.rotation.y+=Math.PI
 root.updateMatrixWorld(true)
 for(let [side,d] of [['Left',1],['Right',-1]]){
 let arm=bone(side+'Arm'),elbow=bone(side+'ForeArm'),hand=bone(side+'Hand')
 aim(arm,elbow,v(d*(.33+.04*(i%4)),-1,-.12))
 aim(elbow,hand,v(d*(d===1?-.25:.15),-.9,.46+.09*(i%3)))
 }
 head=bone('Head');base=head?.quaternion.clone();spine=bone('Spine2');rest=spine?.quaternion.clone()
 root.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.alphaTest=.32;o.material.transparent=false;o.material.side=T.DoubleSide}})
 paintModel(root,{fit:true,unique:true,steps:3,rim:.58,rimBrush:.84,shadowHue:.72,edgeRoughness:.5,dotSize:.038,dotAmount:.85,scratches:.72,chips:.57,warmLine:.62,metal:0},rig,{phone:innerWidth<900})
 scene.add(f);active=f;angle=(i%2?-1:1)*.24;renderer.domElement.hidden=false;resize();reduce(r)
 return true
 }catch(e){console.warn('Vista 3D',e);return false}
}
window.spinView={load,rotate,stop,reduce}
