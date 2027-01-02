// src/side.js
(function(){
'use strict';
// gold, silver, bronze: measured bot laps x 1.1, 1.35, 1.75 (node test/side.js time)
const PAR={side_race_meter:[145,175,225],side_race_shaved:[165,205,265],side_race_whistle:[200,245,320],side_race_sunday:[135,165,210],side_race_exposition:[165,205,265],side_race_crescent:[245,300,390]};
const G=window.G,W=G.W,T=W.T,S=G.S,P=G.player,U=G.util,UI=G.UI,R=G.R,H=THREE;
const OR='rgba(255,140,40,1)',VI='rgba(176,120,255,1)';
const unlock={four_notes:1,last_shift:1,good_boy:1,payable_cash:2,fog:2,cold_feet:3,dent:3,lucky_find:3,wet_paint:5,second_dent:5,story:6,february:7,one_round:7,room_tone:7,live_cargo:8,freezer:8,noise:9,missing_boat:10,ransom:12,long_way:12,two_cars:10,everybody_down:11,four_ten:13};
const dist=(a,b=P)=>Math.hypot(a.x-b.x,a.y-b.y);
const loc=a=>typeof a==='string'?W.LOC[a]:a;
const road=a=>({x:loc(a).cx,y:loc(a).cy});
const pay=[0,.35,.65,1],med=['','BRONZE','SILVER','GOLD'];
let data,scene,offers=[],inst=[],enc=null,all=[],used=[],paths=new Map();
const FIRST_ENCOUNTER=45, ENCOUNTER_MIN=75, ENCOUNTER_MAX=150, ENCOUNTER_LIFE=90;
let refresh=0,clock=FIRST_ENCOUNTER,blocked=true,asking=false,icing=null,sessionFlags;
const locks=new Set(),proto=H.Scene.prototype,add=proto.add;
proto.add=function(){
 if(!scene&&this.fog){scene=this;proto.add=add}
 return add.apply(this,arguments);
};

const midxCache={};
function midx(id){
 if(!(id in midxCache))midxCache[id]=(G.MISSIONS||[]).findIndex(d=>d.id===id);
 return midxCache[id];
}
function ended(){return S.mi>=(G.MISSIONS||[]).length;}
function fairClosed(){return midx('m7')>=0&&S.mi>=midx('m7')+1&&!ended();} // the Fair stops hosting the family once "Ti-Boy" (id m7) is completed, until the epilogue brings them back as a flashback encounter
function flags(){
 const f=S.flags||(S.flags={});
 let v=f.side;
 if(!v||typeof v!=='object'||Array.isArray(v))v=f.side={};
 for(let k of ['jobs','inst','enc']){
 if(!Array.isArray(v[k]))v[k]=[];
 }
 if(!v.races||typeof v.races!=='object'||Array.isArray(v.races))v.races={};
 // Best lap times were set on a map of scale v.mapK (1 = the old 32-unit tile); restate them for this map.
 const mapK=T/32,was=Number.isFinite(v.mapK)&&v.mapK>0?v.mapK:1;
 if(was!==mapK){
 for(let k in v.races){let r=v.races[k];if(r&&Number.isFinite(r.t))r.t=r.t*mapK/was;}
 v.mapK=mapK;
 }
 return v;
}
function best(id){
 let r=flags().races[id];
 return r&&[1,2,3].includes(r.m)&&Number.isFinite(r.t)&&r.t>0?r:{m:0,t:0};
}
function busy(){
 return !!(G.M.cur||G.M.retry||G.M.fareMarkers||G.downing||P.dead);
}
function point(i){
 return {x:(i%W.MW+.5)*T,y:(Math.floor(i/W.MW)+.5)*T};
}
function neighbors(i){
 let w=W.MW,a=[];
 if(i%w)a.push(i-1);
 if(i%w<w-1)a.push(i+1);
 if(i>=w)a.push(i-w);
 if(i<w*(W.MH-1))a.push(i+w);
 return a;
}
function snap(a){
 let p=road(a),x=Math.floor(p.x/T),y=Math.floor(p.y/T);
 if(W.isRoad(x,y))return y*W.MW+x;
 let b=-1,d=Infinity;
 for(let i=0;i<W.MW*W.MH;i++){
 if(!W.isRoad(i%W.MW,Math.floor(i/W.MW)))continue;
 let n=dist(point(i),p);
 if(n<d){d=n;b=i}
 }
 return b;
}
function route(a,b){
 let u=road(a),v=road(b),k=[u.x,u.y,v.x,v.y].join(',');
 if(paths.has(k))return paths.get(k);
 let s=snap(a),e=snap(b),q=[s],z=new Int32Array(W.MW*W.MH).fill(-2),p=[];
 if(s>=0&&e>=0){
 z[s]=-1;
 for(let h=0;h<q.length&&z[e]===-2;h++){
 let i=q[h];
 for(let j of neighbors(i)){
 if(z[j]!==-2||!W.isRoad(j%W.MW,Math.floor(j/W.MW)))continue;
 z[j]=i;q.push(j);
 }
 }
 if(z[e]!==-2){
 for(let i=e;i>=0;i=z[i])p.push(point(i));
 p.reverse();
 }
 }
 let out={p,n:p.length?(p.length-1)*T:dist(u,v)};
 paths.set(k,out);
 paths.set([v.x,v.y,u.x,u.y].join(','),{p:p.slice().reverse(),n:out.n});
 return out;
}
const roadPath=(a,b)=>route(a,b).p;
const roadLen=(a,b)=>route(a,b).n;

function spot(id,dx=0,dy=0){
 let a=loc(id),goal={x:a.x+dx*T/32,y:a.y+dy*T/32};
 let s=Math.floor(a.y/T)*W.MW+Math.floor(a.x/T);
 let q=[[s,0]],seen=new Set([s]),c=[],any=[];
 let good=['WALK','PLAZA','WHARF','SAND','GRASS','DIRT','LOT','LEVEE'].map(k=>W.TT[k]);
 for(let h=0;h<q.length;h++){
 let [i,n]=q[h],x=i%W.MW,y=Math.floor(i/W.MW),p=point(i);
 if(!W.solidAt(x,y)&&good.includes(W.tileAt(x,y))){
 any.push(p);
 if(used.every(b=>dist(p,b)>=72*T/32))c.push(p);
 }
 if(n>=9)continue;
 for(let j of neighbors(i)){
 let x=j%W.MW,y=Math.floor(j/W.MW);
 if(seen.has(j)||W.solidAt(x,y))continue;
 seen.add(j);q.push([j,n+1]);
 }
 }
 // Prefer a spot clear of other used spots; if none exists nearby (crowded world state),
 // fall back to any walkable tile in range rather than failing the spot out entirely.
 let pick=c.length?c:any;
 pick.sort((a,b)=>dist(a,goal)-dist(b,goal));
 if(!pick.length){
 console.warn('No reachable side spot at '+id+'; using anchor point.');
 used.push(goal);return goal;
 }
 used.push(pick[0]);return pick[0];
}
function init(){
 data=window.GPTSIDE=window.GPTSIDE_MAKE(G,W,function(){
 return {t:'say',L:[].slice.call(arguments)};
 },roadLen);
 used=G.MISSIONS.map(d=>loc(d.start)).filter(Boolean);
 for(let k of ['pawn1','pawn2','home','ferryE','ferryW','ferryJackson','ferryGretna'])used.push(loc(k));
 for(let k of ['paint1','paint2','paint3'])used.push(road(k));
 data.jobs.forEach(d=>{
 d.side='job';d.need=unlock[d.id.slice(5)];
 d.steps.forEach(s=>{
 if(s.t==='choice')s.opts=s.opts.map(([k,label])=>({k,label}));
 });
 });
 data.races.forEach((d,i)=>{
 d.side='race';d.need=[1,2,4,6,8,10][i];
 if(PAR[d.id])[d.gold,d.silver,d.bronze]=PAR[d.id].map(v=>Math.round(v*T/32));
 });
 all=data.jobs.concat(data.races);
 all.forEach(d=>Object.assign(d,spot(d.start)));
 inst=data.collectibles.items.map((d,i)=>({...d,...spot(d.at,d.dx,d.dy),i}));
 let old=G.onPlayerCrash;
 G.onPlayerCrash=function(other,impact){
 let m=G.M.cur,s=step(m);
 if(s&&s.bumps&&impact>90&&m.st){
 let a=m.st;
 if(a.lastBump==null||a.t-a.lastBump>=1){
 a.lastBump=a.t;a.hits=(a.hits||0)+1;
 if(a.hits>s.bumps)m.cakeFail=true;
 }
 }
 if(old)return old.apply(this,arguments);
 };
}
function step(m){
 if(!m)return null;
 if(typeof m.step==='object')return m.step;
 return (m.def&&m.def.steps)?m.def.steps[m.step]:null;
}
// A new game replaces S.flags even when the page is not reloaded.
// Do not carry timers, declined rings or a prior pedestrian across games.
function ensureSession(){
 if(!data)init();
 if(sessionFlags===S.flags)return;
 sessionFlags=S.flags;
 remove(false);
 clock=FIRST_ENCOUNTER; refresh=0; blocked=true; asking=false;
 offers=[]; locks.clear(); instruments.hinted=false;
}

// The menu and the world use this same pass. Only the menu needs explanations.
function boucherieClosed(){return midx('m14')>=0&&S.mi>=midx('m14')+1&&!ended()}
function updateOffers(status){
 const f=flags(), next=G.MISSIONS[S.mi]?.start, story=loc(next);
 const venue=new Map(), jobs=[];
 const closed=boucherieClosed();
 function skip(d,reason,prior){
 if(status)status.set(d.id,{reason,prior});
 return false;
 }
 function eligible(d){
 if(S.mi<d.need)return skip(d,'locked');
 if(d.giver==='BOUCH'&&closed)return skip(d,'epilogue');
 if(d.id==='side_good_boy'&&G.gumbo?.st==='follow')return skip(d,'gumbo');
 // The generated J is offset from the door. Test actual ring clearance
 // so a shared address (particularly the station in 1993) cannot hide it.
 if(d.side==='job'?story&&dist(d,story)<80:d.start===next)return skip(d,'story');
 return true;
 }
 for(const d of data.jobs){
 if(f.jobs.includes(d.id)){skip(d,'done');continue}
 if(!eligible(d))continue;
 if(venue.has(d.start)){skip(d,'venue',venue.get(d.start));continue}
 venue.set(d.start,d); jobs.push(d);
 }
 // Preserve the shipped race policy: all medal replays plus two new courses.
 const eligibleRaces=data.races.filter(eligible);
 const playedRaces=eligibleRaces.filter(d=>best(d.id).m>=1);
 const unplayed=eligibleRaces.filter(d=>best(d.id).m<1);
 offers=jobs.concat(playedRaces,unplayed.slice(0,2));
 if(status){
 for(const d of unplayed.slice(2))skip(d,'raceQueue');
 for(const d of offers){
 const near=dist(d)<60&&(blocked||locks.has(d));
 status.set(d.id,{reason:busy()?'busy':near?'reenter':'available'});
 }
 const active=G.M.cur?.def;
 if(active?.side)status.set(active.id,{reason:'active'});
 }
}
function start(d){
 if(!d||busy())return;
 if(P.car){G.enterExit();if(P.car)return}
 remove(false);
 blocked=true;offers=[];refresh=0;
 G.debug.startMission(d.side==='race'?raceDef(d):d);
}
function prompt(d){
 let race=d.side==='race',b=best(d.id);
 let text=d.blurb+'\n'+(race?
 `Gold ${d.gold}s   Silver ${d.silver}s   Bronze ${d.bronze}s\nBest: ${b.m?med[b.m]+' '+b.t.toFixed(2)+'s':'—'}   Purse $${d.reward}`:
 `${(G.CAST[d.giver]||{name:d.giver}).name}  •  ${d.rewardLabel || '$'+d.reward}`);
 locks.add(d);asking=true;
 UI.choice(d.title,text,[{k:'yes',label:race?'Race':'Take the job'},{k:'no',label:'Not now'}],k=>{
 asking=false;UI.resume();
 if(k==='yes')start(d);
 });
}

function rvPlace(k){
 return ['','1st','2nd','3rd','4th'][k];
}

function rvRoad(x,y){
 return W.isRoad(Math.floor(x/T),Math.floor(y/T));
}

function rvClear(x,y,fx,fy,s){
 if(!rvRoad(x,y))return false;
 for(let i=-1;i<=1;i+=2){
  for(let j=-1;j<=1;j+=2){
   const l=i*s.L*.5,w=j*s.Wd*.5;
   if(W.solidPx(x+fx*l-fy*w,y+fy*l+fx*w))return false;
  }
 }
 return true;
}

// Build the grid from the opening road, independent of the kerb spawn.
function rvSlot(p,j,end,c,s,k,fx,fy){
 const a=p[j],row=1.4*s.L;
 const start=Math.max(0,(c.x-a.x)*fx+(c.y-a.y)*fy)+1.2*s.L;

 for(let n=k===2?0:1;n<6;n++){
  const h=start+n*row;
  if(a.s+h>p[end].s)break;

  const cx=a.x+fx*h,cy=a.y+fy*h;
  const side=rvRoad(cx-fy*T,cy+fx*T)?1:-1;
  const twin=rvRoad(cx-fy*T*side,cy+fx*T*side);

  // Opposite edges of adjacent lanes give 50px separation.
  const off=k===1?side*(twin?T+9:9):-side*9;
  const x=cx-fy*off,y=cy+fx*off;

  if(!rvClear(x,y,fx,fy,s))continue;

  let ok=true;

  for(const v of G.vehicles){
   if(!v)continue;
   const dx=x-v.x,dy=y-v.y;

   if(v.mission||v===P.car||v.type==='streetcar'||v===c){
    if(dx*dx+dy*dy<1600||
     (Math.abs(dx*fx+dy*fy)<s.L&&
      Math.abs(dy*fx-dx*fy)<s.Wd)){
     ok=false;
     break;
    }
   }
  }

  if(!ok)continue;

  // Clear ambient vehicles only after accepting the slot.
  for(let z=G.vehicles.length-1;z>=0;z--){
   const v=G.vehicles[z];

   if(v&&!v.mission&&v!==c&&v!==P.car&&
    v.type!=='streetcar'&&
    (x-v.x)**2+(y-v.y)**2<4900){
    G.vehicles.splice(z,1);
   }
  }

  let i=j;
  while(i<end&&p[i+1].s<=a.s+h)i++;

  return {x,y,off,i,s:a.s+h};
 }

 return null;
}

// Measure bends on the softened centreline.
// Alternating tile staircases become approximately straight diagonals.
function rvLimits(p){
 const last=p.length-1;

 for(let i=0;i<=last;i++){
  const a=p[i-1]||p[i],b=p[i],c=p[i+1]||b;

  b.mx=i&&i<last?(a.x+2*b.x+c.x)*.25:b.x;
  b.my=i&&i<last?(a.y+2*b.y+c.y)*.25:b.y;
  b.turn=0;
 }

 for(let i=1;i<last;i++){
  const a=p[i-1],b=p[i],c=p[i+1];
  const x=b.mx-a.mx,y=b.my-a.my;
  const u=c.mx-b.mx,v=c.my-b.my;

  b.turn=Math.atan2(Math.abs(x*v-y*u),x*u+y*v);

  if(a.x===c.x&&a.y===c.y)b.turn=Math.PI;
 }

 // Lift five tiles before the apex.
 // A sharp bend gives 153, 121, 105, 105, 105, 105.
 for(let i=last;i>=0;i--){
  let limit=Infinity;

  for(let n=0;n<=5&&i+n<=last;n++){
   const t=p[i+n].turn;
   if(t<=.3)continue;

   const apex=t>.6?105:150;
   const approach=n===5?48:n===4?16:0;

   limit=Math.min(limit,apex+approach);
  }

  p[i].limit=limit;
 }
}

// Estimate the straight speed required to meet the target time.
// Store an expected arrival time at every original road point.
function rvPlan(p,seconds,skill,cap){
 const L=p[p.length-1].s;
 let lo=1,hi=Math.min(cap,1.22*L/seconds);

 for(let n=0;n<11;n++){
  const mid=(lo+hi)*.5;
  let t=0;

  for(let i=0;i<p.length-1;i++){
   const ds=p[i+1].s-p[i].s;
   t+=ds/Math.min(mid,p[i].limit*skill);
  }

  if(t>seconds)lo=mid;
  else hi=mid;
 }

 const cruise=hi;
 const eta=new Float32Array(p.length);
 let elapsed=0;

 for(let i=0;i<p.length-1;i++){
  const ds=p[i+1].s-p[i].s;

  elapsed+=ds/Math.min(cruise,p[i].limit*skill);
  eta[i+1]=elapsed;
 }

 // Keep the expected finish time exact even on corner-heavy routes.
 const scale=seconds/elapsed;

 for(let i=1;i<eta.length;i++)eta[i]*=scale;

 return {cruise,eta};
}

// Append a short drive beyond the timing line.
// Prefer continuing straight, with a gradual move toward the kerb.
function rvExit(pts,s,k){
 const f=pts[pts.length-1],prev=pts[pts.length-2];
 const a=Math.atan2(f.y-prev.y,f.x-prev.x);
 const count=Math.ceil((4.6-k)*s.L/T);

 let best=[],score=0;

 for(const turn of [0,Math.PI/2,-Math.PI/2]){
  const fx=Math.cos(a+turn),fy=Math.sin(a+turn);
  const line=[];

  for(let n=1;n<=count;n++){
   const x=f.x+fx*n*T,y=f.y+fy*n*T;
   let off=Math.min(10,n*4);

   if(!rvClear(x-fy*off,y+fx*off,fx,fy,s))off=0;
   if(!rvClear(x-fy*off,y+fx*off,fx,fy,s))break;

   line.push({x:x-fy*off,y:y+fx*off});
  }

  const value=line.length+(turn===0&&line.length?2:0);

  if(value>score){
   best=line;
   score=value;
  }

  if(!turn&&line.length===count)break;
 }

 for(const q of best)pts.push(q);
}

function rvBuild(m,d,c){
 const p=[],gate=[];
 let from=d.start,L=0;

 for(const to of d.route){
  const leg=roadPath(from,to);

  if(!Array.isArray(leg)||!leg.length)return null;

  for(const a of leg){
   if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.y)){
    return null;
   }

   if(p.length){
    const ds=dist(a,p[p.length-1]);

    if(!ds)continue;
    if(ds>1.5*T)return null;

    L+=ds;
   }

   p.push({x:a.x,y:a.y,s:L});
  }

  gate.push(p.length-1);
  from=to;
 }

 if(p.length<5||L<5*T)return null;

 const spec=G.SPEC[d.car],last=p.length-1;
 const r={
  p,gate,L,i:0,s:0,bots:[],
  go:false,pos:0,toast:0,gap:Infinity,gapAt:0
 };

 rvLimits(p);

 // Skip short access jogs before the opening straight.
 let j=0,end=0;

 for(let i=0;i<last&&i<=6;){
  let e=i+1;
  const dx=p[e].x-p[i].x,dy=p[e].y-p[i].y;

  while(e<last&&
   p[e+1].x-p[e].x===dx&&
   p[e+1].y-p[e].y===dy)e++;

  if(e-i>end-j){
   j=i;
   end=e;
  }

  if(p[end].s-p[j].s>=2.6*spec.L)break;

  i=e;
 }

 const a=Math.atan2(
  p[j+1].y-p[j].y,
  p[j+1].x-p[j].x
 );

 const fx=Math.cos(a),fy=Math.sin(a);

 // Preserve the exact player spawn coordinates.
 c.a=m.hold.a=a;

 // Calibrated against the measured reference-bot laps.
 const ratio=({
  taxi:.875,
  compact:.886,
  pickup:.897,
  caddy:.867,
  pony:.928,
  gt:.885
 })[d.car]||.885;

 const times=[
  d.gold*ratio,
  d.gold,
  (d.gold+d.silver)*.5
 ];

 const colors=['#d83e36','#28b9bd','#e6bc45'];
 const cap=Math.min(245,spec.max*.98);

 for(let k=0;k<3;k++){
  const slot=rvSlot(p,j,end,c,spec,k,fx,fy);

  if(!slot)continue;

  const {x,y,off,i,s}=slot;
  const skill=1-.07*k;
  const lane=[2,-3,5][k];
  const pts=[];
  const merge=Math.min(p[end].s,s+10*T);

  for(let z=0;z<=last;z++){
   const b=p[z],u=p[z-1]||b,w=p[z+1]||b;

   // Give the front pair room to separate before merging.
   const mix=z>=j?U.clamp((merge-b.s)/(5*T),0,1):0;
   const dx=w.x-u.x,dy=w.y-u.y;

   const h=z&&z<last?
    (lane+(off-lane)*mix)/(Math.hypot(dx,dy)||1):0;

   pts.push({
    x:b.mx-dy*h,
    y:b.my+dx*h
   });
  }

  rvExit(pts,spec,k);

  const seconds=times[k]*U.rand(.993,1.007);
  const {cruise,eta}=rvPlan(p,seconds,skill,cap);

  const name='rival'+(k+1);
  const ri=Math.min(last,i+1);

  const route={
   pts,
   speed:Math.min(cruise,p[i].limit*skill),
   near:39
  };

  const v=G.makeVehicle(d.car,x,y,a,{
   mission:true,
   name,
   ai:'route',
   route,
   color:colors[k]
  });

  m.v[name]=v;
  v.tag='RIVAL';
  v.driver=false;
  v.vx=v.vy=0;
  v.ri=ri;

  r.bots.push({
   v,x,y,a,ri,i,s,
   skill,cap,cruise,eta,
   delay:0,mark:s,since:0,
   hp:v.hp,maxHp:spec.hp,
   hits:[],loss:0,exposed:false,
   done:false,out:false,parked:false,
   blip:{x,y,col:colors[k],lab:'',near:true,shape:'sm'}
  });
 }

 return r.bots.length?r:null;
}

function rvActive(b){
 if(b.out||b.done)return false;

 const v=b.v;

 if(!v||v.dead||!G.vehicles.includes(v)||P.car===v){
  b.out=true;
  return false;
 }

 return true;
}

// Forward-only projection, bounded by the next checkpoint or AI waypoint.
function rvProject(p,q,v,end){
 if(q.i>=end)return dist(v,p[q.i])**2;

 let best=Infinity,s=q.s;
 const last=Math.min(end,q.i+6);

 for(let i=q.i;i<last;i++){
  const a=p[i],b=p[i+1],ds=b.s-a.s;
  const dx=(b.x-a.x)/ds,dy=(b.y-a.y)/ds;
  const x=v.x-a.x,y=v.y-a.y;

  const h=U.clamp(
   x*dx+y*dy,
   Math.max(0,q.s-a.s),
   ds
  );

  const e=(x-dx*h)**2+(y-dy*h)**2;

  if(e<best){
   best=e;
   s=a.s+h;
  }
 }

 if(best>96*96)return best;

 q.s=Math.max(q.s,s);

 while(q.i<end&&p[q.i+1].s<=q.s)q.i++;

 return best;
}

// Track actual damage received over a rolling one-second window.
// A large burst permanently removes that rival's damage protection.
function rvHealth(b,t){
 const v=b.v;
 const max=v.spec?v.spec.hp:b.maxHp;
 const h=b.hits;

 if(b.exposed||v.hp<=0||!max)return;

 while(h.length&&h[0]<t-1){
  b.loss-=h[1];
  h.splice(0,2);
 }

 const loss=b.hp-v.hp;

 if(loss>0){
  h.push(t,loss);
  b.loss+=loss;
 }

 if(b.loss>.4*max){
  b.exposed=true;
  return;
 }

 v.hp=Math.max(v.hp,.6*max);
 b.hp=v.hp;
}

// Finished rivals remain mission route vehicles for automatic cleanup.
function rvRoll(b,t){
 const v=b.v;

 if(b.parked||!v||v.dead||v===P.car||
  !G.vehicles.includes(v))return;

 const pts=v.route.pts;

 if(v.ri>=pts.length||
  dist(v,pts[pts.length-1])<17||
  t-b.cross>5){
  v.driver=false;
  v.vx=v.vy=0;
  b.parked=true;
 }else{
  v.route.speed=62;
  v.route.near=17;
 }
}

function rvTick(r,c,inside,cp,t,finish){
 const p=r.p,last=p.length-1;

 // Checkpoint teleports remain authoritative.
 if(cp&&r.i<r.gate[cp-1]){
  r.i=r.gate[cp-1];
  r.s=p[r.i].s;
 }
 if(inside&&!finish)rvProject(p,r,c,r.gate[cp]);

 let pos=1,gap=Infinity;
 for(const b of r.bots){
  if(!b.done){
   if(!rvActive(b))continue;
   const v=b.v;
   if(!r.go)v.driver=true;
   rvHealth(b,t);
   rvProject(p,b,v,Math.min(last,v.ri+1));

   // The original final waypoint remains the timing line.
   if(v.ri>last||
    (v.ri===last&&dist(v,p[last])<v.route.near)){
    b.done=true;
    b.s=r.L;
    b.cross=t;
    v.ri=Math.max(v.ri,last+1);
   }
  }

  if(b.done||(!finish&&b.s>r.s)){
   pos++;
   gap=Math.min(gap,b.s-r.s);
  }
  if(b.done){
   rvRoll(b,t);
   continue;
  }

  const v=b.v;
  const i=Math.min(b.i,last-1);
  const a=p[i],w=p[i+1];
  const h=(b.s-a.s)/(w.s-a.s);

  // Expected time at this exact point, including corner allowances.
  const due=b.eta[i]+h*(b.eta[i+1]-b.eta[i]);

  if(b.s-b.mark>=40){
   b.mark=b.s;
   b.since=t;
  }

  // Preserve the original five-second off-screen recovery.
  if(t-b.since>=5&&!G.onScreen(v.x,v.y,80)){
   v.x=a.x+h*(w.x-a.x);
   v.y=a.y+h*(w.y-a.y);
   v.a=Math.atan2(w.y-a.y,w.x-a.x);
   v.vx=v.vy=0;
   v.rev=v.stuckT=0;
   v.routeDone=false;
   v.ri=i+1;
   b.mark=b.s;
   b.since=t;
   b.delay=Math.max(b.delay,t-due+1);
   b.section=null;
  }

  // Original calibrated speed controller.
  const late=t-b.delay-due;
  const target=b.cruise*U.clamp(
   1+.052*late,
   .66,
   1.15
  );

  const gapRatio=U.clamp((r.s-b.s)/600,-1,1);
  const rubber=1+gapRatio*(gapRatio>0?.12:.08);

  v.route.speed=Math.min(
   b.cap,
   p[b.i].limit*b.skill,
   target*rubber
  );

  b.blip.x=v.x;
  b.blip.y=v.y;
  G.M.stepBlips.push(b.blip);
 }

 // Apply passing, defence and lift-off after every car has its
 // current progress and calibrated speed.
 rvTraffic(r,c,inside,t,finish);

 if(!finish&&r.pos&&t-r.toast>=6&&
  (pos===1)!==(r.pos===1)){
  G.toast(
   pos===1?'You took the lead!':'You lost the lead.',
   1.5
  );
  r.toast=t;
 }

 if(gap<=250&&r.gap>250)r.gapAt=t;
 r.gap=gap;
 r.go=true;
 r.pos=pos;
 return pos;
}

function rvMark(id){
 const a=road(id),b=point(snap(id));
 return dist(a,b)<=24?a:b;
}

function rvSweep(m){
 const a=m.hold;
 const fx=Math.cos(a.a),fy=Math.sin(a.a);
 let rear=0,front=0,left=0,right=0;

 // Include the player's original spawn and every grid slot.
 if(m.rv)for(const b of m.rv.bots){
  const x=b.x-a.x,y=b.y-a.y;
  const s=x*fx+y*fy,l=y*fx-x*fy;
  rear=Math.min(rear,s);
  front=Math.max(front,s);
  left=Math.min(left,l);
  right=Math.max(right,l);
 }

 const mid=(left+right)*.5;
 for(let i=G.peds.length-1;i>=0;i--){
  const p=G.peds[i];
  if(!p||p.kind!=='civ'||p.mission||p.busk||
   p.pet||p.inCar||p.st==='dead')continue;
  const x=p.x-a.x,y=p.y-a.y;
  const s=x*fx+y*fy;
  if(s>=rear-40&&s<=front+10*T&&
   Math.abs(y*fx-x*fy-mid)<=44){
   G.peds.splice(i,1);
  }
 }
}

function rvRoom(r,b,i,fx,fy,off){
 const p=r.p,s=r.spec,half=s.Wd*.5;

 // Check the original and proposed lines over the next five tiles.
 // Include tyre tracks, centre and body corners.
 for(let j=i;j<=i+5;j++){
  const q=b.v.route.pts[j];
  if(!q||!p[j]||p[j].s>=p[i].end-3*T)break;
  for(let k=0;k<2;k++){
   const d=k?off:0;
   const x=q.x-fy*d,y=q.y+fx*d;
   if(!rvClear(x,y,fx,fy,s)||
    W.solidPx(x,y)||
    !rvRoad(x-fy*half,y+fx*half)||
    !rvRoad(x+fy*half,y-fx*half)){
    return false;
   }
  }
 }
 return true;
}

function rvDuel(r,b,c,defender,dt,t){
 const v=b.v,pts=v.route.pts,p=r.p;
 const i=Math.min(b.i,p.length-2);
 const a=p[i],w=p[i+1];
 const L=r.spec.L,width=r.spec.Wd+3;

 // rvTick has just written the calibrated speed for this frame.
 // Preserve it separately from any traffic-induced reduction.
 const want=v.route.speed;

 const edits=b.edits;
 while(edits.length){
  const old=edits.pop();
  pts[edits.pop()]=old;
 }

 const remain=a.end-b.s-3*T;
 const straight=b.s>=b.mergeEnd&&
  b.s-a.begin>3*T&&remain>0;

 const fx=straight?
  (w.x-a.x)/(w.s-a.s):Math.cos(v.a);
 const fy=straight?
  (w.y-a.y)/(w.s-a.s):Math.sin(v.a);

 const speed=Math.max(0,v.vx*fx+v.vy*fy);
 const base=(pts[i].y-v.y)*fx-(pts[i].x-v.x)*fy;

 let lead=null,gap=Infinity,pace=0,side=0;

 for(const u of r.fieldCars){
  if(u===v||u.dead)continue;
  const x=u.x-v.x,y=u.y-v.y;
  const h=x*fx+y*fy,l=y*fx-x*fy;

  if(h<=0||h>=gap||h>230||Math.abs(l)>=width)continue;

  // On bends, only consider close cars travelling substantially
  // in our direction. Ignore cars already turning away.
  if(!straight&&h>=.5*L&&
   (h>L+12||Math.cos(u.a-v.a)<.65))continue;

  lead=u;
  gap=h;
  side=l;
  pace=Math.max(0,u.vx*fx+u.vy*fy);
 }

 const jam=!!lead&&r.slowSince.has(lead)&&
  t-r.slowSince.get(lead)>=1.5;

 function open(off,reach,ignore){
  const dest=base+off;
  const lo=Math.min(0,dest)-width;
  const hi=Math.max(0,dest)+width;

  for(const u of G.vehicles){
   if(!u||u===v||u===ignore)continue;
   const x=u.x-v.x,y=u.y-v.y;
   const h=x*fx+y*fy;
   if(h< -L-18||h>reach)continue;
   const l=y*fx-x*fy;

   // A queue can extend behind us or beyond the car we are
   // passing without occupying the proposed passing lane.
   const clear=ignore===lead&&
    (h<=-L||h>=gap+L*.8)&&
    Math.abs(l-dest)>=width;

   if(!clear&&l>lo&&l<hi)return false;

   // Respect another rival's planned lateral movement.
   for(const other of r.bots){
    if(other.v!==u||!other.aim)continue;
    const n=l+other.aim-other.shift;
    if(Math.max(n,l)>lo&&Math.min(n,l)<hi)return false;
   }
  }
  return rvRoom(r,b,i,fx,fy,off);
 }

 if(!straight||a.begin!==b.section){
  b.section=a.begin;
  b.pass=null;
  b.block=0;
  b.shift=b.aim=0;
 }

 if(b.pass){
  const u=b.pass;
  const h=(u.x-v.x)*fx+(u.y-v.y)*fy;

  // A completed pass requires our rear to clear the other car.
  const clear=!u.dead&&h< -L-16;
  if(clear)r.stats.passDone++;

  if(clear||u.dead||h>230||remain<145||
   (t-b.started>4&&h>L+12&&speed<=pace+3&&
    lead===u&&!jam)||
   !rvRoom(r,b,i,fx,fy,b.aim)){
   b.pass=null;
   b.retry=t+1;
  }
 }

 if(b.block){
  const x=c.x-v.x,y=c.y-v.y;
  const back=-x*fx-y*fy;
  const gain=Math.max(0,c.vx*fx+c.vy*fy-speed);

  if(b!==defender||
   back<L+14+.3*gain||
   back>126||
   remain<110||
   (y*fx-x*fy-base)*b.block<=0||
   (lead&&gap<105)||
   !open(b.block+Math.sign(b.block)*(width-2),95,c)){
   b.block=0;
  }
 }

 if(!b.pass&&!b.block)b.aim=0;

 if(straight&&!b.aim&&Math.abs(b.shift)<1&&
  t>=b.retry&&Math.abs(base)<9){

  // Use desired speed even when a previous lift has equalised
  // the two cars' actual speeds. A persistent obstruction also
  // qualifies from a shorter distance.
  if(lead&&gap<190&&
   (jam||gap>=.5*L)&&
   (jam||want-pace>9)&&
   remain>(jam?205:310)){

   const sign=side>base?-1:1;

   for(let k=0;k<2&&!b.pass;k++){
    const dir=k?-sign:sign;
    const need=Math.max(28,width+dir*(side-base));

    for(let n=Math.max(T,Math.ceil(need));
     n>=need&&n<=T+3;n--){
     const off=dir*n;
     if(!open(off,gap+L,lead))continue;

     b.started=t;
     b.pass=lead;
     b.aim=off;
     r.stats.pass++;
     break;
    }
   }

   if(!b.pass)b.retry=t+.18;

  }else if(b===defender&&b.used!==a.begin&&
   remain>190&&gap>125){

   const x=c.x-v.x,y=c.y-v.y;
   const back=-x*fx-y*fy;
   const l=y*fx-x*fy-base;
   const sign=Math.sign(l);
   const gain=Math.max(0,c.vx*fx+c.vy*fy-speed);

   if(back>L+20+.45*gain&&back<=120&&
    Math.abs(l)>8&&Math.abs(l)<50){
    b.retry=t+.15;

    for(let n=Math.min(11,Math.floor(Math.abs(l)));n>=5;n--){
     const off=sign*n;

     if(!open(off+sign*(width-2),95,c)||
      !rvRoom(r,b,i,fx,fy,off))continue;

     b.used=a.begin;
     b.aim=b.block=off;
     r.stats.block++;
     break;
    }
   }
  }
 }

 // Avoid merging onto an alongside car.
 if(straight&&!b.aim&&Math.abs(b.shift)>1&&remain>125){
  for(const u of r.fieldCars){
   if(u===v||u.dead)continue;
   const x=u.x-v.x,y=u.y-v.y;
   const l=y*fx-x*fy;

   if(Math.abs(x*fx+y*fy)<L+10&&
    Math.abs(l-base)<width&&
    Math.abs(l-base)<Math.abs(l)&&
    rvRoom(r,b,i,fx,fy,b.shift)){
    b.aim=b.shift;
    break;
   }
  }
 }

 const step=dt*(b.block?21:b.aim?56:45);
 b.shift+=U.clamp(b.aim-b.shift,-step,step);

 if(straight&&b.shift){
  for(let j=Math.max(i,v.ri);j<=i+5&&j<p.length-1;j++){
   const d=a.end-3*T-p[j].s;
   if(d<=0)break;

   const off=b.shift*Math.min(1,d/100);
   const q=pts[j];
   const x=q.x-fy*off,y=q.y+fx*off;

   if(!rvClear(x,y,fx,fy,r.spec)||W.solidPx(x,y))break;

   edits.push(j,q);
   pts[j]={x,y};
  }
 }

 // Preserve some throttle authority in a queue.
 // Only deep overlap permits a target below the 45% floor.
 // After 1.5 seconds of obstruction, release the lift entirely.
 const closing=Math.max(0,speed-pace);
 if(lead&&!jam&&gap<L+7+closing*.85+speed*.065){
  const floor=gap<.5*L?
   10:
   Math.max(10,.45*Math.min(b.cap,a.limit*b.skill));

  v.route.speed=Math.min(want,Math.max(floor,pace));
 }

 const lifting=v.route.speed<want;
 if(lifting&&!b.lifting)r.stats.lift++;
 b.lifting=lifting;
}

function rvTraffic(r,c,inside,t,finish){
 const p=r.p;

 if(!r.fieldCars){
  r.stats={pass:0,passDone:0,block:0,lift:0,bump:0};
  r.slowSince=new Map();

  let begin=-Infinity,end=r.L;
  for(let i=0;i<p.length;i++){
   if(p[i].turn>.3)begin=p[i].s;
   p[i].begin=begin;
  }
  for(let i=p.length-1;i>=0;i--){
   if(p[i].turn>.3)end=p[i].s;
   p[i].end=end;
  }

  r.fieldCars=[];
  for(const b of r.bots){
   b.mergeEnd=p[b.ri-1].s+11*T;
   b.edits=[];
   b.retry=b.shift=b.aim=0;
  }
 }

 const dt=U.clamp(t-(r.duelTime||0),0,.08);
 r.duelTime=t;
 r.fieldCars.length=0;
 r.fieldCars.push(c);

 let defender=null;
 for(const b of r.bots){
  if(b.done||b.out)continue;
  r.fieldCars.push(b.v);

  if(inside&&!finish&&b.s>r.s&&
   (!defender||b.s<defender.s)){
   defender=b;
  }

  // Count separate contact episodes, not individual frames.
  const touch=inside&&rvContact(b.v,c,r.spec);
  if(touch&&!b.touch)r.stats.bump++;
  b.touch=touch;
 }

 // Measure standstill/reverse using each car's own heading.
 // A moving car rounding a corner is not a stopped obstacle.
 for(const u of r.fieldCars){
  const f=u.vx*Math.cos(u.a)+u.vy*Math.sin(u.a);
  const slow=u.rev>0||f< -3||u.vx*u.vx+u.vy*u.vy<64;

  if(!slow){
   r.slowSince.delete(u);
  }else if(!r.slowSince.has(u)){
   r.slowSince.set(u,t);
  }
 }

 for(const b of r.bots){
  if(!b.done&&!b.out)rvDuel(r,b,c,defender,dt,t);
 }
}

function rvContact(v,c,s){
 // Separating-axis test for two oriented car bodies.
 // Allow 4 px of separation to catch collision-resolution frames.
 const x=c.x-v.x,y=c.y-v.y;
 if(Math.abs(x)>s.L+s.Wd+4||
  Math.abs(y)>s.L+s.Wd+4)return false;

 const ax=Math.cos(v.a),ay=Math.sin(v.a);
 const bx=Math.cos(c.a),by=Math.sin(c.a);
 const dot=Math.abs(ax*bx+ay*by);
 const cross=Math.abs(ax*by-ay*bx);

 const l=.5*(s.L*(1+dot)+s.Wd*cross)+4;
 const w=.5*(s.Wd*(1+dot)+s.L*cross)+4;

 return Math.abs(x*ax+y*ay)<=l&&
  Math.abs(y*ax-x*ay)<=w&&
  Math.abs(x*bx+y*by)<=l&&
  Math.abs(y*bx-x*by)<=w;
}

function raceDef(d){
 const car=m=>m.v.racer;
 const target=m=>P.car===car(m)&&d.route.length?
  m.raceMarks[m.cp||0]:car(m);

 const def={...d,steps:[
 {t:'do',f(m,A){
  m.cp=0;
  m.raceMarks=d.route.map(rvMark);
  def.lap=0;
  def.place=0;
  S.noFerry=true;
  S.noHeat=true;
  A.V('racer',d.car,d.start+'@',{tag:'YOUR RIDE'});
  const c=car(m);
  m.hold={x:c.x,y:c.y,a:c.a};
  m.rv=rvBuild(m,d,c);
  if(m.rv)m.rv.spec=G.SPEC[d.car];
  rvSweep(m);
  def.field=m.rv?m.rv.bots.length+1:1;
 }},
 {t:'enter',v:'racer',txt:'Get in your race car.'},
 {t:'wait',s:3,txt:'Get ready!',f(m){
  const c=car(m);
  Object.assign(c,m.hold);
  c.vx=c.vy=0;
  if(m.rv){
   for(const b of m.rv.bots){
    if(!rvActive(b))continue;
    const v=b.v;
    v.driver=false;
    v.x=b.x;
    v.y=b.y;
    v.a=b.a;
    v.ri=b.ri;
    v.vx=v.vy=0;
   }
  }
  rvSweep(m);
  R.timer=Math.max(0,3-m.st.t);
  R.objective='START IN '+Math.ceil(R.timer);
 }},
 {t:'until',at:target,keep:['racer'],txt:'Follow the checkpoints.',f(m){
  const t=m.st.t,c=car(m),n=d.route.length;
  if(!n){
   G.debug.fail('No checkpoints.');
   return false;
  }
  if(t>d.bronze){
   G.debug.fail('Out of time.');
   return false;
  }

  const a=P.car===c;
  if(a&&dist(c,target(m))<=92){
   U.sfx('select');
   m.cp++;
  }

  const mk=G.M.stepMarkers,bl=G.M.stepBlips;
  mk.length=bl.length=0;
  const finish=m.cp===n;
  const pos=m.rv?rvTick(m.rv,c,a,m.cp,t,finish):0;

  if(finish){
   def.lap=t;
   def.place=pos;
   return true;
  }

  const i=m.cp,p=target(m);
  const name=i===n-1?'FINISH':'CHECKPOINT '+(i+1);
  const rank=t<=d.gold?3:t<=d.silver?2:1;
  R.timer=[0,d.bronze,d.silver,d.gold][rank]-t;
  R.target=p;

  const r=m.rv;
  const field=r?r.bots.length+1:1;
  const close=a&&r&&r.gap<=250&&(t-r.gapAt)%4<2.6;
  const label=close&&i!==n-1?'CP '+(i+1):name;
  const tail=close?
   '-'+U.clamp(
    r.gap/Math.max(25,Math.hypot(c.vx,c.vy)),
    .1,
    9.9
   ).toFixed(1)+'s':
   med[rank]+' PACE';

  R.objective=(pos?rvPlace(pos)+'/'+field+'  •  ':'')+
   (a?label+'/'+n:'GET BACK IN CAR')+
   '  •  '+tail;

  mk.push({
   x:p.x,y:p.y,r:60,col:OR,
   label:a?name:'YOUR RIDE'
  });
  bl.push({
   x:p.x,y:p.y,col:'#ff8c28',lab:'R',near:true
  });

  if(i+1<n)bl.push({
   ...m.raceMarks[i+1],
   col:'#ffba70',lab:'R',near:true,shape:'sm'
  });
  return false;
 }}
 ]};
 return def;
}

function pass(d){
 let f=flags(),cash=0,title='JOB COMPLETE',sub=d.title;

 if(d.side==='job'){
  if(!f.jobs.includes(d.id)){
   f.jobs.push(d.id);
   cash=d.payout ? d.payout() : d.reward;
  }
 }else{
  let t=d.lap,b=best(d.id);
  let m=t<=d.gold?3:t<=d.silver?2:1;

  cash=Math.max(0,
   Math.round(d.reward*pay[m])-Math.round(d.reward*pay[b.m])
  );

  f.races[d.id]={
   m:Math.max(m,b.m),
   t:b.t?Math.min(t,b.t):t
  };

  title=med[m]+(
   d.place?'  •  '+rvPlace(d.place).toUpperCase()+' OF '+d.field:''
  );

  sub=d.title+'  •  '+t.toFixed(2)+'s';
 }

 if(cash)G.giveMoney(cash);

 UI.banner(title,sub+(cash?'  +$'+cash:''),false,3500);
 U.sting('unlock');
 G.save();
 blocked=true;
 refresh=0;
 stats();
}
function failText(r){
 if(G.M.cur?.def.id!=='side_dent')return r;
 if(r==='The van went up in flames, cakes and all.')return 'That was supposed to be a dent, Dalton.';
 if(r==='The van got away.')return 'Dizzy lost his demonstration car.';
 return r;
}

function model(name){
  const g = new H.Group(), pi = Math.PI, half = pi / 2;
  const gold = 0xe0a83a, cream = 0xf3e6c4, white = 0xfff9ea;
  const ink = 0x182133, iron = 0x455363, tin = 0xb4c8ce;
  const red = 0xba382e, wood = 0x884529, teal = 0x238882;
  const crust = 0xd88b42, olive = 0x71812f, plum = 0x704592;

  // Keep the local display tilt when the caller spins the pickup about Y.
  g.rotation.order = 'YXZ';

  function part(geo,c,x=0,y=0,z=0,a=0){
    const m = new H.Mesh(
      geo,
      new H.MeshLambertMaterial({color:c,flatShading:true})
    );
    m.position.set(x,y,z);
    m.rotation.z = a;
    g.add(m);
    return m;
  }

  function box(w,h,d,c,x=0,y=0,z=0,a=0){
    return part(new H.BoxGeometry(w,h,d),c,x,y,z,a);
  }

  function tube(t,b,h,c,x=0,y=0,z=0,a=0,n=10){
    return part(new H.CylinderGeometry(t,b,h,n),c,x,y,z,a);
  }

  function oval(w,h,d,c,x=0,y=0,z=0,a=0){
    const m = part(new H.SphereGeometry(1,10,6),c,x,y,z,a);
    m.scale.set(w,h,d);
    return m;
  }

  function ring(r,w,c,x=0,y=0,z=0,arc=2*pi){
    return part(new H.TorusGeometry(r,w,5,16,arc),c,x,y,z,0);
  }

  if(/parasol/i.test(name)){
    // 01. Red second-line parasol, cream fringe, hooked handle.
    tube(.5,10,5.5,red,0,4);
    tube(10,10.5,1.8,cream,0,.5);
    tube(.55,.55,16,gold,0,0);
    ring(1.7,.65,wood,-1.7,-8,0,pi).rotation.z = pi;
    oval(1,1.3,1,gold,0,7.3);
    g.rotation.z = -.35;

  }else if(/king cake/i.test(name)){
    // 02. Iced king cake with three curved sugar bands.
    tube(4.9,4.9,16,crust,0,-1,0,-half).scale.x = .83;
    tube(5,5,16.2,white,0,0,0,-half).scale.x = .75;
    for(const [x,c] of [[-5.2,plum],[0,0x388450],[5.2,gold]]){
      const sugar = new H.CylinderGeometry(
        5.14,5.14,5,6,1,true,-2.75,2.36
      );
      part(sugar,c,x,0,0,-half).scale.x = .75;
    }
    g.rotation.z = .24;

  }else if(/trombone case/i.test(name)){
    // 03. Worn leather case with a wider bell end and brass fittings.
    box(22,6,6,0x54302a,0,-1);
    box(7,8,8,wood,7.5,0);
    box(1.3,6.4,6.4,gold,-8,-1);
    box(1.3,8.4,8.4,gold,8,0);
    ring(2.4,.65,ink,-1.7,2,0,pi).scale.x = 1.35;
    g.rotation.z = .27;

  }else if(/straight razor/i.test(name)){
    // 04. Open barber's razor with a bone-colored handle.
    oval(9,1.9,1.3,cream,0,-5);
    box(14,3.8,1,tin,-.9,1.3,0,.73);
    box(14,.65,1.2,iron,-2,2.55,0,.73);
    box(5,1.6,1,iron,-7.5,-4.65,0,.73);
    tube(.85,.85,3,gold,-7,-4.4).rotation.x = half;
    g.rotation.x = -.5;

  }else if(/ice tongs/i.test(name)){
    // 05. Block ice with crossed steel tongs.
    box(13,9,10,0x93d5e5,0,-4);
    for(const s of [-1,1]){
      box(1.15,14.3,1.15,iron,1.3*s,2.7,.62*s,.7*s);
    }
    tube(1.25,1.25,2.8,tin,0,4).rotation.x = half;
    tube(1.3,1.3,8,red,0,8,0,half);

  }else if(/longshoreman/i.test(name)){
    // 06. Wooden T-grip and forged dock hook.
    tube(1.7,1.7,11,wood,-3.5,7,0,half);
    tube(1.4,1.4,2.5,gold,-3.5,5.5);
    tube(1,1,10,iron,-3.5,0);
    ring(4,1,iron,.5,-5,0,pi).rotation.z = pi;
    tube(.08,1,4,tin,4,-3,0,.27);
    g.rotation.x = -.42;
    g.rotation.z = -.3;

  }else if(/bean pot/i.test(name)){
    // 07. Blue enamel stockpot with a mismatched lid.
    tube(7.4,6.3,9,0x275586,0,-1);
    tube(7.8,7.8,1,cream,0,3.5);
    tube(3,7.8,2,teal,0,5);
    oval(2,1.4,2,ink,0,6.5);
    for(const s of [-1,1]){
      ring(2,.65,ink,s*8,2).rotation.x = half;
    }

  }else if(/po-boy/i.test(name)){
    // 08. French bread, roast beef, lettuce and wax paper.
    oval(11,2,3.5,crust,0,-2.4);
    oval(10.7,1.8,4,0x6a321f,0,-.55);
    oval(10.3,.8,4.4,olive,0,.55);
    oval(11,2.3,3.8,0xe8ad58,0,2.3);
    box(9.2,9.4,8.8,white,-7,0,0,-.08);
    g.rotation.z = .35;

  }else if(/eight ball/i.test(name)){
    // 09. Pool ball with a geometry-built numeral.
    oval(7.6,7.6,7.6,ink);
    tube(4,4,1.35,white,0,0,6.95).rotation.x = half;
    ring(1.12,.45,ink,0,1.15,7.72);
    ring(1.38,.47,ink,0,-1.25,7.72);
    g.rotation.x = -.65;

  }else if(/gallery rail/i.test(name)){
    // 10. Two Carnival throws caught on an iron gallery rail.
    box(21,1.6,1.8,iron,0,5);
    for(const s of [-1,1]){
      box(1.4,13,1.4,iron,s*8,-1);
    }
    const strand = ring(4,.6,teal,-3,0,1);
    const loop = ring(3.3,.65,plum,3,1,1);
    strand.scale.y = 1.6;
    loop.scale.y = 1.55;
    strand.rotation.x = loop.rotation.x = -.42;
    tube(2.25,2.25,.65,gold,-3,-7.3,4.35).rotation.x = 1.15;

  }else if(/gloves/i.test(name)){
    // 11. A pair of old red boxing gloves.
    for(const s of [-1,1]){
      oval(4.5,5.8,4,red,s*4.65,2,0,s*.2);
      oval(2,3,2.3,0x902524,s*2.3,.3,2.8,s*.52);
      tube(3.65,3.35,4.4,cream,s*5.9,-4.6,0,s*.2);
    }

  }else if(/washboard/i.test(name)){
    // 12. Hardwood frame with a corrugated tin insert.
    const sheet = new H.BoxGeometry(11,12,.65,1,12,1);
    part(sheet,tin,0,-1);

    // Fold alternating rows of the same mesh into tin ribs.
    const p = sheet.attributes.position;
    for(let i=0;i<p.count;i++){
      p.setZ(i,p.getZ(i)+((p.getY(i)&1) ? .55 : -.55));
    }
    sheet.computeVertexNormals();

    for(const s of [-1,1]){
      box(1.7,20,2,wood,s*6,0);
    }
    box(11,4,2,crust,0,7);
    box(11,1.7,2,wood,0,-7.7);
    g.rotation.x = -.52;
    g.rotation.z = -.18;

  }else if(/crab trap/i.test(name)){
    // 13. Hand-painted crab trap cork with a rope eye.
    tube(3,5.4,5,teal,0,4.5);
    tube(5.4,5.4,4,cream);
    tube(5.4,3,5,teal,0,-4.5);
    tube(1,1,4,wood,0,8);
    ring(2,.75,wood,0,-8);
    g.rotation.z = .42;

  }else if(/muffuletta/i.test(name)){
    // 14. Bread, cured meat, provolone and olive salad.
    tube(10,9,2.4,crust,0,-3.3,0,0,3);
    tube(10.4,10.4,2,0xa23f39,0,-1.1,0,0,3);
    tube(10.6,10.6,1,cream,0,.35,0,0,3);
    tube(10.1,10.1,1.6,olive,0,1.6,0,0,3);
    tube(7.5,10,2.8,0xe5a355,0,3.8,0,0,3);

  }else if(/cornet/i.test(name)){
    // 15. Three valves, coiled brass and a bent open bell.
    ring(3,1,gold,-2,-1).scale.x = 2;
    tube(.95,.95,15,gold,-3,2,0,-half);

    const bell = new H.CylinderGeometry(5,1,6,10,1,true);
    part(bell,gold,7,2.55,0,-1.38).material.side = H.DoubleSide;

    for(const x of [-4,-1.5,1]){
      tube(.72,.72,6,cream,x,2.4,1);
    }
    g.rotation.x = -.38;

  }else if(/handkerchief/i.test(name)){
    // 16. Pressed white linen with a double embroidered border.
    box(15,14,.65,white);
    box(15,.55,.75,teal,0,-5.5);
    box(.55,14,.8,teal,-6);
    box(15,.32,.75,teal,0,-4.4);
    box(.32,14,.8,teal,-4.9);
    g.rotation.x = -.65;
    g.rotation.z = .58;

  }else if(/metronome/i.test(name)){
    // 17. Wooden mechanical metronome with a brass slider.
    const body = new H.CylinderGeometry(3,8,16,4);
    part(body.rotateY(pi/4),wood);
    box(12,1.6,12,ink,0,-8);
    box(3.6,13,.45,cream,0,.6,3.9).rotation.x = -.218;
    box(.7,14,.65,ink,-1.7,.3,4.5,.3).rotation.x = -.218;
    box(2.8,2.5,1.1,gold,-2.7,3.4,4,.3).rotation.x = -.218;
    g.rotation.x = -.24;

  }else if(/sno-ball/i.test(name)){
    // 18. Pink nectar cream, striped paper cup and two straws.
    tube(5.3,3.6,10,red,0,-3.5);
    tube(5,4.5,3,white,0,-3.5);
    tube(5.8,5.8,1.25,white,0,1.65);
    oval(5.4,4.5,5.4,0xf37991,0,2.1);

    for(const s of [-1,1]){
      tube(.55,.55,8,white,s*3,6.5,0,-s*.32,6);
    }

  }else if(/parking meter/i.test(name)){
    // 19. Half-buried mechanical meter with an expired flag.
    oval(8,2.6,6,0x916244,0,-8);
    tube(1.5,1.5,7,iron,0,-4.5);
    box(7,5.5,5,iron,0,.1);
    tube(6,6,5,tin,0,4.5).rotation.x = half;
    tube(4.7,4.7,.55,ink,0,4.5,2.6).rotation.x = half;
    box(6.5,2.2,.5,red,0,5.6,3);
    g.rotation.x = -.33;

  }else if(/two-tone shoes/i.test(name)){
    // 20. Black-and-cream Sunday dress shoes.
    for(const s of [-1,1]){
      oval(3.9,2.6,9,ink,s*4.3,-1,0);
      oval(4,3.25,5.5,cream,s*4.3,.2,-1);
      oval(3.5,3.5,3.8,ink,s*4.3,1,-5);
    }

  }else{
    // Fallback for any future unrecognized collectible.
    tube(7,7,1.8,gold).rotation.x = half;
    ring(5.4,.6,cream,0,0,1);
    oval(2.5,2.5,1.3,wood,0,0,1);
    g.rotation.x = -.5;
  }

  return g;
}
function dispose(d){
 for(const key of ['glow','mesh']){
  const obj=d[key];
  if(!obj)continue;
  scene.remove(obj);
  obj.traverse(o=>{
   if(!o.isMesh)return;
   o.geometry.dispose();
   if(Array.isArray(o.material)){
    o.material.forEach(m=>m.dispose());
   }else{
    o.material.dispose();
   }
  });
  d[key]=null;
 }
}
function instruments(dt,free){
 const f=flags();
 for(const d of inst){
  const n=dist(d);
  if(f.inst.includes(d.i)||n>700){
   dispose(d);
   continue;
  }

  if(scene&&!d.mesh){
   d.mesh=model(d.name);
   d.mesh.position.set(d.x,13,d.y);
   scene.add(d.mesh);

   const geo=new H.RingGeometry(0,20,32,5);
   const pos=geo.attributes.position;
   const rgb=new Float32Array(pos.count*3);

   for(let i=0;i<pos.count;i++){
    const u=Math.min(
     1,
     Math.hypot(pos.getX(i),pos.getY(i))/20
    );
    const fade=(1-u*u)**2;
    rgb[3*i]=rgb[3*i+1]=rgb[3*i+2]=fade;
   }

   geo.setAttribute('color',new H.BufferAttribute(rgb,3));
   const mat=new H.MeshBasicMaterial({
    color:0xe0a83a,
    vertexColors:true,
    transparent:true,
    blending:H.AdditiveBlending,
    depthWrite:false
   });

   d.glow=new H.Mesh(geo,mat);
   d.glow.rotation.x=-Math.PI/2;
   d.glow.position.set(d.x,.6,d.y);
   scene.add(d.glow);
  }

  if(d.mesh)d.mesh.rotation.y+=dt*1.6;
  if(d.glow){
   d.glow.material.opacity=
    .52+.18*Math.sin(d.mesh.rotation.y*2);
  }

  if(G.state!=='play'||asking||P.dead)continue;

  if(!instruments.hinted&&n<=160){
   instruments.hinted=true;
   G.toast('Keepsake nearby - walk or drive over it to collect',4);
  }

  if(n>(P.car?46:34))continue;

  f.inst.push(d.i);
  dispose(d);
  U.sfx('doubloon');
  const count=inst.filter(a=>f.inst.includes(a.i)).length;
  G.toast(d.name+'  '+count+'/20',4);
  G.toast(d.line,6);

  if(count===20){
   G.giveMoney(data.collectibles.reward);
   UI.banner(
    'THE BAND IS BACK',
    'All 20 instruments  +$'+data.collectibles.reward,
    false,
    4000
   );
  }
  G.save();
 }
}

function needsDog(e){
 return /gumbo/i.test(JSON.stringify([e.lines,e.offer,e.yes,e.no]));
}
function dog(e){
 let g=G.gumbo;
 return !needsDog(e)||
 (g&&(g.inCar||g.st==='follow')&&dist(g)<300);
}
function remove(walk){
 if(!enc)return;
 let p=enc.ped;enc=null;
 p.keep=p.invuln=p.mission=false;p.label=null;
 if(walk){p.st='walk';G.pedPick(p)}
 else{
 let i=G.peds.indexOf(p);
 if(i>=0)G.peds.splice(i,1);
 }
}
function spawn(){
 let pool=data.encounters.filter(e=>!flags().enc.includes(e.id)&&dog(e)&&
 !(e.where==='fair'&&fairClosed())&&(e.where==='any'||(dist(loc(e.where))>=190&&dist(loc(e.where))<=750)));
 for(let k=0;k<100&&pool.length;k++){
 let e=U.pick(pool),any=e.where==='any',a=any?P:loc(e.where),r=any?17*32/T:3;
 let x=Math.floor(a.x/T+U.rand(-r,r)),y=Math.floor(a.y/T+U.rand(-r,r));
 if(x<0||y<0||x>=W.MW||y>=W.MH)continue;
 let p=point(y*W.MW+x),n=dist(p);
 if((any&&(n<9*32||n>17*32))||W.solidAt(x,y)||G.onScreen(p.x,p.y,0))continue;   // 288..544 units, as on the 32-unit map: sight and the 550-unit give-up range below did not grow with the tile
 let okTiles=[W.TT.WALK,W.TT.PLAZA];
 if(e.where==='camp')okTiles.push(W.TT.DIRT);
 if(e.where==='wharf')okTiles.push(W.TT.WHARF);
 if(!okTiles.includes(W.tileAt(x,y)))continue;
 let ped=G.makePed('civ',p.x,p.y,{st:'idle',mission:true,label:e.who});
 ped.invuln=ped.keep=true;
 if(!G.peds.includes(ped))G.peds.push(ped);
 enc={...e,ped,t:0};clock=U.rand(ENCOUNTER_MIN,ENCOUNTER_MAX);return;
 }
 clock=5;
}
function street(dt){
 clock-=dt;
 if(!enc){if(clock<=0)spawn();return}
 if(!G.peds.includes(enc.ped)){enc=null;return}
 let e=enc,n=dist(e.ped);
 e.t+=dt;
 if(!dog(e)||(e.where==='fair'&&fairClosed())){remove(false);return}
 // Never strand the only slot behind an ignored nearby visitor.
 if(e.t>=ENCOUNTER_LIFE){remove(n<=550);return}
 if(P.car||n>30||G.heatLevel()||asking)return;
 let opts=[{k:'no',label:'Not today'}];
 if(S.money>=e.cost)opts.unshift({k:'yes',label:e.offer,sub:e.cost?'$'+e.cost:''});
 asking=true;
 UI.choice(e.who,e.lines.join('\n'),opts,k=>{
 let yes=k==='yes'&&S.money>=e.cost;
 asking=false;UI.resume();
 if(yes&&e.reward!==e.cost)G.giveMoney(e.reward-e.cost);
 if(yes)flags().enc.push(e.id); // only the real completion sets the permanent-completion flag; a decline leaves the encounter eligible to reappear later
 G.toast(yes?e.yes:e.no,6);
 remove(true);G.save();
 });
}
function markers(mk,bl){
 if(!data)return;

 // Collectibles remain visible during missions and races.
 const got=flags().inst;
 for(const d of inst){
  if(!got.includes(d.i)&&dist(d)<=500){
   bl.push({
    x:d.x,y:d.y,
    col:'#e0a83a',lab:'K',near:true,shape:'sm'
   });
  }
 }

 if(busy())return;
 if(enc&&dist(enc.ped)<=250){
  bl.push({x:enc.ped.x,y:enc.ped.y,col:'#b9e3cd',lab:'?',near:true});
 }
 for(const d of offers){
  const j=d.side==='job',x=d.x,y=d.y,medal=!j&&best(d.id).m;
  mk.push({
   x,y,r:30,col:j?VI:OR,
   label:(j?'SIDE JOB: ':'RACE: ')+d.title.toUpperCase()+(medal?'  \u2713 '+med[medal]:'')
  });
  bl.push({
   offerId:d.id,x,y,col:j?'#b078ff':(medal===3?'#ffd95a':'#ff8c28'),
   lab:j?'J':(medal===3?'\u2713':'R'),near:true
  });
 }
}
// Side progress as [done,total] pairs, every total read from the live data. null until init() has run.
function counts(){
 if(!data)return null;
 let f=flags();
 return {
  jobs:[data.jobs.filter(d=>f.jobs.includes(d.id)).length,data.jobs.length],
  gold:[data.races.filter(d=>best(d.id).m===3).length,data.races.length],
  inst:[inst.filter(d=>f.inst.includes(d.i)).length,inst.length],
  enc:[data.encounters.filter(d=>f.enc.includes(d.id)).length,data.encounters.length]
 };
}
function stats(){
 let a=document.getElementById('sideStat'),b=document.getElementById('pSide');
 let c=counts();
 if(a&&c)a.textContent=`Side jobs ${c.jobs[0]}/${c.jobs[1]} · Race golds ${c.gold[0]}/${c.gold[1]} · Keepsakes ${c.inst[0]}/${c.inst[1]} · Encounters ${c.enc[0]}/${c.enc[1]}`;
 if(b){
 b.hidden=!G.M.cur?.def.side;b.style.display=b.hidden?'none':'';
 b.onclick=()=>{
 if(!G.M.cur?.def.side)return;
 UI.resume();G.debug.fail('Side mission abandoned.',true);G.M.retry=null;
 };
 }
}
// Synchronous refresh, including a pause before the first gameplay frame.
function pauseSnapshot(){
 ensureSession();
 const status=new Map();
 updateOffers(status);
 stats();
 const f=flags();
 return {
 status, boucherieClosed:boucherieClosed(), fairClosed:fairClosed(),
 nextCheck:Math.max(1,Math.ceil(clock)),
 jobs:new Set(f.jobs), inst:new Set(f.inst), enc:new Set(f.enc),
 races:new Map(data.races.map(d=>[d.id,best(d.id)])),
 dogIds:new Set(data.encounters.filter(needsDog).map(e=>e.id))
 };
}
function tick(dt){
 ensureSession();
 let m=G.M.cur,s=step(m);
 if(m?.cakeFail){
 m.cakeFail=false;G.debug.fail('The king cakes lost their icing.');return;
 }
 if(s?.bumps){
 icing=R.meter={v:Math.max(0,1-(m.st.hits||0)/(s.bumps+1)),label:'CAKE ICING',col:'#f3e6c4'};
 }else if(icing){
 if(R.meter===icing)R.meter=null;
 icing=null;
 }
 let free=!busy()&&G.state==='play'&&!asking;
 instruments(dt,free);
 if(busy()){
 if(m)remove(false);
 offers=[];blocked=true;refresh=0;return;
 }
 if(!free)return;
 if((refresh-=dt)<=0){updateOffers();refresh=.5}
 if(blocked){
 for(let d of all)if(dist(d)<60)locks.add(d);
 blocked=false;
 }
 for(let d of locks)if(dist(d)>=60)locks.delete(d);
 let speed=P.car?Math.hypot(P.car.vx,P.car.vy):0;
 if(speed<60&&!G.heatLevel()){
 for(let d of offers)if(!locks.has(d)&&dist(d)<=30+(P.car?(T-32)/2:0)){prompt(d);return}
 }
 street(dt);
}
G.SIDE={tick,markers,pass,failText,roadPath,roadLen,start,rvMark,pauseSnapshot,
 get data(){return data},
 get progress(){return counts()},
 get offers(){return data&&!busy()?offers:[]},
 get inst(){return inst},
 get enc(){return enc}
};
})();
