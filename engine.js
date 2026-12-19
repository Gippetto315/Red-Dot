// Shared arena coordinates in metres. Positive Z runs from position 1 to position 2.
const tau=Math.PI*2,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ang=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const waitDur=3200;
function makeRound(roster,mode,start,radius=3){
 const players=roster.map((p,i)=>{
 const a=tau*i/roster.length;
 return {id:i,name:p.name,gun:p.gun,x:radius*Math.sin(a),z:-radius*Math.cos(a),yaw:-a,hp:100,ammo:G(p.gun).mag,next:0,loading:0,stock:[2,1,1],shots:0,hits:0,kills:0,heads:0,reloads:0,chain:0,best:0,thrown:0,taken:0,dealt:0,blind:0}
 })
 return {mode,start,radius,players,events:[],throws:[],puffs:[],end:0,winner:-1,seq:0}
}
const throwable = ['Frag', 'Smoke', 'Pulse'];
const impactRadius = [2.4, 1.42, 2.7];
const launchDelay = 160;
function projectile(player, yaw, range, kind, release) {
  const time = 850 + range * 74;
  return {
    by: player.id, kind, x: player.x, z: player.z,
    dx: Math.sin(yaw) * range, dz: Math.cos(yaw) * range,
    t: release, time, land: release + time
  };
}

function pointAt(q, time) {
  const u = clamp((time - q.t) / q.time, 0, 1);
  // Keep a low arc for the phone's narrow landscape view.
  const rise = Math.min(1.14, .44 + Math.hypot(q.dx, q.dz) * .085);
  return {
    x: q.x + q.dx * u, z: q.z + q.dz * u,
    y: .1 + 1.22 * (1 - u) + 4 * u * (1 - u) * rise
  };
}
function hurt(s,p,v,d,hit,t){
 if(!v.hp)return
 const loss=Math.min(v.hp,d);v.hp-=loss;v.taken+=loss;if(p!==v)p.dealt+=loss;
 if(!v.hp){v.out=t;if(v!==p)p.kills++}
 s.events.push({id:++s.seq,by:p.id,to:v.id,loss,hp:v.hp,t,...hit})
}
function stopIfDone(s,t){
 if(s.end||s.mode==='range'||s.mode==='preview')return
 const alive=s.players.filter(p=>p.hp>0)
 if(alive.length<=1||t-s.start>=120000){
 s.end=t;alive.sort((a,b)=>b.hp-a.hp||b.kills-a.kills||b.dealt-a.dealt)
 let [a,b]=alive;s.winner=(!a||b&&a.hp==b.hp&&a.kills==b.kills&&a.dealt==b.dealt)?-1:a.id
 }
}
function obstructed(s,a,b,t){
 return s.puffs.some(q=>{if(q.until<t||q.kind!==1)return false;let x=b.x-a.x,z=b.z-a.z,u=clamp(((q.x-a.x)*x+(q.z-a.z)*z)/(x*x+z*z||1),0,1);return Math.hypot(q.x-a.x-u*x,q.z-a.z-u*z)<1.42})
}
function updateRound(s,t){
 if(s.end||t<s.start)return
 for(const p of s.players)if(p.loading&&p.loading<=t){p.loading=0;p.ammo=G(p.gun).mag}
 s.puffs=s.puffs.filter(q=>q.until>t)
 for(const q of s.throws)if(t>=q.land){
 const a=pointAt(q,q.land),p=s.players[q.by]
 s.puffs.push({...a,kind:q.kind,by:p.id,t:q.land,until:q.land+[850,5200,1000][q.kind]})
 if(s.mode==='preview'||s.mode==='range') continue
 for(const v of s.players){
 let d=dist(v,a)
 if(q.kind===0&&d<impactRadius[0])hurt(s,p,v,Math.ceil(60*(1-d/impactRadius[0])),{zone:'Area',range:+d.toFixed(2)},q.land)
 if(q.kind===2&&d<impactRadius[2])v.blind=q.land+2200
 }}
 s.throws=s.throws.filter(q=>q.land>t)
 stopIfDone(s,t)
}
function apply(s,id,m,t){
 updateRound(s,t)
 const p=s.players[id];if(!p||!p.hp||s.end||t<s.start||!m)return false
 const g=G(p.gun)
 if(m.type==='reload'&&!p.loading&&p.ammo<g.mag){p.loading=t+1500/g.rel;p.reloads++;return true}
 if(p.next>t||p.loading||p.blind>t)return false
 if(m.type==='throw'&&Number.isInteger(m.kind)&&p.stock[m.kind]>0&&Number.isFinite(m.yaw)&&Number.isFinite(m.range)){
 // Announce the release ahead of time so peers can show the start of the arc.
 const release = t + (s.mode === 'camera' || s.mode === 'arena' ? launchDelay : 0);
 p.stock[m.kind]--;
 p.thrown++;
 p.next = t + 500;
 s.throws.push(projectile(p, m.yaw, clamp(m.range, .6, 12), m.kind, release));
 return true
 }
 if(m.type!=='fire'||!p.ammo)return false
 p.ammo--;p.next=t+g.delay;p.shots++;p.last=t;
 const v=s.players[m.to],h=m.hit
 if(s.mode==='range' && v===s.players[1] && h?.zone==='Disc'){
   p.hits++
   s.events.push({id:++s.seq,by:id,to:v.id,t,loss:0,hp:v.hp,...h})
   return true
 }
 if(!v||!v.hp||v===p||!h||!Number.isFinite(h.u)||!Number.isFinite(h.v)||!zones.includes(h.zone)||obstructed(s,p,v,t)){p.chain=0;return true}
 const head=h.zone==='Head',d=head?g.head:Math.round(g.body*(h.zone.includes('arm')?.45:h.zone.includes('leg')?.6:h.zone==='Abdomen'?.85:1))
 p.hits++;p.heads+=+head;p.best=Math.max(p.best,++p.chain)
 hurt(s,p,v,d,{zone:h.zone,u:clamp(h.u,0,100),v:clamp(h.v,0,210),confidence:clamp(+h.confidence||0,0,1)},t)
 stopIfDone(s,t);return true
}
// The same shape list drives drawing, point tests and report coordinates.
const zones=['Head','Chest','Abdomen','Right arm','Left arm','Right leg','Left leg']
const shape=[[50,19,50,19,15],[50,54,50,66,23],[50,84,50,94,20],[26,45,11,111,9],[74,45,89,111,9],[38,111,30,198,11],[62,111,70,198,11]]
function segment(x,y,a,b,c,d){let dx=c-a,dy=d-b,u=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);return {u,d:Math.hypot(x-a-u*dx,y-b-u*dy)}}
function intersect(u,v){
 for(let i=0;i<shape.length;i++){let [a,b,c,d,r]=shape[i];if(segment(u,v,a,b,c,d).d<=r)return {zone:zones[i],u,v,confidence:1}}
}
function bodyHit(l,x,y){
 const ok=(...ids)=>ids.every(i=>l[i]?.v>=.62),d=(a,b)=>Math.hypot(l[a].x-l[b].x,l[a].y-l[b].y)
 if(!ok(11,12))return
 let w=d(11,12);if(w<15)return
 const hit=(i,u,v,ids)=>({zone:zones[i],u,v,confidence:Math.min(...ids.map(j=>l[j].v))})
 if(ok(7,8,0)){
 let cx=(l[7].x+l[8].x)/2,cy=(l[7].y+l[8].y)/2,r=clamp(d(7,8)*.62,w*.16,w*.30)
 if(Math.hypot(x-cx,y-cy)<r)return hit(0,50+15*(x-cx)/r,19+15*(y-cy)/r,[0,7,8])
 }
 if(ok(23,24)){
 let [a,b,c,e]=[12,11,24,23].map(i=>l[i])
 let u=.5,v=.5
 for(let i=0;i<6;i++){
 let dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,fx=e.x-c.x-dx,fy=e.y-c.y-dy
 let X=x-a.x-dx*u-ex*v-fx*u*v,Y=y-a.y-dy*u-ey*v-fy*u*v,A=dx+fx*v,B=ex+fx*u,C=dy+fy*v,F=ey+fy*u,det=A*F-B*C
 if(Math.abs(det)<2)return
 u+=(X*F-Y*B)/det;v+=(A*Y-C*X)/det
 }
 if(u>=0&&u<=1&&v>=0&&v<=1)return hit(v<.53?1:2,30+40*u,41+67*v,[11,12,23,24])
 }
 for(let [i,ids] of [[3,[12,14,16]],[4,[11,13,15]],[5,[24,26,28]],[6,[23,25,27]]]){
 for(let k=0;k<2;k++){
 const j=ids[k],z=ids[k+1];if(!ok(j,z))continue
 let s=segment(x,y,l[j].x,l[j].y,l[z].x,l[z].y)
 if(s.d<w*(i<5?.13:.18)){let [a,b,c,d]=shape[i],u=(k+s.u)/2;return hit(i,a+(c-a)*u,b+(d-b)*u,[j,z])}
 }}
}
