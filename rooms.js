let room=null,game=null,tracker,stream,feed=document.querySelector('video'),gyro=0,tilt=0;
function playMenu(){modal('Play',`<div class="tag acid">${G(D.equip).name}</div>${row('Create room','Camera match · 2–8 players','setup(true)','plus')}${row('Join room','Enter a friend’s code','setup(false)','people')}${row('Incoming throw','See what your opponent sees','previewMenu()','bomb')}${row('Camera range','Move your phone to track the disc','practice(false)','aim')}${row('Impact lab','Rotate a 3D dummy and replay a game hit','impactLab()','aim')}${row('How to play','Aiming, camera setup and throw controls','instructions()','box')}`)}
function instructions(){modal('Field guide',`<h3>Last player standing</h3><p>Start with 100 HP. At two minutes, highest HP wins. Eliminations and damage break ties. In the virtual arena, drag to aim and tap Fire, or tap a target directly.</p><h3>Camera match</h3><p>Use a separate phone per player. Stand at equal intervals on the circle shown in the lobby, face the center and stay on your spot. Turn and tilt your phone to aim the center crosshair. Press Fire to shoot. Tap Center while facing the middle to reset your view. Enable motion for direction markers and throws.</p><p>Only play with participants in a clear space. Keep each person in their own lane. A frame with unclear identity or weak tracking can miss. Video stays on the phone.</p><h3>Throw</h3><p>Tap the type to switch. Tap Throw to send it across the circle. Hold Throw and slide up for distance, sideways for direction. Release to launch, slide down to cancel. Frag costs HP within 2.4 m, smoke blocks shots and pulse briefly disables firing. Watch the incoming timer and the arrow when a throw leaves your view.</p><button class="action primary" onclick="playMenu()">Back to play</button>`)}
function setup(host){modal(host?'Create room':'Join room',`<label>Call sign<input id="nick" maxlength="16" value="${esc(D.name)}" placeholder="Player"></label>${host?`<label>Match type<select id="mode"><option value="camera">Camera match</option><option value="arena">Virtual arena</option></select></label><label>Arena diameter<select id="size">${[4,5,6,7,8,9,10].map(n=>`<option ${n===6?'selected':''}>${n}</option>`).join('')}</select></label><small>Metres between opposite positions. Match the space you’re using for camera play.</small>`:`<label>Room code<input id="code" autocomplete="off" maxlength="6" placeholder="6 digits" inputmode="numeric"></label>`}
<p id="netmsg">All phones need the same edition of Sidearm and internet access.</p><button class="action primary" onclick="connectRoom(${host})">${host?'Create room':'Join'}</button>`,'playMenu()')}
function resetRoom(){
 let r=room;room=null;if(r){clearTimeout(r.timer);clearInterval(r.ping);r.peer?.destroy()}
 stopCamera()
}
function failRoom(msg){if(game)exitGame();resetRoom();modal('Connection ended',`<p>${esc(msg)}</p><button class="action primary" onclick="playMenu()">Back to play</button>`)}
function send(c,data){try{if(c?.open)c.send(data)}catch{}}
function broadcast(data){if(room?.host)for(let c of room.conns)send(c,data)}
function lobby(){
 const r=room;if(!r||game)return
 let ok=r.list.length>1&&r.list.every(x=>x.ready)
 let diagram=r.mode==='camera'?`<div style="text-align:center"><svg width="164" height="140" viewBox="-90 -75 180 150"><circle r="54" stroke="#64686c" stroke-dasharray="4 3" fill="none"/><text y="5" fill="white" text-anchor="middle">${r.radius*2} m</text>${r.list.map((x,i)=>`<g transform="translate(${54*Math.sin(i*tau/r.list.length)} ${54*Math.cos(i*tau/r.list.length)})"><circle r="13" fill="${i==r.id?'#defb43':'#ddd'}"/><text y="5" text-anchor="middle" fill="black">${i+1}</text></g>`).join('')}</svg><p>Stand on your numbered spot facing the center. Stay there during play. Keep each player in their own lane.</p></div>`:''
 modal(r.mode==='camera'?'Camera lobby':'Arena lobby',`<div class="panel line"><div><small>Room code</small><h2 class="acid" style="letter-spacing:5px">${r.code}</h2></div><button class="action" onclick="copyCode(this)">Copy</button></div>${diagram}
 ${r.list.map((x,i)=>`<div class="line"><strong>${i+1} · ${esc(x.name)} ${i==r.id?'(you)':''}</strong><small>${x.ready?'Ready':'Setting up'}</small></div>`).join('')}
 <p id="netmsg">${r.message||(r.loadingCamera&&!r.list[r.id]?.ready?'Loading camera…':'')||(!ok?'Waiting for players…':r.host?'Everyone is ready.':'Waiting for host…')}</p>
 ${r.mode==='camera'&&!r.list[r.id]?.ready&&!r.loadingCamera?'<button class="action primary" onclick="readyCam(this)">Enable camera & motion</button>':''}
 ${r.host?`<button class="action primary" ${ok?'':'disabled'} onclick="startRoom()">Start match</button>`:''}`,'leaveLobby()')
}
function leaveLobby(){resetRoom();playMenu()}
async function copyCode(btn){try{await navigator.clipboard.writeText(room.code);btn.textContent='Copied'}catch{btn.textContent=room.code}}
function syncLobby(){let r=room;r.conns.forEach((c,i)=>send(c,{k:'lobby',list:r.list,id:i+1,mode:r.mode,radius:r.radius}));lobby()}
function connectRoom(host){
 const code=host?String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000):$('code').value.trim()
 if(!/^\d{6}$/.test(code))return $('netmsg').textContent='Enter all six digits.'
 if(!window.Peer)return $('netmsg').textContent='Network library unavailable. Reload and try again.'
 D.name=$('nick').value.trim().slice(0,16)||'Player';save()
 let name=D.name,gun=D.equip,mode=host?$('mode').value:'',radius=host?+$('size').value/2:3
 const r=room={host,code,mode,radius,id:0,offset:0,list:[{name,gun,ready:mode==='arena'}],conns:[]}
 modal('Connecting',`<p>Opening room ${code}…</p>`,'leaveLobby()')
 const key='sidearm315-v4-'+code
 let peer=r.peer=new Peer(host?key:undefined,{debug:0})
 r.timer=setTimeout(()=>{if(r===room)failRoom('Room unreachable. Check the code and try another network.')},16500)
 peer.on('error',err=>{if(r===room&&(!host||!r.live))failRoom(err.type==='peer-unavailable'?'Room not found. Ask the host for the current code.':'Unable to connect. Check the network and try again.')})
 peer.on('open',()=>{
 if(r!==room)return
 if(host){clearTimeout(r.timer);syncLobby();return}
 const c=r.link=peer.connect(key,{reliable:true,serialization:'json'})
 c.on('open',()=>{send(c,{k:'join',name,gun});const ping=()=>send(c,{k:'ping',time:Date.now()});ping();r.ping=setInterval(ping,4000)})
 c.on('close',()=>{if(room===r)failRoom('The host closed the room.')})
 c.on('data',m=>{
 if(room!==r||!m)return
 if(m.k==='busy')return failRoom('The match is full or in progress.')
 if(m.k==='pong'){let delay=Date.now()-m.time;if(delay<(r.best||Infinity)){r.best=delay;r.offset=m.host+delay/2-Date.now()}}
 if(m.k==='lobby'){clearTimeout(r.timer);Object.assign(r,{list:m.list,id:m.id,mode:m.mode,radius:m.radius});lobby()}
 if(m.k==='start'&&!game){r.live=true;begin(m.s,r.id)}
 if(m.k==='state'&&game&&game.s.start===m.s.start){game.s=m.s;feedback()}
 })
 })
 peer.on('connection',c=>{
 if(!host){c.close();return}
 c.on('data',m=>{
 if(r!==room||!m)return
 if(m.k==='ping')return send(c,{k:'pong',time:m.time,host:Date.now()})
 let id=r.conns.indexOf(c)+1
 if(!id&&m.k==='join'){
 if(r.live||r.list.length>=8)return send(c,{k:'busy'})
 r.conns.push(c);r.list.push({name:String(m.name).slice(0,16),gun:G(m.gun).id,ready:mode==='arena'});syncLobby()
 }else if(id&&m.k==='ready'&&!r.live){r.list[id].ready=true;syncLobby()}
 else if(id&&m.k==='act'&&r.live&&game&&m.start===game.s.start){resolveAction(id, m.a, Date.now())}
 })
 c.on('close',()=>{if(room!==r)return;let i=r.conns.indexOf(c);if(i<0)return
 if(r.live){if(game){let p=game.s.players[i+1];p.hp=0;p.left=true;stopIfDone(game.s,Date.now());pushState()}return}
 r.list.splice(i+1,1);r.conns.splice(i,1);syncLobby()})
 })
}
let cameraRequest = 0;
let poseLoad;

let motionReady = false;
async function openCamera(range = false) {
  motionReady = false;
  const request = ++cameraRequest;
  const motion = window.DeviceOrientationEvent?.requestPermission?.().catch(() => null);
  const capture = await navigator.mediaDevices.getUserMedia({
    video: {facingMode:{ideal:'environment'}, width:{ideal:1280}, height:{ideal:720}},
    audio: false
  });
  if (request !== cameraRequest) {
    capture.getTracks().forEach(track => track.stop());
    return false;
  }
  stream = capture;
  feed.srcObject = stream;
  feed.hidden = false;
  await feed.play();
  const permission = await motion;
  if (permission === "denied") throw new Error("motion");
  if (request !== cameraRequest) return false;
  window.addEventListener('deviceorientation', orient);
  const until = performance.now() + 3000
  while (!motionReady && performance.now() < until && request === cameraRequest)
    await new Promise(resolve => setTimeout(resolve, 50))
  if (request !== cameraRequest) return
  if (!motionReady) throw new Error('motion')
  if (range) return true;
  if (!tracker) {
    poseLoad ??= loadPoseModel().catch(error => {
      poseLoad = null;
      throw error;
    });
    tracker = await poseLoad;
  }
  return request === cameraRequest;
}

async function loadPoseModel() {
  const vision = await import('./vendor/vision.mjs');
  const files = await vision.FilesetResolver.forVisionTasks('./vendor/wasm');
  return vision.PoseLandmarker.createFromOptions(files, {
    baseOptions:{modelAssetPath:'./vendor/pose.task'},
    runningMode:'VIDEO', numPoses:7,
    minPoseDetectionConfidence:.6, minTrackingConfidence:.6, minPosePresenceConfidence:.6
  });
}

async function readyCam(btn) {
  const current = room;
  if (!current || current.loadingCamera) return;
  current.loadingCamera = true;
  btn.disabled = true;
  btn.textContent = 'Loading camera…';
  try {
    if (!await openCamera() || room !== current) return;
    current.message = 'Camera ready. Aim at the middle during countdown.';
    if (current.host) {
      current.list[0].ready = true;
      syncLobby();
    } else send(current.link, {k:'ready'});
  } catch (error) {
    if (room !== current) return;
    stopCamera();
    current.message = error.message === 'motion' ? 'Allow motion and orientation in Safari to track turns, then try again.' : 'Camera or tracking unavailable. Open in Safari, allow camera access and try again.';
    current.loadingCamera = false;
    lobby();
  }
}

function previewMenu(message = '') {
  modal('Incoming throw', `
    <p>Face forward when you start. Turn right as the throw approaches and watch it move left. Turn back to see the same path. Tap Center to reset your starting direction.</p>
    ${message ? '<p role="alert">' + message + '</p>' : ''}
    <button class="action primary" onclick="previewIncoming(true,this)">Use rear camera</button>
    <button class="action" onclick="previewIncoming(false,this)">Use practice range</button>
  `, 'stopCamera();playMenu()');
}

async function previewIncoming(camera, btn) {
  if (camera) {
    btn.disabled = true;
    btn.textContent = 'Opening camera…';
    const request = cameraRequest + 1;
    try {
      if (!await openCamera()) return;
    } catch (error) {
      if (request !== cameraRequest) return;
      stopCamera();
      previewMenu(error.message === 'motion' ? 'Allow motion and orientation in Safari to track turns, or use the practice range.' : 'Camera or tracking unavailable. Allow camera access in Safari or try the range.');
      return;
    }
  } else stopCamera();
  const roster = [{name:'You',gun:D.equip}, {name:'Opponent',gun:'m9'}];
  const state = makeRound(roster, 'preview', Date.now() + 900);
  state.camera = camera;
  begin(state, 0);
  replayIncoming(0);
}

function orient(e){
 if(e.alpha==null||e.beta==null||e.gamma==null)return
 motionReady=true
 const a=e.alpha*Math.PI/180,b=e.beta*Math.PI/180,c=e.gamma*Math.PI/180;
 let x=-Math.cos(a)*Math.sin(c)-Math.sin(a)*Math.sin(b)*Math.cos(c),y=-Math.sin(a)*Math.sin(c)+Math.cos(a)*Math.sin(b)*Math.cos(c)
 gyro=Math.atan2(x,y);tilt=Math.asin(clamp(-Math.cos(b)*Math.cos(c),-1,1))
}
function stopCamera(){cameraRequest++;stream?.getTracks().forEach(t=>t.stop());stream=null;document.body.prepend(feed);feed.style.cssText='position:fixed;width:1px;height:1px;pointer-events:none;opacity:.001';feed.srcObject=null;window.removeEventListener('deviceorientation',orient)}
function startRoom(){let r=room;if(!r?.host||r.list.length<2||!r.list.every(x=>x.ready))return;r.live=true
 const s=makeRound(r.list,r.mode,Date.now()+waitDur,r.radius);broadcast({k:'start',s});begin(s,0)}
function pushState(){if(room?.host&&game)broadcast({k:'state',s:game.s})}
