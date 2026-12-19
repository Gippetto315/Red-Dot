let currentReport;
function finishRound(){
 if(!game)return
 stopViewmodel();cancelAnimationFrame(drawId)
 const {s,id,me:p}=game,win=s.winner===id,draw=s.winner===-1,g=G(p.gun),td=day(),dur=Math.max(0,Math.round((s.end-s.start)/1000)),acc=p.shots?Math.round(100*p.hits/p.shots):0
 const medals=[win&&!p.taken?'Flawless':'',win&&!p.reloads?'One Mag':'',p.shots>=5&&p.shots===p.hits?'Perfect Aim':'',p.best>=5?'On Fire':'',s.events.some(e=>e.by===id&&e.to!==id&&!e.hp&&e.zone==='Area')?'Kaboom':''].filter(Boolean)
 const rewards=[['Round',win?(room?400:250):40],['Hits',p.hits*10+p.heads*15],['Medals',medals.length*50],['Accuracy',acc>=50?acc:0]]
 if(win&&D.fw!==td){D.fw=td;rewards.push(['First win',rewards.reduce((a,b)=>a+b[1],0)])}
 if(D.sd!==td){D.streakDays=D.sd===day(-1)?D.streakDays+1:1;D.sd=td}
 applyDaily({...p,win:+win,acc,dur,type:g.type,fun:g.fun,bestStreak:p.best,medals:medals.length},rewards)
 const xp=rewards.reduce((a,b)=>a+b[1],0)
 D.xp+=xp;let st=D.st
 for(let k of ['kills','hits','shots','heads','taken','dealt','reloads'])st[k]+=p[k]
 st.matches++;st.wins+=+win;st.losses+=+(!win&&!draw);st.deaths+=+(p.hp===0);st.streak=win?st.streak+1:0;st.best=Math.max(st.streak,st.best);st.time+=dur;st.nades=(st.nades||0)+p.thrown
 if(room){st.duels++;st.duelWins+=+win}
 for(let n of medals){D.medals[n]=(D.medals[n]||0)+1;st.medals++}
 const m=D.gun[g.id]??={xp:0,shots:0,hits:0,heads:0,kills:0,matches:0}
 m.xp+=xp;m.matches++;for(let k of ['kills','shots','hits','heads'])m[k]+=p[k]
 currentReport={t:Date.now(),gun:g.id,win:+win,draw,shots:p.shots,hits:p.hits,heads:p.heads,xp,dealt:p.dealt,taken:p.taken,dur,reloads:p.reloads,medals,rewards,id,s}
 D.hist.unshift(currentReport);D.hist=D.hist.slice(0,3000);for(let r of D.hist.slice(40))delete r.s
 save();game=null;arena.hidden=true;$('app').hidden=false;stopCamera();closeSheet()
 if(room){let r=room;room=null;clearInterval(r.ping);setTimeout(()=>r.peer.destroy(),2400)}
 page=2;head();report(0)
}
function career(){
 const st=D.st,{L,into,next}=levelOf(D.xp),n=!developerBuild&&GUNS.find(g=>g.lvl>L)
 main.innerHTML=`<div class="stack"><div class="line"><h2 class="heading">Career</h2><span class="tag acid">${D.xp.toLocaleString()} XP</span></div>
 <div class="panel stack"><div class="line"><h2>Lv ${L} · ${title(L)}</h2><small>${into} / ${next} XP</small></div>${bar(into/next)}${n?`<p>Next unlock · ${n.name} in ${xpTo(n.lvl)-D.xp} XP</p>`:'All weapons unlocked'}</div>
 ${tiles([['Played',st.matches],['Won',st.wins],['Accuracy',pct(st.hits,st.shots)],['Hits',st.hits],['Elims',st.kills],['Best streak',st.best]])}
 <div class="two"><div class="stack"><h2>Daily challenges</h2>${ensureDaily().list.map(d=>{let c=POOL.find(x=>x.id===d.id);return `<div class="panel"><div class="line"><p>${c.t(d.n)}</p><strong class="acid">${d.done?'Done':'+'+d.xp}</strong></div>${bar(d.p/goal(c,d))}</div>`}).join('')}
 <h2>Medals</h2>${Object.entries(D.medals).map(([n,v])=>`<div class="line panel">${I('cup')} ${esc(n)} <b>×${v}</b></div>`).join('')||'<p>Win without reloading to earn One Mag.</p>'}</div>
 <div class="stack"><h2>Weapon mastery</h2>${GUNS.map(g=>{let m=D.gun[g.id]||{},r=rank(m.xp||0);return row(g.name,r.name+' · '+(m.hits||0)+' hits · '+pct(m.hits,m.shots)+' accuracy'+bar(r.pct),`focusGun=G('${g.id}');go(0);inspectGun()`)}).join('')}</div></div></div>`
}
const modeTitle=r=>({solo:'Solo',arena:'Arena',camera:'Camera'}[r.s?.mode]||'Match')
const outcome=r=>r.draw?'Draw':r.win?'Victory':'Defeat'
function sampleMatch(){
 const players=[{name:'You',id:0,gun:'m9',hp:65,taken:35,kills:1},{name:'Rook',id:1,gun:'glock',hp:0,taken:100,kills:0}]
 const events=[
 [0,1,2.18,'Right arm',20,73,9,91],[1,0,3.23,'Left leg',69,162,11,89],
 [0,1,4.06,'Chest',43,58,20,71],[0,1,5.91,'Abdomen',55,91,17,54],
 [1,0,6.3,'Area',0,0,24,65],[0,1,8.45,'Left leg',66,143,12,42],
 [0,1,9.28,'Head',54,17,42,0]
 ].map(([by,to,t,zone,u,v,loss,hp],j)=>({by,to,t:t*1000,zone,u,v,loss,hp,id:j+1,range:1.44}))
 return {id:0,gun:'m9',hits:5,shots:8,heads:1,dealt:100,taken:35,reloads:0,win:1,dur:9,s:{mode:'camera',players,events,start:0,winner:0}}
}
function openMap(index=-1){
 page=2;head();report(index)
}
function mapLink(){
 const index=D.hist.findIndex(r=>r.s?.events?.length)
 const r=index<0?null:D.hist[index]
 return `<button class="mapLink" onclick="openMap(${index})"><span class="scanIcon">${I('aim',25)}</span><span><b>Hit map</b><small>${r?'Last recorded hits · '+r.s.events.length+' impacts':'Sample match · See where shots landed'}</small></span><span class="mapAction">${r?'Review':'Preview'} ${I('right',16)}</span></button>`
}
function historyPage(){
 main.innerHTML=`<div class="stack"><div class="line"><h2 class="heading">Matches</h2><button class="filter" onclick="openMap()">Sample hit map</button></div>${D.hist.map((r,i)=>row(outcome(r)+' · '+G(r.gun).name,modeTitle(r)+' · '+new Date(r.t).toLocaleString()+' · '+(r.s?'Hit map':'Summary'),'report('+i+')')).join('')||row('No matches yet','Create or join a room to play.','playMenu()','play')}</div>`
}
function figure(log,pick){
 const paths=[
 'M37 11Q38 4 50 4T63 11L64 22 57 32 43 32 36 22Z',
 'M41 33H59L61 37 76 42 72 69 62 76H38L28 69 24 42 39 37Z',
 'M29 71L39 78H61L71 71 73 106 54 115H46L27 106Z',
 'M23 41Q14 43 14 56L11 76 4 101 5 118 14 119 19 103 26 80 27 70Z',
 'M77 41Q86 43 86 56L89 76 96 101 95 118 86 119 81 103 74 80 73 70Z',
 'M27 108L49 117 44 153 42 164 36 195 39 207H15L23 194 22 165 24 150Z',
 'M73 108L51 117 56 153 58 164 64 195 61 207H85L77 194 78 165 76 150Z'
 ]
 return `<svg class="figure" viewBox="-7 -5 114 222" role="img" aria-label="Front view of direct hits">
 ${paths.map((d,j)=>`<path d="${d}" fill="${pick?.zone===zones[j]?'#73862f':log.some(e=>e.zone===zones[j])?'#704539':'#293640'}" stroke="#92a3ae" stroke-width=".65"/>`).join('')}
 <path fill="none" stroke="#cedbe3" stroke-width=".8" opacity=".42" d="M37 16H63L60 21H40Z M31 49L48 53V69L31 64 M69 49L52 53V69L69 64 M34 85H66M34 94H66M31 102H69M13 76L25 80M87 76L75 80M24 152L43 155M76 152L57 155M24 165L41 168M76 165L59 168"/>
 ${log.filter(e=>e.zone!=='Area').sort((a,b)=>+(a===pick)-+(b===pick)).map(e=>`<g transform="translate(${e.u} ${e.v})">${e===pick?'<circle r="9" fill="none" stroke="#defb43"/><path d="M0-13V-6M0 6V13M-13 0H-6M6 0H13" stroke="#defb43"/>':''}<circle r="4" fill="${e===pick?'#defb43':'#ff8054'}" stroke="#101417"/></g>`).join('')}</svg>`
}
function report(i,who,selected,keep=false){
 const demo=i===-1,r=demo?sampleMatch():D.hist[i],s=r.s,top=scrollY
 const playerScroll=main.querySelector('.players')?.scrollLeft||0
 const oldLog=main.querySelector('.log')?.scrollTop||0
 let html=''
 if(s){
 const players=s.players
 who??=[...s.events].reverse().find(e=>!e.hp)?.to??s.events.at(-1)?.to??0
 const p=players[who],log=s.events.filter(e=>e.to===who)
 const pick=log.find(e=>e.id===selected)||log.at(-1),idx=log.indexOf(pick)
 const target=e=>`report(${i},${who},${e.id},true)`
 const counts=[...zones,'Area'].map(z=>[z,log.filter(e=>e.zone===z)]).filter(([,hits])=>hits.length)
 const name=e=>e.zone==='Area'?'Frag':e.zone
 html=`<section class="analysis"><div class="line"><h2 class="heading">Hit map</h2><small>${s.mode==='camera'?'Estimated positions':'Arena positions'}</small></div>
 <div class="players" aria-label="Player struck">${players.map(q=>`<button aria-pressed="${q.id===who}" onclick="report(${i},${q.id},undefined,true)">${esc(q.name)}${q.id===r.id&&q.name!=='You'?' (you)':''}<small>${q.left?'Left':q.hp+' HP'}</small></button>`).join('')}</div>
 <div class="reviewGrid"><div><div class="scanner"><div class="scanBody">${figure(log,pick)}<small>FRONT VIEW</small></div><div class="scanData">
 <div class="mono">${log.length} impacts · −${p.taken} HP</div>
 ${counts.map(([z,hits])=>`<button class="zoneRow" aria-pressed="${pick?.zone===z}" onclick="${target(hits.at(-1))}"><span>${name(hits[0])}</span><b>×${hits.length}</b></button>`).join('')||'<p>No hits on this player.</p>'}
 </div></div>
 ${pick?`<div class="hitStep"><button aria-label="Previous impact" ${idx?'onclick="'+target(log[idx-1])+'"':'disabled'}>${I('left')}</button><div aria-live="polite"><small>IMPACT ${idx+1} / ${log.length} · ${((pick.t-s.start)/1000).toFixed(2)}s</small><h3>${name(pick)} <span class="acid">−${pick.loss} HP</span></h3><small>${esc(players[pick.by].name)} · ${pick.zone==='Area'?pick.range+' m from blast':G(players[pick.by].gun).name}</small></div><button aria-label="Next impact" ${idx<log.length-1?'onclick="'+target(log[idx+1])+'"':'disabled'}>${I('right')}</button></div>`:''}
 </div><div class="stack">${pick&&zones.includes(pick.zone)?`<button class="action wide" onclick="impactLab(${zones.indexOf(pick.zone)})">${I('play',16)} 3D demo · ${pick.zone}</button>`:''}<h3>Impact timeline</h3><div class="log">${log.slice().reverse().map(e=>`<button class="row ${pick===e?'on':''}" onclick="${target(e)}"><div>${((e.t-s.start)/1000).toFixed(2)}s · ${name(e)}<small>${esc(players[e.by].name)} · ${e.hp?e.hp+' HP left':'Eliminated'}</small></div><strong>−${e.loss} HP</strong></button>`).join('')||'<p>No impacts recorded.</p>'}</div><small>Left and right refer to the player struck. Dots show direct hits. Frag damage is measured from the blast. HP represents game damage only.</small></div></div></section>`
 }
 main.innerHTML=`<div class="stack results"><div class="line"><button class="filter" onclick="go(2)">${I('left')} Matches</button><button class="action primary" onclick="playMenu()">${demo?'Play':'Play again'}</button></div>
 <div class="resultBanner"><div><div class="tag acid">${demo?'Sample match':modeTitle(r)} · ${r.dur}s</div><h1>${outcome(r)}</h1><p>${s&&s.winner>=0?'Winner · '+esc(s.players[s.winner].name):G(r.gun).name}${demo?' · Preview only':' · +'+r.xp+' XP'}</p></div>${photo(G(r.gun))}</div>
 ${html||'<p>Summary only. Hit maps are kept for the latest 40 rounds.</p>'}
 <h2 class="heading">Your stats <span>${G(r.gun).name}</span></h2>
 ${tiles([['Hits',r.hits+'/'+r.shots],['Accuracy',pct(r.hits,r.shots)],['Headshots',r.heads],['Dealt',r.dealt],['Taken',r.taken],['Reloads',r.reloads]])}
 ${r.rewards?`<div class="panel stack"><h3>XP earned</h3>${r.rewards.filter(x=>x[1]).map(([k,v])=>`<div class="line">${esc(k)}<span class="acid">+${v}</span></div>`).join('')}${r.medals.map(n=>`<span>${I('cup')} ${n}</span>`).join('')}</div>`:''}</div>`
 const strip=main.querySelector('.players')
 if(strip)strip.scrollLeft=keep?playerScroll:Math.max(0,(strip.querySelector('[aria-pressed=true]')?.offsetLeft||0)-strip.offsetLeft-40)
 const list=main.querySelector('.log')
 if(keep&&list&&selected!=null)list.scrollTop=oldLog
 scrollTo(0,keep?top:0)
}

function showEntry(){
 if(window.location?.hash==='#impact-lab'){go(0);impactLab()}
 else if(window.location?.hash==='#hit-map')openMap()
 else go(0)
}
window.addEventListener('hashchange',showEntry)
showEntry()

async function impactLab(initial=1){
 modal('Impact lab',`<div id="lab">
 <div class="labScene"><canvas aria-label="Interactive 3D training dummy"></canvas>
 <output>Loading 3D view…</output><small>DRAG TO ROTATE</small></div>
 <div class="line"><button class="playback action primary">Pause</button><input type="range" min="0" max="1000" value="0" aria-label="Replay time"></div>
 <label>Training dummy region<select>${zones.map((z,i)=>`<option value="${i}">${z}</option>`).join('')}</select></label>
 <p>Tap the dummy to replay a hit. This animation shows a fictional game impact at the center of the selected region. It cannot predict an injury.</p></div>`)
 const host=$('lab')
 try {
   const lab=await import('./lab.js')
   if(host.isConnected && sheet.open)lab.mount(host,zones,initial)
 } catch {
   if(host.isConnected)host.innerHTML='<p>3D graphics unavailable. Enable WebGL or try Safari.</p>'
 }
}
