const developerBuild = true; // Only enable in the private developer edition.
const K={
 p22:{cal:'.22 LR',body:12,head:30,delay:110,rel:1.2,snd:'m9',rate:1.32,vol:.6,brass:1,type:'Pistols'},
 p380:{cal:'.380 ACP',body:15,head:37,delay:135,rel:1.12,snd:'m9',rate:1.16,vol:.8,brass:1,type:'Pistols'},
 p9:{cal:'9mm',body:20,head:50,delay:160,rel:1,snd:'m9',rate:1,brass:1,type:'Pistols'},
 p918:{cal:'9×18mm',body:18,head:45,delay:150,rel:1.02,snd:'m9',rate:1.06,brass:1,type:'Pistols'},
 p357s:{cal:'.357 SIG',body:23,head:56,delay:165,rel:.98,snd:'m9',rate:.94,brass:1,type:'Pistols'},
 p40:{cal:'.40 S&W',body:24,head:58,delay:175,rel:.97,snd:'m9',rate:.9,brass:1,type:'Pistols'},
 p45:{cal:'.45 ACP',body:27,head:64,delay:190,rel:.95,snd:'m9',rate:.8,lp:4200,brass:1,type:'Pistols'},
 p10:{cal:'10mm Auto',body:29,head:68,delay:205,rel:.93,snd:'r686',rate:1.08,brass:1,type:'Pistols'},
 p57:{cal:'5.7×28mm',body:17,head:46,delay:120,rel:1.05,snd:'m9',rate:1.2,brass:1,type:'Pistols'},
 p762:{cal:'7.62×25mm',body:22,head:54,delay:160,rel:.95,snd:'m9',rate:1.08,brass:1,type:'Pistols'},
 mp:{cal:'9mm',body:14,head:36,delay:70,rel:1,snd:'m9',rate:1.05,vol:.85,brass:1,auto:1,type:'Machine pistols'},
 r38:{cal:'.38 Special',body:26,head:62,delay:260,rel:.9,snd:'r686',rate:1.12,brass:0,type:'Revolvers'},
 r357:{cal:'.357 Magnum',body:34,head:80,delay:300,rel:.85,snd:'r686',rate:1,brass:0,type:'Revolvers'},
 r45c:{cal:'.45 Colt',body:36,head:84,delay:330,rel:.8,snd:'m29',rate:1.08,brass:0,type:'Revolvers'},
 r44:{cal:'.44 Magnum',body:40,head:95,delay:340,rel:.82,snd:'m29',rate:1,brass:0,type:'Revolvers'},
 hc:{cal:'.454 Casull',body:48,head:105,delay:420,rel:.78,snd:'rifle2',rate:1,brass:0,kick:2,type:'Hand cannons'},
 hc500:{cal:'.500 S&W',body:55,head:115,delay:480,rel:.75,snd:'deagle',rate:.88,brass:0,kick:2.4,type:'Hand cannons'},
 hc50:{cal:'.50 AE',body:45,head:100,delay:380,rel:.8,snd:'deagle',rate:1,brass:1,type:'Hand cannons'},
 bp:{cal:'Black powder',body:42,head:100,delay:900,rel:.6,snd:'deagle',rate:.78,lp:1600,brass:0,kick:1.8,type:'Classics'},
 fun:{cal:'',body:5,head:12,delay:150,rel:1.1,snd:'capgun',rate:1,brass:0,fun:1,type:'Fun'}
};
// [id, name, class, magazine, unlock level, overrides]. Numbers 1–8 match the first photo set.
const RAW=[
 ['m9','Beretta M9','p9',15,1],
 ['water','Water Pistol','fun',30,1,{cal:'Tap water',body:5,head:12,delay:100,rel:1.25,snd:'water',flash:'none'}],
 ['glock','Glock 17','p9',17,2,{body:18,head:45,delay:130,rel:1.1,rate:1.13}],
 ['capgun','Cap Gun','fun',12,3,{cal:'Paper caps',body:10,head:25,delay:170,rel:1.15,snd:'capgun'}],
 ['r686','S&W Model 686','r357',6,5],
 ['raygun','Ray Gun','fun',20,8,{cal:'Plasma cell',body:16,head:40,delay:120,rel:1,snd:'raygun',flash:'plasma'}],
 ['m29','S&W Model 29','r44',6,12,{kick:1.6}],
 ['deagle','Desert Eagle','hc50',7,18,{kick:2}],
];
const HAS_PHOTO=new Set(['m9','water','glock','capgun','r686','raygun','m29','deagle']);
const ALL_GUNS=RAW.map(([id,name,k,mag,l,o={}],i)=>{
 const g={...K[k],id,name,mag,cls:k,no:i+1,lvl:l>18?Math.round(18+(l-18)*.6):l,...o};
 if(i>=8&&!o.delay){const t=(i*37)%9-4;g.delay=Math.max(50,g.delay+t*4);g.rate=+(g.rate*(1+t*.012)).toFixed(3);g.body+=t%3}
 g.style=k==='fun'?'fun':k==='bp'?'flint':k==='mp'?'mp':/^r|^hc$|^hc500$/.test(k)?'rev':'pistol';
 return g});
const GUNS=ALL_GUNS.filter(g=>HAS_PHOTO.has(g.id)); // only the 8 with photos for now
const TYPES=['Pistols','Revolvers','Hand cannons','Machine pistols','Classics','Fun'].filter(t=>GUNS.some(g=>g.type===t));
// Guns still waiting for a photo get a drawn stand-in in the same dark style.
const need=L=>Math.round(150*L**1.35);
function levelOf(xp){let L=1;while(xp>=need(L)){xp-=need(L);L++}return{L,into:xp,next:need(L)}}
const TITLES=['Recruit','Private','Corporal','Sergeant','Marksman','Sharpshooter','Gunslinger','Deadeye','Legend'];
const title=L=>TITLES[Math.min(TITLES.length-1,Math.floor((L-1)/3))];
const RANKS=[[0,'Unranked'],[250,'Bronze'],[800,'Silver'],[1800,'Gold'],[3600,'Platinum'],[7000,'Diamond']];
function rank(x){let i=0;while(i+1<RANKS.length&&x>=RANKS[i+1][0])i++;const lo=RANKS[i][0],hi=RANKS[i+1]?.[0];return{name:RANKS[i][1],pct:hi?(x-lo)/(hi-lo):1,next:RANKS[i+1]?.[1]}}

const KEY='reddot.v1';
const fresh=()=>({xp:0,equip:'m9',st:{matches:0,wins:0,losses:0,kills:0,deaths:0,shots:0,hits:0,heads:0,reloads:0,dealt:0,taken:0,time:0,best:0,streak:0},gun:{},hist:[]});
let D;
try{D=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
if(!D)D=fresh();
function save(){try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}window.claude?.hot?.snapshot(()=>({D}))}
// newer saves get the new fields without touching anything already saved
D.st.duels??=0;D.st.duelWins??=0;D.st.medals??=0;D.rec??={};D.medals??={};D.finish??={};D.name??='';D.streakDays??=0;
save();

const day=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
// Mastery finishes: earned at each mastery rank, shown on the 3D gun in your hands.
const FIN=[['Standard',0],['Silver',800],['Gold',1800],['Platinum',3600],['Diamond',7000]];
// Each challenge: text, goals by tier, and how one match adds to it (sum) or sets it (max).
const POOL=[
 {id:'hits',t:n=>`Land ${n} hits`,n:[25,40,60],v:x=>x.hits},
 {id:'heads',t:n=>`Land ${n} headshots`,n:[4,8,12],v:x=>x.heads},
 {id:'wins',t:n=>`Win ${n} match${n>1?'es':''}`,n:[1,2,3],v:x=>x.win},
 {id:'rev',t:n=>`Land ${n} hits with a revolver`,n:[10,20],v:x=>x.type==='Revolvers'?x.hits:0,lvl:5},
 {id:'fun',t:n=>`Land ${n} hits with a fun gun`,n:[10,20],v:x=>x.fun?x.hits:0},
 {id:'noreload',t:()=>'Win a match without reloading',n:[1],v:x=>x.win&&!x.reloads?1:0},
 {id:'acc',t:n=>`Finish a match with ${n}%+ accuracy`,n:[50,60,70],v:(x,n)=>x.shots>=8&&x.acc>=n?1:0,bool:1},
 {id:'streak',t:n=>`Land ${n} hits in a row`,n:[5,8,12],v:x=>x.bestStreak,max:1},
 {id:'medals',t:n=>`Earn ${n} medals`,n:[3,5,8],v:x=>x.medals},
 {id:'shots',t:n=>`Fire ${n} rounds`,n:[60,100,150],v:x=>x.shots},
 {id:'flaw',t:()=>'Win a match without getting hit',n:[1],v:x=>x.win&&!x.taken?1:0},
 {id:'quick',t:n=>`Win a match in under ${n} seconds`,n:[90,60],v:(x,n)=>x.win&&x.dur<n?1:0,bool:1}
];
function ensureDaily(){
 const td=day();if(D.daily&&D.daily.day===td)return D.daily;
 let seed=[...td].reduce((a,c)=>a*31+c.charCodeAt(0),7)>>>0;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const L=levelOf(D.xp).L,pool=POOL.filter(c=>developerBuild||!c.lvl||L>=c.lvl),list=[];
 while(list.length<3){const c=pool[Math.floor(rnd()*pool.length)];if(list.some(x=>x.id===c.id))continue;const ti=Math.floor(rnd()*c.n.length);list.push({id:c.id,n:c.n[ti],xp:c.n.length===1?250:[150,250,400][ti]??250,p:0,done:0})}
 D.daily={day:td,list};save();return D.daily}
const goal=(c,d)=>c.bool||c.n.length===1?1:d.n;
function applyDaily(x,xpl){
 const dl=ensureDaily();
 for(const d of dl.list){if(d.done)continue;const c=POOL.find(p=>p.id===d.id),v=c.v(x,d.n);d.p=c.max?Math.max(d.p,v):d.p+v;if(d.p>=goal(c,d)){d.done=1;xpl.push(['Daily: '+c.t(d.n),d.xp])}}}
const xpTo=L=>{let t=0;for(let i=1;i<L;i++)t+=need(i);return t};

const G=id=>GUNS.find(g=>g.id===id)||GUNS[0];
