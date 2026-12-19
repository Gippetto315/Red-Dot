import * as T from 'three'
export function mount(host, names, initial) {
 const canvas=host.querySelector('canvas'), slider=host.querySelector('input'), select=host.querySelector('select'), play=host.querySelector('.playback'), caption=host.querySelector('output')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const scene=new T.Scene(), cam=new T.PerspectiveCamera(34,1,.01,50)
 const rig=new T.Group(), figure=new T.Group()
 scene.add(rig);rig.add(figure)
 const light=new T.DirectionalLight(0xe9faff,3.2), rim=new T.DirectionalLight(0x38dfff,4)
 light.position.set(3,4,4);rim.position.set(-3,2,-3)
 scene.add(new T.HemisphereLight(0xd9eeff,0x647c92,1.3),light,rim)
 const mat=(color,metalness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness:.36})
 const dark=mat(0x172731), shell=names.map(()=>mat(0x7996a7)), trim=mat(0x87f7ff)
 const ball=new T.SphereGeometry(1,36,24), parts=[]
 function add(parent,geo,m,x,y,z,a,b,c,id){
   const mesh=new T.Mesh(geo,m)
   mesh.position.set(x,y,z);mesh.scale.set(a,b,c);parent.add(mesh)
   if(id!=null){mesh.userData.zone=id;parts.push(mesh)}
   return mesh
 }
 function body(id,x,y,z,a,b,c,angle=0,m=shell[id]){
   const piece=add(figure,ball,m,x,y,z,a,b,c,id)
   piece.rotation.z=angle
   return piece
 }
 body(0,0,.817,0,.113,.15,.12)
 body(0,0,.815,.064,.116,.052,.075,0,dark)
 body(0,0,.82,.124,.081,.008,.018,0,trim)
 body(0,0,.661,0,.063,.088,.065,0,dark)
 body(1,0,.453,0,.249,.21,.142)
 body(2,0,.21,0,.17,.175,.113)
 body(2,0,.043,0,.202,.112,.13,0,dark)
 for(const sign of [-1,1]){
   const arm=sign<0?3:4, leg=arm+2
   body(arm,sign*.241,.524,0,.09,.092,.094)
   body(arm,sign*.293,.375,0,.07,.163,.075,sign*.29)
   body(arm,sign*.34,.215,0,.058,.059,.062,0,dark)
   body(arm,sign*.375,.082,.023,.058,.14,.065,sign*.245)
   body(arm,sign*.419,-.109,.048,.053,.086,.054,sign*.2,dark)
   body(leg,sign*.125,-.19,0,.096,.248,.109,sign*.085)
   body(leg,sign*.144,-.429,.005,.071,.079,.08,0,dark)
   body(leg,sign*.158,-.65,-.01,.068,.203,.076,sign*.07)
   body(leg,sign*.173,-.887,.044,.08,.079,.155,0,dark)
 }
 const floor=new T.GridHelper(6,24,0x419ca4,0x28424b)
 floor.position.y=-.97;scene.add(floor)
 const flat=color=>new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide})
 for(const r of [.58,.605,.84]){
   const circle=add(rig,new T.RingGeometry(r,r+.006,96),flat(0x4f9da9),0,-.965,0,1,1,1)
   circle.rotation.x=-Math.PI/2
 }
 const centers=[[0,.817,.14],[0,.47,.144],[0,.215,.117],[-.29,.38,.077],[.29,.38,.077],[-.13,-.187,.112],[.13,-.187,.112]]
 const marker=new T.Group();rig.add(marker)
 const pulse=add(marker,new T.RingGeometry(.92,1,64),flat(0xcafa42),0,0,0,1,1,1)
 const dot=add(marker,ball,flat(0xecffae),0,0,0,.02,.02,.02)
 const spark=add(marker,ball,flat(0xffbe5b),0,0,0,.018,.018,.06)
 const flecks=Array.from({length:19},()=>add(marker,ball,flat(0xffde87),0,0,0,.006,.006,.006))
 let zone,angle=.2,tilt=0,time=0,playing=true,previous=0,drag
 const ray=new T.Raycaster()
 function choose(id){
   zone=id;select.value=String(id)
   marker.position.fromArray(centers[id])
   shell.forEach((m,i)=>m.color.set(i===id?0xc8ed40:0x7393a9))
   angle=.2;tilt=0;time=0;playing=true
 }
 choose(initial)
 select.onchange=()=>choose(+select.value)
 slider.oninput=()=>{playing=false;time=+slider.value/1000}
 play.onclick=()=>{if(time>=1){time=0;playing=true}else playing=!playing}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:angle,b:tilt}}
 canvas.onpointermove=e=>{
   if(!drag)return
   angle=drag.a+(e.clientX-drag.x)*.012
   tilt=T.MathUtils.clamp(drag.b+(e.clientY-drag.y)*.006,-.52,.52)
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
   if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7){
     const r=canvas.getBoundingClientRect()
     ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
     const hit=ray.intersectObjects(parts,false)[0]
     if(hit)choose(hit.object.userData.zone)
   }
   drag=null
 }
 function frame(stamp){
   if(!host.isConnected||!host.closest('dialog')?.open){
     renderer.setAnimationLoop(null)
     scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
     renderer.dispose();return
   }
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   if(cam.aspect!==w/h||canvas.dataset.dim!==w+'x'+h){
     canvas.dataset.dim=w+'x'+h;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
   }
   if(playing&&previous)time=Math.min(1,time+Math.min(80,stamp-previous)/4350)
   previous=stamp
   if(time>=1)playing=false
   const u=Math.max(0,(time-.42)/.58),zoom=Math.sin(time*Math.PI)**2
   const z=Math.max(3.65,1.85/cam.aspect)*(1-.44*zoom)
   const focus=marker.position.clone().applyAxisAngle(new T.Vector3(0,1,0),angle).multiplyScalar(zoom)
   rig.rotation.y=angle
   cam.position.set(focus.x,focus.y+z*Math.sin(tilt),focus.z+z*Math.cos(tilt));cam.lookAt(focus)
   const wobble=Math.sin(u*16)*Math.exp(-u*6)
   figure.rotation.x=-wobble*.065
   figure.position.z=-.085*wobble
   spark.visible=time<.42
   spark.position.set(.72*(1-time/.42),.23*(1-time/.42),1.35*(1-time/.42))
   spark.rotation.y=.49
   pulse.scale.setScalar(.034+.25*u);pulse.material.opacity=1-u
   dot.visible=time>=.42
   flecks.forEach((f,j)=>{
     const a=j*2.4,r=(.12+(j%7)*.055)*u
     f.position.set(Math.cos(a)*r,Math.sin(a)*r-.19*u*u,.14*u)
     f.material.opacity=1-u;f.visible=u>0
   })
   slider.value=Math.round(time*1000)
   play.textContent=time>=1?'Replay':playing?'Pause':'Play'
   caption.textContent=(time<.42?'Approach':u<.28?'Contact':'Rebound')+' · '+names[zone]
   renderer.render(scene,cam)
 }
 renderer.setAnimationLoop(frame)
}
