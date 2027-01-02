/* Pause-only completion ledger. Load after ui.js and side.js, before main.js. */
(function () {
'use strict';
const G=window.G, W=G.W, UI=G.UI, A=G.SIDE, S=G.S;
// A stale cached side.js must still leave the native pause menu usable.
if(!A?.pauseSnapshot)return;
const byId=id=>document.getElementById(id);
const pane=byId('pStory'), map=byId('pMap'), tabs=byId('ptabs');

function add(parent,tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!=null)el.textContent=text;
  parent.appendChild(el);
  return el;
}
function button(parent,cls,text,action){
  const b=add(parent,'button',cls,text);
  b.type='button';
  b.addEventListener('click',action);
  return b;
}
function district(point){
  const name=W.DN[W.districtAt(point.x,point.y)];
  return name==="World's Fair" && G.era93() ? 'Convention Center' : name || 'New Crescent';
}
const places={
  home:'Home',cab:'Crescent Cab',pool:'Cue & Brew',bakery:'Hébert’s Bakery',
  bar:'Half Shell Bar',carwash:'Suds-N-Shine',boucherie:'Dufrene Sausage Co.',
  clotilde:'Clotilde’s All-Nite',apts:'Rosier Arms',police:'Police station',
  gym:'St. Elmo Athletic',social:'Fontenelli Social Club',barber:'Napoleon’s',
  pawn1:'Bayou Pawn',pawn2:'Bayou Pawn',hospital:'Providence General',fair:"World's Fair",
  paint1:'Earl’s',paint2:'Earl’s',paint3:'Earl’s',icehouse:'Lock St. Icehouse',
  wharf:'Lafourche St. wharf',marina:'West Jetty Marina',ferryE:'Crown Street ferry',
  ferryW:'Couronne Point ferry',snoball:'Sno-Bliz',bank:'Castelar Savings',
  camp:'Comeaux camp',prof:'Professor’s house',pelican:'Pelican Room',wbdock:'Belle Rive Iron Works'
};
function locationName(key,point=W.LOC[key]){
  if(!point)return 'Around town';
  const place=key==='fair'&&G.era93()?'Convention Center':places[key];
  return [...new Set([place,district(point),W.streetAt(point.x,point.y)].filter(Boolean))].join(' · ');
}

// The pink target is painted after blips and can cover a J at phone scale.
// Isolate one pin on the pause map. Restore the exact objects on exit.
let unfiltered=null;
const finder=add(map,'div','rs-find');
map.prepend(finder);
finder.hidden=true;
function clearFinder(){
  if(!unfiltered)return;
  if(unfiltered.session===S.flags){
    G.R.blips=unfiltered.blips;
    G.R.target=unfiltered.target;
  }
  unfiltered=null;
  finder.hidden=true;
  finder.replaceChildren();
}
tabs.addEventListener('click',e=>{if(e.target.dataset.p)clearFinder();},true);
function locate(d,focus){
  tabs.querySelector('[data-p="pMap"]').click();
  const pin=G.R.blips.find(b=>b.offerId===d.id);
  if(!pin)return;
  unfiltered={session:S.flags,blips:G.R.blips,target:G.R.target};
  G.R.blips=[pin];
  G.R.target=null;
  finder.hidden=false;
  add(finder,'strong','',pin.lab+' · '+d.title);
  button(finder,'rs-action','List',()=>{
    tabs.querySelector('[data-p="pStory"]').click();
    focus.focus();
  });
  button(finder,'rs-action','Show all',()=>{
    clearFinder();
    UI.bigMap(byId('mapcv'));
    tabs.querySelector('[data-p="pMap"]').focus();
  });
  UI.bigMap(byId('mapcv'));
  map.scrollTop=0;
  finder.querySelector('button').focus({preventScroll:true});
}

function offerText(d,status){
  switch(status.reason){
    case 'done':return 'Complete';
    case 'active':return 'In progress';
    case 'locked':return 'After '+d.need+' story '+(d.need===1?'job':'jobs');
    case 'epilogue':return 'Returns after the story';
    case 'gumbo':return 'Walk Gumbo home first';
    case 'story':return 'Next story job uses this start';
    case 'venue':return 'Finish '+status.prior.title+' first';
    case 'raceQueue':return 'Earn a medal on an open new course';
    case 'busy':return 'Available in free roam';
    case 'reenter':return 'Move away, then return to the ring';
    default:return d.side==='job'?'On map · J':'On map';
  }
}
function offerRow(d,s){
  const status=s.status.get(d.id);
  const pin=['available','reenter'].includes(status.reason)?d:null;
  const loc=locationName(d.start,d);
  const state=offerText(d,status);
  if(d.side==='job'){
    const done=s.jobs.has(d.id);
    let detail='';
    if(done){
      // Use the original option on record, including on saves from before the
      // payout correction. Never infer historical earnings from today's prices.
      const step=d.steps.find(x=>x.t==='choice'&&
        ['side_fog_label','side_radio_answer','side_photo_fate','side_two_cars_ending'].includes(x.key));
      const picked=step?.opts.find(x=>x.k===S.flags[step.key]);
      if(picked)detail='Your choice · '+picked.label.replace(/\s+\+\$\d+$/,'');
    }else if(d.giver==='BOUCH'&&!s.boucherieClosed&&S.mi<G.MISSIONS.length){
      detail='Finish before Ash Wednesday ends or return after the story.';
    }
    return {id:d.id,title:d.title,done,pin,loc,status:state,detail};
  }
  const best=s.races.get(d.id);
  const medal=['','Bronze','Silver','Gold'][best.m];
  const pace=best.m?medal+' · '+best.t.toFixed(2)+'s':'No medal';
  return {id:d.id,title:d.title,done:best.m===3,pin,loc,
    status:state,detail:pace+' / Gold ≤ '+d.gold+'s'};
}
function encounterRow(d,s){
  const done=s.enc.has(d.id),active=A.enc?.id===d.id;
  const closed=d.where==='fair'&&s.fairClosed;
  const loc=active?locationName(null,A.enc.ped):d.where==='any'?'Around town':locationName(d.where);
  const needs=[];
  if(s.dogIds.has(d.id))needs.push('Bring Gumbo');
  if(d.cost)needs.push('$'+d.cost);
  if(!closed&&d.where==='fair'&&S.mi<G.MISSIONS.length)needs.push('Before Ti-Boy ends or after the story');
  return {id:d.id, title:d.who, done, loc, active,
    status:done?'Complete':closed?'Returns after the story':active?'In town now':'Find in free roam',
    detail:!done&&!closed?needs.join(' · '):''};
}
function bearing(d){
  const dx=d.x-G.player.x,dy=d.y-G.player.y;
  if(Math.hypot(dx,dy)<W.T)return 'Right here';
  const compass=['East','Southeast','South','Southwest','West','Northwest','North','Northeast'];
  return compass[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]+' of you';
}
function storyRows(){
  let act;
  return G.MISSIONS.map((d,i)=>{
    if(d.id==='m1')act='Act One · 1984–85';
    if(d.id==='m15')act='Act Two · 1985';
    if(d.id==='m29')act='Act Three · 1993';
    const done=i<S.mi,known=i<=S.mi;
    return {id:d.id,group:act,title:(i+1)+'. '+(known?d.title:'???'),done,
      status:done?'Complete':known?(G.M.cur?.def.id===d.id?'In progress':'Next job'):'Locked',
      detail:known?d.blurb:''};
  });
}
function ledger(s){
  const data=A.data, coins=new Set(S.dbl);
  const remaining=data.encounters.some(d=>!s.enc.has(d.id));
  const wait=!A.enc&&remaining?' Next check in about '+s.nextCheck+'s of free roam.':'';
  const rows=[
    ['story','Story jobs','Finish each job once. Later titles stay hidden until you reach them.',storyRows()],
    ['jobs','Side jobs','Follow a violet J in free roam. Stop with no heat. Jobs at one venue open in order.',
      data.jobs.map(d=>offerRow(d,s))],
    ['gold','Race golds','Beat or match the gold time on each course. Two new courses can open at once. Any medal frees a slot.',
      data.races.map(d=>offerRow(d,s))],
    ['inst','Keepsakes',data.collectibles.title+' · '+data.collectibles.blurb+' Look for a nearby K.',
      A.inst.map(d=>({id:d.i,title:d.name,done:s.inst.has(d.i),loc:locationName(d.at,d),
        detail:s.inst.has(d.i)?d.line:''}))],
    ['dbl','Doubloons','Search each district on foot or by car. Directions are from your position on the map.',
      G.DBL.map(d=>({id:d.id,title:'Doubloon '+String(d.id+1).padStart(2,'0'),done:coins.has(d.id),
        group:district(d),loc:[W.streetAt(d.x,d.y),!coins.has(d.id)&&bearing(d)].filter(Boolean).join(' · ')})).sort((a,b)=>a.group.localeCompare(b.group))],
    ['enc','Encounters','Explore in free roam. Look for a nearby ? and approach on foot with no heat. Accept to earn credit. Declining leaves it open.'+wait,
      data.encounters.map(d=>encounterRow(d,s))]
  ];
  return rows.map(([id,name,hint,items])=>{
    const total=items.length,done=items.filter(x=>x.done).length;
    if(id!=='story'&&id!=='dbl'){
      const ready=x=>Number(Boolean(x.pin||x.active));
      items.sort((a,b)=>Number(a.done)-Number(b.done)||ready(b)-ready(a));
    }
    return {id,name,hint,items,total,done};
  });
}

function display(snapshot){
  const sections=ledger(snapshot);
  const done=sections.reduce((n,c)=>n+c.done,0);
  const total=sections.reduce((n,c)=>n+c.total,0);
  const percent=total?Math.floor(100*done/total):0;
  function overview(focusId){
    pane.replaceChildren();
    const header=add(pane,'div','rs-over');
    const h=add(header,'h3','rs-percent',percent+'%');
    h.setAttribute('aria-label',percent+'% overall');
    const status=add(header,'div','rs-over-text');
    add(status,'strong','',done+' / '+total+' complete');
    add(status,'span','',total===done?'All categories complete':(total-done)+' left for 100%');
    const body=add(pane,'div','rs-categories');
    for(const c of sections){
      const row=button(body,'rs-category','',()=>detail(c,false));
      row.dataset.category=c.id;
      const left=c.total-c.done;
      if(!left)row.classList.add('rs-done');
      add(row,'strong','',c.name);
      add(row,'span','rs-count',c.done+' / '+c.total);
      add(row,'span','rs-left',left?left+' left':'✓ Done');
      add(row,'span','rs-chevron','›').setAttribute('aria-hidden','true');
      const bar=add(row,'span','rs-track');
      add(bar,'span','').style.width=(c.total?100*c.done/c.total:0)+'%';
      row.setAttribute('aria-label',c.name+', '+c.done+' of '+c.total+' complete, '+left+' left. Open list.');
      if(c.id===focusId)row.focus({preventScroll:true});
    }
    add(pane,'p','rs-tip','Open a category to see what’s left.');
    pane.scrollTop=0;
    if(focusId)pane.querySelector('[data-category="'+focusId+'"]').scrollIntoView({block:'nearest'});
  }
  function detail(c,leftOnly,filterFocus=false){
    pane.replaceChildren();
    const top=add(pane,'div','rs-top');
    const back=button(top,'rs-action','‹ All',()=>overview(c.id));
    back.setAttribute('aria-label','Back to all categories');
    const heading=add(top,'strong','',c.name);
    add(heading,'span','',c.done+' / '+c.total);
    const toggle=button(top,'rs-action',leftOnly?'Show all':'Left only',()=>detail(c,!leftOnly,true));
    toggle.setAttribute('aria-pressed',String(leftOnly));
    add(pane,'p','rs-tip',c.hint);
    const list=add(pane,'ul','rs-list');
    list.tabIndex=0;
    list.setAttribute('aria-label',c.name+' checklist');
    let group=null;
    for(const item of c.items){
      if(leftOnly&&item.done)continue;
      if(item.group&&item.group!==group){
        group=item.group;
        const members=c.items.filter(x=>x.group===group);
        const title=add(list,'li','rs-group',group);
        add(title,'span','',members.filter(x=>x.done).length+' / '+members.length);
      }
      const row=add(list,'li','rs-entry'+(item.done?' rs-done':''));
      row.dataset.item=item.id;
      const text=add(row,'div','');
      add(text,'strong','',item.title);
      add(text,'span','rs-status',(item.done?'✓ ':'')+(item.status||(item.done?'Found':'Missing')));
      if(item.loc)add(text,'span','rs-location',item.loc);
      if(item.detail)add(text,'span','rs-note',item.detail);
      if(item.pin){
        const pin=button(row,'rs-action','Map',()=>locate(item.pin,pin));
        pin.setAttribute('aria-label','Find '+item.title+' on the map');
      }
    }
    if(!list.childElementCount)add(list,'li','rs-tip','Complete. Nothing left in this category.');
    pane.scrollTop=0;
    (filterFocus?toggle:back).focus({preventScroll:true});
  }
  overview();
}

// ui.js also bound the old function directly to the touch button. Rebind it
// alongside the dynamic keyboard/visibility entry points, keeping the rest of
// the native pause flow, tab controls, audio ducking and save menu intact.
const pause=UI.pause, resume=UI.resume;
byId('bPause').removeEventListener('click',pause);
byId('pResume').removeEventListener('click',resume);
UI.pause=function(){
  if(G.state!=='play')return;
  clearFinder();
  const snapshot=A.pauseSnapshot();
  G.refreshMarkers84?.();
  pause();
  display(snapshot);
};
UI.resume=function(){
  clearFinder();
  resume();
};
byId('bPause').addEventListener('click',UI.pause);
byId('pResume').addEventListener('click',UI.resume);
})();
