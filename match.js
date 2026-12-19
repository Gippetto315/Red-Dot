const field=$('field'),ctx=field.getContext('2d'),arena=$('arena');
let w,h,focal,drawId;
let viewmodel, viewmodelLoad;
function startViewmodel(round) {
  viewmodelLoad ??= import('./viewmodel.js').then(module => viewmodel = module).catch(() => null);
  viewmodelLoad.then(module => { if (module && game === round) module.setActive(true); });
}
function stopViewmodel() { viewmodel?.setActive(false); }
const now=()=>Date.now()+(room?.offset||0)
function practice(test) {
  resetRoom()
  const gun = test ? focusGun.id : D.equip
  rangePrompt(gun)
}

function rangePrompt(gun, issue = '') {
  modal('Camera range', `
    <div class="tag acid">${G(gun).name}</div>
    <p>Hold your phone upright and face forward. Turn and tilt to follow the moving disc. Line it up with the crosshair and press Fire. Each hit sends the next disc in a new direction.</p>
    <p>Targets never fire back. Practice does not affect your match record.</p>
    ${issue ? '<p role="alert">' + issue + '</p>' : ''}
    <button class="action primary" onclick="startRange('${gun}',this)">Enable camera & motion</button>
  `, 'stopCamera();closeSheet()')
}

async function startRange(gun, button) {
  button.disabled = true
  button.textContent = 'Opening range…'
  const request = cameraRequest + 1
  try {
    if (!await openCamera(true)) return
    const state = makeRound([{name:D.name || 'You',gun},{name:'Disc',gun:'m9'}], 'range', Date.now() + 1000)
    state.camera = true
    begin(state, 0)
  } catch (error) {
    if (request !== cameraRequest) return
    stopCamera()
    rangePrompt(gun, error.message === 'motion'
      ? 'Motion data unavailable. Allow motion and orientation in Safari, then try again.'
      : 'Allow camera access in Safari and try again.')
  }
}

// The disc moves around the starting direction independently of the phone.
function moveDisc(a, t) {
  const p = a.s.players[1]
  const path = [[.12,.01],[-.28,.095],[.31,-.09],[-.14,-.125],[.21,.14],[-.32,-.025]]
  const [bearing,elevation] = path[a.me.hits % path.length]
  const phase = (t - a.s.start) / 1000
  const angle = bearing + .085 * Math.sin(phase * 1.42)
  p.x = a.me.x + 6 * Math.sin(angle)
  p.z = a.me.z + 6 * Math.cos(angle)
  p.y = 1.45 + 6 * (elevation + .045 * Math.sin(phase * 1.9))
}

function drawDisc(a,t) {
  a.disc = null
  if (t < a.s.start || t < a.nextDisc) return
  const p = a.s.players[1], b = project(p)
  drawDirection(a,p,b,'#defb43')
  if (!b) return
  const r = clamp(b.k * .32, 20, 56)
  a.disc = {x:b.x,y:b.y,r}
  ctx.save()
  ctx.shadowColor = '#0009'
  ctx.shadowBlur = 10
  dot(b.x,b.y,r+3,'#10151a')
  ctx.shadowBlur = 0
  dot(b.x,b.y,r,'#defb43')
  dot(b.x,b.y,r*.80,'#161c22')
  dot(b.x,b.y,r*.56,'#eef2ed')
  dot(b.x,b.y,r*.46,'#161c22')
  dot(b.x,b.y,r*.23,'#ff7135')
  ctx.restore()
}


function center(){game.base=gyro;game.pitch0=tilt;game.yaw=game.me.yaw;game.pitch=game.cam?0:-.05}
function resize(){
 const r=Math.min(devicePixelRatio,2);w=arena.clientWidth;h=arena.clientHeight;field.width=w*r;field.height=h*r;ctx.setTransform(r,0,0,r,0,0)
 focal=game.cam?Math.max(w,h)*.8:Math.min(w*1.38,h*1.45)
}
function begin(s,id){
 closeSheet();arena.hidden=false;$('app').hidden=true;
 let a=game={s,id,cam:s.mode==='camera'||s.camera===true,launches:new Map(),me:s.players[id],seen:0,vt:-1,poses:[],tracked:0,kind:0,fx:[],lastSent:0,nextDisc:0,seenPuff:0,localNext:0}
 if(a.cam){arena.prepend(feed);feed.removeAttribute('style')}else{feed.hidden=true}center();resize();unlockSound();startViewmodel(a)
 $('top').innerHTML=`<div id="health" class="chunk"></div><div class="chunk" id="clock" style="text-align:center"></div><div class="mini">${a.cam?'<button onclick="center()">Center</button>':''}<button aria-label="Leave" onclick="quit()">${I('close')}</button></div>`
 $('hud').className=D.left?'left':''
 if (s.mode === 'preview') {
   $('hud').innerHTML = throwable.map((name, kind) =>
     '<button class="previewType" onclick="replayIncoming(' + kind + ')">' + name + '</button>'
   ).join('');
   field.onpointerdown = field.onpointermove = field.onpointerup = field.onpointercancel = null;
   frame();
   return;
 }
 $('hud').innerHTML=`<div class="mini"><button id="swap" onclick="swap()"></button><button id="lob">${I('bomb',22)}Throw</button></div><div class="mini"><button id="ammo" onclick="action({type:'reload'})"></button><button id="trigger">Fire</button></div>`
 $('trigger').onpointerdown=e=>{e.preventDefault();fire(w/2,h/2)}
 $('trigger').onclick=e=>{if(e.detail===0)fire(w/2,h/2)}
 $('lob').onpointerdown=e=>{if(!game)return;e.currentTarget.setPointerCapture(e.pointerId);game.drag={x:e.clientX,y:e.clientY,range:game.s.radius*2,side:0}}
 $('lob').onpointermove=e=>{let d=game?.drag;if(!d)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;d.cancel=e.clientY>d.y+36;d.range=clamp(.8+(d.y-e.clientY)*12/(h*.56),.8,12);d.side=clamp((e.clientX-d.x)/w*2,-1.5,1.5)}
 $('lob').onpointerup=()=>{let d=game?.drag;if(!d)return;game.drag=null;if(!d.cancel)action({type:'throw',kind:game.kind,yaw:viewYaw()+d.side,range:d.range})}
 $('lob').onpointercancel=()=>{if(game)game.drag=null}
 if(a.cam){
   field.onpointerdown = field.onpointermove = field.onpointerup = field.onpointercancel = null
   return frame()
 }
 field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);a.pan={x:e.clientX,y:e.clientY,yaw:a.yaw,pitch:a.pitch}}
 field.onpointermove=e=>{let d=a.pan;if(!d)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>7)d.moved=true;if(d.moved){a.yaw=d.yaw-(e.clientX-d.x)*2.2/w;a.pitch=clamp(d.pitch+(e.clientY-d.y)/focal,-.85,.85)}}
 field.onpointerup=e=>{if(!a.pan)return;if(!a.pan.moved)fire(e.clientX,e.clientY);a.pan=null}
 field.onpointercancel=()=>a.pan=null
 frame()
}
window.addEventListener('resize',()=>{if(game)resize()})
window.addEventListener('keydown',e=>{if(!game||sheet.open||e.repeat)return;if(e.code==='Space'){e.preventDefault();fire(w/2,h/2)}if(e.key==='r')action({type:'reload'});if(e.key==='Escape')quit()})
function quit(){if(['range','preview'].includes(game.s.mode))return exitGame();modal('Leave match?',`<p>${room?.host?'Leaving closes the room for all players.':'The round keeps running until you leave.'}</p><button class="action primary" onclick="closeSheet()">Keep playing</button><button class="action" onclick="exitGame()">Leave</button>`)}
function exitGame(){stopViewmodel();cancelAnimationFrame(drawId);game=null;resetRoom();arena.hidden=true;$('app').hidden=false;focusGun=G(D.equip);go(0)}
function swap(){let a=game;for(let i=1;i<=3;i++){let k=(a.kind+i)%3;if(a.me.stock[k]){a.kind=k;break}}}
const viewYaw=()=>game.yaw+(game.cam?gyro-game.base:0),viewPitch=()=>game.pitch+(game.cam?tilt-game.pitch0:0)
function project(o,y=o.y){
 let a=game,dx=o.x-a.me.x,dz=o.z-a.me.z,b=viewYaw(),r=dx*Math.cos(b)-dz*Math.sin(b),z=dx*Math.sin(b)+dz*Math.cos(b),dy=y-1.45,p=viewPitch()
 let depth=z*Math.cos(p)+dy*Math.sin(p)
 if(depth<.09)return null
 return {x:w/2+r*focal/depth,y:h/2-(dy*Math.cos(p)-z*Math.sin(p))*focal/depth,k:focal/depth}
}
function bodyBox(p){let b=project(p,1.85);if(!b)return;let k=b.k*1.85/210;return {x:b.x-50*k,y:b.y,k}}
function trackFrame(){
 let a=game
 if(!tracker || !feed.videoWidth || !feed.videoHeight || feed.readyState<2 || feed.currentTime===a.vt || performance.now()-a.tracked<48)return
 a.vt=feed.currentTime
 let vw=feed.videoWidth,vh=feed.videoHeight,scale=Math.max(w/vw,h/vh)
 focal=Math.max(vw,vh)*scale*.8
 try{
 const stamp=performance.now(),points=tracker.detectForVideo(feed,stamp).landmarks
 a.trackingError=false;a.tracked=stamp;a.poses=points.map(l=>l.map(p=>({x:w/2+(p.x-.5)*vw*scale,y:h/2+(p.y-.5)*vh*scale,v:p.visibility??0})))
 }catch{a.poses=[];a.trackingError=true}
}
function identify(l){
 const others=game.s.players.filter(p=>p.id!==game.id)
 if(others.length===1)return game.poses.length===1?others[0]:null
 let x=(l[11].x+l[12].x)/2
 let sorted=others.map(p=>({p,d:Math.abs((project(p,1.45)?.x??-1e5)-x)})).sort((a,b)=>a.d-b.d)
 let best=sorted[0]
 if(best.d>focal*.16||sorted[1].d-best.d<focal*.065)return null
 if(game.poses.some(o=>o!==l&&Math.abs((o[11].x+o[12].x)/2-project(best.p,1.45).x)<focal*.16))return null
 return best.p
}
function choose(x,y){
 let a=game
 if(a.s.mode==='range'){
   const b=a.disc
   if(!b || Math.hypot(x-b.x,y-b.y)>b.r)return {}
   return {to:1,hit:{zone:'Disc',u:50,v:60,confidence:1}}
 }
 if(a.cam){
 if(performance.now()-a.tracked>220)return {}
 let found=[]
 for(const l of a.poses){let p=identify(l),hit=bodyHit(l,x,y);if(hit&&p?.hp)found.push({to:p.id,hit})}
 return found.length===1?found[0]:{}
 }
 for(const p of a.s.players.filter(p=>p.id!==a.id&&p.hp).sort((p,q)=>dist(p,a.me)-dist(q,a.me))){
 const b=bodyBox(p);if(!b)continue;let hit=intersect((x-b.x)/b.k,(y-b.y)/b.k);if(hit)return {to:p.id,hit}
 }
 return {}
}
function resolveAction(id, input, time) {
  const state = game.s;
  const before = state.throws.length;
  const accepted = apply(state, id, input, time);
  if (accepted || state.end || before !== state.throws.length) pushState();
  return accepted;
}
function action(m){
 if (game.s.mode === 'preview') return false
 let a=game,t=now(),p=a.me
 if(t<a.s.start||a.s.end||!p.hp||p.loading>t)return false
 if(m.type!=='reload'&&(p.next>t||p.blind>t||a.localNext>t))return false
 if(m.type==='fire'&&!p.ammo){sound('dry');return false}
 if(m.type==='throw'&&!p.stock[m.kind]||m.type==='reload'&&p.ammo===G(p.gun).mag)return false
 const empty = p.ammo === 0
 if(room&&!room.host)send(room.link,{k:'act',a:m,start:a.s.start})
 else if(!resolveAction(a.id,m,t))return false
 a.localNext=t+(m.type==='fire'?G(p.gun).delay:m.type==='reload'?1500/G(p.gun).rel:500)
 if (m.type === 'fire') viewmodel?.play('fire', Math.min(230, G(p.gun).delay))
 if (m.type === 'reload') viewmodel?.play(empty ? 'empty' : 'tactical', 1500 / G(p.gun).rel)
 sound(m.type==='fire'?p.gun:m.type==='throw'?'rack':'magin')
 return true
}
function fire(x,y){
 if(!game)return
 if(game.cam){
   x=w/2;y=h/2
   if(game.s.mode!=='range')trackFrame()
 }
 let m=choose(x,y);if(action({type:'fire',...m})){
 if(game.s.mode==='range' && m.hit){
   game.disc=null
   game.nextDisc=now()+320
 }
 game.lastAim={x,y,t:now()};if(m.hit&&!obstructed(game.s,game.me,game.s.players[m.to],now()))(game.aims??=[]).push({x,y,t:now()})
 }}
function feedback(){
 let a=game,t=now();a.me=a.s.players[a.id]
 for(let e of a.s.events){
 if(e.id<=a.seen)continue;a.seen=e.id
 if(e.to===a.id){a.red=t+330;if(!D.muted)navigator.vibrate?.(35)}
 if(e.by===a.id){let aim=e.zone==='Area'?null:a.aims?.splice(a.aims.findIndex(o=>o.t>=e.t-800),1)[0];a.fx.push({x:aim?.x??w/2,y:aim?.y??h/2,t,loss:e.loss,zone:e.zone})}
 }
 for (const effect of a.s.puffs) {
   if (effect.t <= a.seenPuff) continue
   a.seenPuff = effect.t
   sound(effect.kind === 0 ? 'rifle2' : 'blaster1', .54)
 }
 for(let p of a.s.players)if(p.id!==a.id&&p.last&&p.last!==(a.heard??={})[p.id]){a.heard[p.id]=p.last;sound(p.gun,.23)}
}
function simulate(a,t){
 const s=a.s,me=a.me
 if(s.mode==='range'){
   moveDisc(a,t)
   me.hp=100;me.stock=[2,1,1]
   if(s.events.length>100)s.events.splice(0,50)
 }
 const active = s.throws.length
 updateRound(s,t)
 if(room?.host&&(active!==s.throws.length||s.end||t-a.lastSent>420)){a.lastSent=t;pushState()}
}
function frame(){
 let a=game;if(!a)return
 let t=now(),s=a.s
 if(!s.end&&(!room||room.host))simulate(a,t)
 feedback()
 if (s.end) {
   // Freeze scoring immediately. Leave the final burst visible before opening the report.
   const burst = s.puffs.some(effect => effect.kind === 0 && effect.t <= s.end && effect.t + 650 > t)
   if (!burst || t < s.end - 1000) return finishRound()
 }
 if(a.cam){if(t<s.start&&s.mode!=='preview')center();if(s.mode!=='range')trackFrame();t=now()}
 drawWorld(a,t);hud(a,t)
 drawId=requestAnimationFrame(frame)
}
function hud(a,t){
 let m=a.me,s=a.s,g=G(m.gun),r=Math.ceil((s.start+120000-t)/1000),pre=Math.ceil((s.start-t)/1000)
 const set=(id,b)=>{let el=$(id);if(el._last!==b){el.innerHTML=b;el._last=b}}
 if (s.mode === 'preview') {
   set('health','Incoming');
   set('clock',throwable[a.kind]);
   set('notice',pre>0?'Face forward':s.throws.length||s.puffs.length?'':'Tap an effect to replay');
   return;
 }
 set('health',`${m.hp} HP ${bar(m.hp/100)}`)
 set('clock',s.mode==='range'?`${m.hits} / ${m.shots} · ${pct(m.hits,m.shots)}`:`${Math.floor(Math.max(0,r)/60)}:${num(Math.max(0,r)%60)} · ${s.players.filter(p=>p.hp).length} alive`)
 set('ammo',`${m.ammo} / ${g.mag}<small>${m.loading?'Loading…':'Reload'}</small>`)
 set('swap',throwable[a.kind]+' ×'+m.stock[a.kind]+' ↻')
 let n=pre>0?(a.cam?'Face center · ':'Ready · ')+pre:!m.hp?'Eliminated • Spectating':m.blind>t?'Pulse • Disabled':a.drag?(a.drag.cancel?'Cancel':a.drag.range.toFixed(1)+' m'):!m.ammo?'Tap reload':a.cam?(a.trackingError?'Tracking unavailable':!a.poses.length?'No player in view':!a.poses.some(l=>identify(l))?'Check player positions':''):t<s.start+2700?'Tap target or drag to aim':''
 if(s.mode==='range' && !a.drag && m.ammo)n=pre>0?'Hold steady':!m.shots?'Move phone to aim · Press Fire':''
 set('notice',n)
}
function line(x,y,u,v,color,width=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function dot(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=c;ctx.fill()}
function textAt(t,x,y,c='white',size=16){
 ctx.textAlign='center';ctx.font='800 '+size+'px B';ctx.strokeStyle='#101317';ctx.lineWidth=3;ctx.strokeText(t,x,y);ctx.fillStyle=c;ctx.fillText(t,x,y)
}
function drawWorld(a,t){
 ctx.clearRect(0,0,w,h);let s=a.s
 if(!a.cam){
 let grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#111923');grad.addColorStop(.53,'#364348');grad.addColorStop(1,'#0e1116');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
 let b=project({x:i,z:j},0);if(!b)continue
 for(let c of [project({x:i+1,z:j},0),project({x:i,z:j+1},0)])if(c)line(b.x,b.y,c.x,c.y,'#abcda531')
 }
 for(let i=0;i<32;i++){
 let x=10*Math.sin(i*tau/32),z=10*Math.cos(i*tau/32),p=project({x,z},0),q=project({x,z},4)
 if(p&&q){line(p.x,p.y,q.x,q.y,'#97abba25',q.k*.12);line(p.x,p.y,p.x,p.y-12,'#deff45',3)}
 }
 }
 if(s.mode==='range')drawDisc(a,t)
 else for(let p of s.players){
 if(p===a.me||!p.hp)continue
 let b=bodyBox(p)
 if(!b||b.x< -b.k*50||b.x+50*b.k>w){
 let theta=ang(a.me,p)-viewYaw(),side=Math.sin(theta)<0
 textAt((side?'‹ ':'')+(p.id+1)+(side?'':' ›'),side?21:w-21,h*.39+17*p.id,'#defb43');continue}
 if(!a.cam){
 ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.k,b.k);ctx.lineCap='round'
 for(let [x,y,u,v,r] of shape)line(x,y,u,v,'#b1bfc1',r*2)
 for(let [x,y,u,v,r] of shape)line(x,y,u,v,'#202930',r*2-2)
 line(39,18,61,18,'#ff7243',6);line(38,49,62,49,'#646f72',5)
 for(let j=0;j<4;j++)line(38,60+j*8,62,60+j*8,'#465259',4)
 ctx.restore()
 }
 const x=b.x+50*b.k,y=clamp(b.y-18,88,h-104)
 textAt((p.id+1)+' · '+p.name.toUpperCase()+'  '+p.hp,x,y,'white',15);line(x-42,y+7,x+42,y+7,'#313538',4);line(x-42,y+7,x-42+.84*p.hp,y+7,'#fc7047',4)
 }
 if(a.cam&&D.lines)for(let l of a.poses)for(let [i,j] of [[11,12],[11,23],[12,24],[23,24],[11,13],[13,15],[12,14],[14,16],[23,25],[25,27],[24,26],[26,28]])if(l[i].v>.62&&l[j].v>.62)line(l[i].x,l[i].y,l[j].x,l[j].y,'#deff45aa',2)
 if(a.drag&&!a.drag.cancel){
 let d=a.drag,q=projectile(a.me,viewYaw()+d.side,d.range,a.kind,t)
 for(let i=0;i<=32;i++){let b=project(pointAt(q,t+q.time*i/32));if(b)dot(b.x,b.y,i===32?11:2,'#defb43')}
 }
 for(const effect of s.puffs) drawImpact(a,effect,t)
 drawFlights(a,t)
 if(a.me.blind>t){ctx.fillStyle='#436072aa';ctx.fillRect(0,0,w,h)}
 if(a.red>t){ctx.strokeStyle='#f34736aa';ctx.lineWidth=24;ctx.strokeRect(0,0,w,h)}
 if (s.mode==='preview') return
 let x=w/2,y=h/2,color=choose(x,y).hit?'#deff45':'#fff'
 for(let i of [-1,1]){line(x+7*i,y,x+18*i,y,color,2);line(x,y+7*i,x,y+18*i,color,2)}
 dot(x,y,1.8,color)
 if(a.lastAim&&t-a.lastAim.t<95)dot(a.lastAim.x,a.lastAim.y,5,'#ffad4d')
 a.fx=a.fx.filter(e=>t-e.t<540)
 for(let e of a.fx){let u=(t-e.t)/540;ctx.globalAlpha=1-u
 for(let i of [-1,1])for(let j of [-1,1])line(e.x+5*i,e.y+5*j,e.x+15*i,e.y+15*j,'#deff45',3)
 textAt(e.zone==='Disc'?'HIT':'−'+e.loss+' '+e.zone,e.x,e.y-24-u*34,'#deff45',20);ctx.globalAlpha=1}
 textAt(G(a.me.gun).name.toUpperCase(),w/2,h-(w<500?110:32),'#c7cfd2',14)
}
