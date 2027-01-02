/* LAGNIAPPE — story.js : Act One. Fourteen jobs, five chapters, three ways out. Act Two (jobs 15 to 28) is missions_15_28.js, loaded straight after this file.
   An original story. All characters and businesses are fictional. */
(function () {
'use strict';
const G = window.G, S = G.S, W = G.W, T = W.T, P = G.player, K = T / 32;   // K: map scale against the 32-unit tile these scripts were laid out on
const say = (...L) => ({ t: 'say', L });
const card = (over, title, under, poster, ms) => ({ t: 'card', over, title, under, poster, ms });
const node = (i, j) => ({ x: (W.VX[i] + 1) * T, y: (W.HY[j] + 1) * T });

/* The Crescent Courier front page after each job, and Dalton's loading lines: drafted by ChatGPT, checked against the period notes. */
G.HEADLINES = {
  1: ['Three Merchants Report Cash Demands; No Suspects Named', "World's Fair Opens on Riverfront Amid High Expectations"],
  2: ['Cigarette Truck Bound for Fair Disappears From Delivery Route', 'City Promises Pothole Repairs as Motorists Lose Patience'],
  3: ['Gunfire Clears Pool Hall; Witnesses Recall Surprisingly Little', 'Summer Heat Sends Electric Bills Climbing'],
  4: ['Motorists Report Late-Night Chase Near West Jetty', 'Fair Attendance Continues to Fall Short of Projections'],
  5: ['Crown Street Jeweler Robbed; Police Pursuit Ends Without Arrest', 'Levee Hounds Begin Another Season With Hopes of a Winning Record'],
  6: ['Man Survives Lakefront Car Bombing; Gambling Club Closes', 'Oil Industry Layoffs Leave Downtown Offices Vacant'],
  7: ['71-Carat Diamond Missing From Fair Pavilion', "World's Fair Closes With Debt Estimated at $100 Million"],
  8: ['Unlicensed Prizefight Draws Crowd to Lock Street Icehouse', 'Houston Continues to Draw Oil Business From New Crescent'],
  9: ['Bakery Van Pursued Through City; 41 King Cakes Accounted For', 'Twelfth Night Ushers In Another Carnival Season'],
  10: ['Armored Truck Crew Reports Being Followed', 'Police Corruption Inquiry Widens; Department Declines Comment'],
  11: ['Bank Vault Robbed; Parade Traffic Hampers Police Pursuit', 'Carnival Crowds Put City Sanitation Crews to the Test'],
  12: ['Missing Trombone Case Recovered; Contents Not Disclosed', 'City Makes Final Preparations for Fat Tuesday'],
  13: ['Unusual Wagering Reported Ahead of Lock Street Prizefight', 'Hotels Report Full Houses for Fat Tuesday'],
  14: ['Gunfire Erupts Outside All-Night Cafe; Police Seal Street', 'Carnival Gives Way to Lent as Cleanup Begins']
};
G.LOADING = ["My daddy drove a cab. I took the same streets for different reasons.", "Everybody knew Mr. Sil. The trick was getting him to forget you.", "The lake kept its secrets better than most men.", "The Professor could make stolen money look respectable on paper.", "Dizzy never met a quiet situation he couldn't improve.", "I learned more in the front seat than I ever did in school.", "Clotilde knew everybody's business. She charged only for the coffee.", "Ti-Boy's Maw-Maw was the only person he was scared to disappoint.", "The Fair promised us the future. We got the bill.", "Deacon played better than he talked. That suited his line of work.", "Carnival was the one week nobody asked why you were wearing a disguise.", "I spent half my life looking for a way out of a city I loved."];
G.endLines = function (kind) { const X = G.ENDX || {}, C = G.CEL || [], dirty = (S.stats.hurt || 0) >= 10, out = [];
  if (kind === 'witness') { if (C[2]) out.push(['CELESTE', C[2]]); const t = X[dirty ? 'witness_dirty' : 'witness_clean']; if (t) out.push(['VO', t]); }
  else if (kind === 'boss') { if (C[1]) out.push(['CELESTE', C[1]]); const t = X[dirty ? 'boss_dirty' : 'boss_clean']; if (t) out.push(['VO', t]); }
  else { if (C[0]) out.push(['CELESTE', C[0]]); const t = X[S.flags.threw ? 'ferry_dove' : 'ferry_fought']; if (t) out.push(['VO', t]); }
  return out; };
G.PROLOGUE = [
  card('ASH WEDNESDAY, 1985 \u00b7 5:40 A.M.', "Clotilde's All-Nite", 'chicory, beignets, and a bad idea', undefined, 2800),
  say(['TOOKIE', "Day after Mardi Gras, Jolene. Every register in the King's Ward is fat and every cop is asleep in his car. And she's the only door open."],
      ['JOLENE', 'And the fella in the corner with the trombone case?'],
      ['TOOKIE', "Musician. Look at him. Up all night and broke. That's a musician."],
      ['CLO', 'You two want another caf\u00e9 au lait, or you want to keep whispering about my register? And leave my sugar jar be. The lid sticks.'],
      ['VO', "That's me in the corner. I'm not a musician, and that isn't a trombone."],
      ['VO', 'To explain how I got here, on Ash Wednesday, with half the city looking for me, I have to go back to when the Fair opened and people still thought it would make money.']),
  card('NINE MONTHS EARLIER \u00b7 MAY 1984', 'Chapter One', 'Errand Boy', 'title', 2800)
];

G.MISSIONS = [
/* ================= CHAPTER ONE : ERRAND BOY ================= */
{ id: 'm1', poster: 'title', title: 'The Lagniappe', blurb: 'Three envelopes for Mr. Sil.', start: 'cab', glyph: 'S', reward: 60, time: 10,
  steps: [
    say(['VO', "I grew up in the Irish Cut, three blocks off the wharves. My daddy drove for Crescent Cab. Crescent Cab belonged to Mr. Sil, same as most things between Chandler Street and the river."],
        ['VO', 'I lived in half a shotgun double with a dog named Gumbo. She loved everybody she ever met, at full speed, usually by accident. She never could warm up to anybody I worked for.'],
        ['GUMBO', '*CRASH.* ...Oops! (That was the lamp. Tail going like a windshield wiper.)'],
        ['VO', 'The real bosses of this town were older and bigger than Mr. Sil, and in 1984 they had federal problems. That left a lot of small pieces on the table. Mr. Sil was a man who picked up pieces.'],
        ['VO', 'The Fair had opened that week. People stood in line an hour to look at one stone, the Evangeline, seventy-one carats under glass. I only wanted one thing that summer: to own a cab instead of driving one.'],
        ['SIL', "Dalton. Your daddy drove fourteen years and never once asked what was in the trunk. You got his eyes. You got his mouth?"],
        ['REMY', 'No sir. I talk less.'],
        ['SIL', "Good. Three stops: the bar, the snoball stand, the barber. Each one hands you an envelope. That's the lagniappe. A little something extra, for me, for letting them have a nice quiet year."],
        ['SIL', "Take cab number nine. Don't count it, don't drop it, and don't run the meter. I ain't paying myself."]),
    { t: 'do', f: (m, A) => { A.V('cab9', 'taxi', 'cab@', { tag: 'CAB No. 9' }); } },
    { t: 'enter', v: 'cab9', txt: 'Get in cab number nine.' },
    { t: 'collect', txt: 'Collect the three envelopes. Park and walk up to each door.', items: [
        { at: 'bar', label: 'HALF SHELL BAR', line: "Bartender: \"Tell Mr. Sil the Fair's killing us. Everybody's by the river and nobody's by me.\"" },
        { at: 'snoball', label: 'SNO-BLIZ', line: 'Snoball lady: "Here. And a nectar cream for the road, baby."' },
        { at: 'barber', label: "NAPOLEON'S", line: 'Barber: "Every month. Like a haircut I never asked for."' }] },
    { t: 'go', at: 'cab', txt: 'Bring the envelopes back to the cab stand.', r: 34 },
    say(['SIL', "All three, and my coffee's still hot. Your daddy would've stopped to check the tires. Here. This is yours."],
        ['VO', 'Sixty dollars for forty minutes. My daddy made that in two days. At that rate I could own cab number nine by Christmas. That was the whole plan. It was a good plan.'])
  ] },
{ id: 'm2', poster: 'fair', title: 'Fell Off a Truck', blurb: 'Cigarettes meant for the Fair.', start: 'cab', glyph: 'D', reward: 250, time: 14,
payout(m) {
  const v = m.v.truck, pay = Math.floor(this.reward * (m.cargoHP ?? v.hp) / v.spec.hp);
  if (pay < this.reward) G.toast('Busted cartons -$' + (this.reward - pay), 4);
  return pay + (m.pick === 'quiet' ? 100 : 0);
},
steps: [
say(['DIZZY', "You're the new kid. I'm Dizzy. Everybody says I got a temper. I say everybody's sensitive."],
['DIZZY', "There's a truck on the Lafourche Street wharf full of cigarettes meant for the Fair. The Fair ain't paying its bills. So the way I see it, those smokes are orphans."],
['REMY', "And we're adopting."],
['DIZZY', 'See, Mr. Sil said you were quick. Drive it to the cold storage out in Press End. Easy on the potholes. Every carton you bust comes out of your end.']),
say(['DIZZY',"East gate, you fight two watchmen and run from the cops. West corner, my clerk gets you papers. Keep it clean and there's another hundred in it."]),
{t:'do',f(m){
 const w=W.LOC.wharf,c=W.LOC.cab;
 const sites=[];

 // Opposite approaches. Leave room for the trigger radius and
 // the watchmen's 60 px spawn offset.
 for(const dir of [1,-1]){
  let best=Infinity,site=null;

  for(let j=-17;j<=0;j++){
   for(let i=1;i<=16;i++){
    const tx=Math.floor(w.x/T)+dir*i;
    const ty=Math.floor(w.y/T)+j;
    const x=tx*T+T/2,y=ty*T+T/2;

    if(!W.isRoad(tx,ty)||W.solidPx(x,y)||
     Math.hypot(x-w.x,y-w.y)<315*K||
     Math.hypot(x-c.x,y-c.y)<125*K||
     (sites.length&&
      Math.hypot(x-sites[0].x,y-sites[0].y)<260*K)){
     continue;
    }

    const score=(x-w.x-dir*180*K)**2+(y-w.y+270*K)**2;
    if(score<best){
     best=score;
     site={x,y};
    }
   }
  }

  const fallback=W.LOC[dir>0?'home':'bar'];
  sites.push(site||{x:fallback.cx,y:fallback.cy});
 }

 m.wharfPicks=sites;
}},
{t:'pick',key:'m2route',
 txt:'East gate for the truck or west corner for the clerk.',
 opts:[
  {
   k:'loud',
   at:m=>m.wharfPicks[0],
   label:'EAST GATE',
   col:'rgba(255,140,40,1)',
   r:32
  },
  {
   k:'quiet',
   at:m=>m.wharfPicks[1],
   label:'WEST CORNER',
   col:'rgba(111,224,208,1)',
   r:32
  }
 ]},
{ t: 'do', f: (m, A) => {
A.V('truck', 'truck', 'wharf', { tag: 'THE TRUCK', a: Math.PI });
if (S.flags.m2route === 'loud') {
A.P('w1', 'goon', { x: W.LOC.wharf.x - 50, y: W.LOC.wharf.y - 26 }, { guard: 110, label: 'WATCHMAN', group: 'watch' });
A.P('w2', 'goon', { x: W.LOC.wharf.x + 60, y: W.LOC.wharf.y - 30 }, { guard: 110, label: 'WATCHMAN', group: 'watch' });
}
} },
{ t: 'branch', f: () => S.flags.m2route === 'quiet',
yes: [
say(['DIZZY', "Clerk's got a delivery slip made out to a car wash. Hundred dollars extra if this truck never makes the police radio."],
['REMY', "Car wash sells cigarettes?"],
['DIZZY', "Starting today."]),
{ t: 'collect', txt: 'Walk to the wharf office and collect the signed delivery slip.',
// Keep the slip on the open dock one tile inland from the parked truck.
items: [{ at: () => ({ x: W.LOC.wharf.x, y: W.LOC.wharf.y - T }), label: 'DELIVERY SLIP' }] },
{ t: 'lose', txt: 'Make sure the police are off your back before starting the delivery.' },
{ t: 'enter', v: 'truck', txt: 'Take the cigarette truck. The watchmen have your paperwork.' },
{ t: 'go', at: 'carwash@', veh: 'truck', keep: ['truck'], clean: true, time: Math.round(120 * K), r: 75,
txt: 'Drive past the car wash to establish the cover story. Keep your heat at zero.' },
{ t: 'do', f: () => { G.toast('Delivery logged. Take the load to Press End.', 3); } },
{ t: 'go', at: 'fence@', veh: 'truck', keep: ['truck'], clean: true, time: Math.round(120 * K), stop: true, r: 46,
txt: 'Reach Press End Cold Storage before the clerk changes shifts. No police heat.' },
{ t: 'do', f: () => G.toast('No police heat  +$100', 4) },
say(['DIZZY', "According to the paperwork, that truck's still getting washed."],
['REMY', "Big truck."])
],
no: [
{ t: 'until', at: m => m.v.truck, keep: ['truck'], txt: 'Take the truck. The watchmen can knock you off the door.',
deferEntry(m, v) {
const st = m.st;
if (v !== m.v.truck || st.open) return false;
if (![m.p.w1, m.p.w2].some(p => p.st !== 'dead' && p.st !== 'down' && Math.hypot(p.x-P.x, p.y-P.y) < 110)) return false;
if (!st.end) { st.end = st.t + 1; st.hp = P.hp; G.toast('Opening the truck...', 1); }
return true;
},
f(m) {
const st = m.st, v = m.v.truck;
if (P.car === v) return true;
if (!st.end) return false;
if (P.hp < st.hp) { st.open = true; st.end = 0; G.toast('Knocked off the door. Try again!', 2); return false; }
if (P.car || G.nearestVehicle(P.x, P.y, 46*K) !== v) { st.end = 0; return false; }
if (st.t + 1e-8 < st.end) return false;
st.open = true; st.end = 0; G.enterExit();
return P.car === v;
}
},
{ t: 'go', at: 'wharf@', veh: 'truck', keep: ['truck'], r: 70,
txt: 'Take the cigarette truck from the Lafourche Street wharf. The watchmen only have their fists.' },
{ t: 'do', f: () => { G.setHeat(2.2); S.maxCops = 2; G.toast('The watchman called it in.'); } },
{ t: 'lose', txt: 'Lose the police. Stay out of their sight until the fleur-de-lis heat meter empties.', keep: ['truck'] },
{ t: 'go', at: 'fence@', veh: 'truck', keep: ['truck'], stop: true, r: 46,
txt: 'Drive the truck to Press End Cold Storage. Stop inside the marker.' }
] },
say(['DIZZY', "Would you look at that. Not a scratch. Okay, it's mostly scratch. But the smokes are fine, and smokes is what we sell."],
['VO', 'That summer the oil companies were packing up for Houston and the Fair was bouncing paychecks. The only people in New Crescent with steady work were us.'])
] },
{ id: 'm3', poster: 'pool', title: 'Mouth First', blurb: 'A pool hall owes for April.', start: 'social', glyph: 'S', reward: 600, time: 16,
steps: [
say(['SIL', "There's a pool hall off Cypress Avenue. The owner, Lester, had a bad month in March. I was understanding. Then he had a bad month in April."],
['SIL', "It's almost June, Dalton. I'm all out of understanding. Take Dizzy and bring back what's owed. Use your mouth first."],
['DIZZY', "He means it. Mouth first. I brought you something in case Lester's hard of hearing."]),
{ t: 'do', f: (m, A) => {
// Grant the full box once. Retries top up without piling on more free ammo.
const rounds = S.flags.m3Ammo ? Math.max(0, 24 - S.wpn.pistol) : 24;
S.flags.m3Ammo = true;
S.wpn.pistol += rounds;
S.cur = 'pistol';
if (rounds) G.toast('.38 Special +' + rounds);
A.V('monte', 'coupe', 'social@', { tag: "DIZZY'S COUPE", color: '#7a2f2f' });
A.P('dizzy', 'civ', 'social', { look: A.look('DIZZY'), st: 'follow', invuln: true, label: 'DIZZY' });
} },
{ t: 'go', at: 'pool@', r: 90, withP: 'dizzy',
txt: "Take Dizzy's coupe and drive him to the Cue & Brew pool hall in Faubourg Tambour." },
say(['DIZZY', "Huh. Two months behind, and he's got money for friends."],
['DIZZY', "Lester says he paid me April already. He paid me March. I signed the marker myself at the Half Shell."],
['REMY', "You put the month on it?"],
['DIZZY', "I put the whole damn date."]),
say(['DIZZY',"Lester's got four boys at that door. Or head west with me. The Half Shell's got his signed marker. Beat last call and we pocket another hundred fifty."]),
{t:'do',f(m){
 const a=W.LOC.pool;
 m.door={x:a.x,y:a.y};

 // Avoid selecting hard automatically upon arrival.
 if(Math.hypot(P.x-a.x,P.y-a.y)<32){
  let far=0;
  for(let k=0;k<8;k++){
   const x=a.x+42*Math.cos(k*Math.PI/4);
   const y=a.y+42*Math.sin(k*Math.PI/4);
   const d=Math.hypot(x-P.x,y-P.y);
   if(d>far&&!W.solidPx(x,y)){
    far=d;
    m.door={x,y};
   }
  }
 }

 let best=Infinity;
 m.barTurn={x:W.LOC.bar.cx,y:W.LOC.bar.cy};

 for(let j=-9;j<=9;j++){
  for(let i=7;i<=18;i++){
   const tx=Math.floor(a.cx/T)-i;
   const ty=Math.floor(a.cy/T)+j;
   const x=tx*T+T/2,y=ty*T+T/2;

   if(W.solidPx(x,y)||
    Math.hypot(x-m.door.x,y-m.door.y)<260*K)continue;

   const score=(x-a.cx+320*K)**2+(y-a.cy)**2+
    (W.isRoad(tx,ty)?0:200000*K*K);

   if(score<best){
    best=score;
    m.barTurn={x,y};
   }
  }
 }
}},
{t:'pick',key:'m3method',withP:'dizzy',
 txt:'Take Dizzy to the pool hall door or head west for the marker.',
 opts:[
  {
   k:'hard',
   at:m=>m.door,
   label:'POOL DOOR',
   col:'rgba(255,140,40,1)',
   r:22
  },
  {
   k:'talk',
   at:m=>m.barTurn,
   label:'WEST TO BAR',
   col:'rgba(111,224,208,1)',
   r:40
  }
 ]},
{ t: 'branch', f: () => S.flags.m3method === 'talk',
yes: [
say(['REMY', "Get back in the car."],
['DIZZY', "We just got out of the car."],
['REMY', "We're going to read something."]),
{ t: 'go', at: 'bar@', r: 70, withP: 'dizzy', time: Math.round(90 * K),
txt: 'Get Dizzy to the Half Shell Bar before the bartender locks up.' },
{ t: 'collect', txt: "Go inside and find Lester's signed marker.",
items: [{ at: 'bar', label: 'SIGNED MARKER' }] },
say(['DIZZY', "March thirty-first. Right there. And that's my signature."],
['REMY', "That's a pretty good drawing of a fish."],
['DIZZY', "It's a J."]),
{ t: 'go', at: 'pool@', r: 75, withP: 'dizzy',
txt: 'Take the March receipt back to the Cue & Brew.' },
{ t: 'do', f: (m, A) => {
const p = W.LOC.pool;
[[-50, 10], [-26, 22], [35, 22], [56, 8]].forEach((o, i) =>
A.P('l' + i, 'civ', { x: p.x + o[0], y: p.y + o[1] }, { st: 'idle', label: "LESTER'S FRIEND" }));
} },
say(['REMY', "Lester. Read the date. Then tell these gentlemen which month you're asking them to get hurt over."],
['VO', 'One of them held the paper up to the light. He read it twice. Then he went back to his game.']),
{ t: 'collect', txt: "Walk to the door and collect April's envelope.",
items: [{ at: 'pool', label: 'THE ENVELOPE' }] },
say(['DIZZY', "You know what bothers me? I bought those bullets."],
['REMY', "They keep."])
],
no: [
{ t: 'do', f: (m, A) => {
const p = W.LOC.pool;
[[-40, 4, 'fist'], [-75, 0, 'pistol'], [22, 2, 'fist']].forEach((o, i) =>
A.P('l' + i, 'goon', { x: p.x + o[0], y: p.y + o[1] }, { wpn: o[2], guard: 150, label: "LESTER'S FRIEND", group: 'lester' }));
m.p.l1._noticed = true; // Keep first sight from cutting the opening cooldown to .045.
m.p.l1.cd = 1;
} },
{ t: 'wait', s: 2, txt: "Deal with Lester's friends." },
{ t: 'do', f: (m, A) => A.P('l3', 'goon', { x: W.LOC.pool.x + 50, y: W.LOC.pool.y - 4 },
{ wpn: 'fist', guard: 150, label: "LESTER'S FRIEND", group: 'lester' }) },
{ t: 'kill', g: 'lester', txt: "Deal with Lester's friends." },
{ t: 'collect', txt: "Walk up to the pool hall door and pick up Lester's envelope.",
items: [{ at: 'pool', label: 'THE ENVELOPE' }] },
say(['DIZZY', "Mouth first, he said. You didn't say one word."],
['REMY', "They didn't ask me anything."])
] },
{ t: 'go', at: 'social', txt: "Take the money back to the Fontenelli Social Club in the King's Ward." },
{ t: 'branch', f: () => S.flags.m3method === 'talk',
yes: [
say(['SIL', "Four men went home for supper. Lester's still got four customers. And I get to collect again in June."],
['SIL', "There's a little something in there for knowing how to read."]),
{ t: 'do', f: () => { G.giveMoney(150); G.toast("Mr. Sil's appreciation  +$150", 4); } }
],
no: [
say(['SIL', "Next time I tell you to use your mouth first, Dalton, I'd appreciate hearing about a conversation."])
] },
say(['SIL', 'Lester paid in full. He also wants to know who my new collector is. I told him: nobody. A cab driver\'s boy.'],
['VO', 'That was the summer I stopped being nobody. I got a table at the Pelican Room, and the doorman started calling me by my name.'])
] },
/* ================= CHAPTER TWO : THE COUNT ROOM ================= */
{ id: 'm4', poster: 'pelican', title: 'The Pelican Room', blurb: 'A suitcase leaves town.', start: 'pelican', glyph: 'P', reward: 900, time: 22, chapter: card('AUGUST 1984', 'Chapter Two', 'The Count Room'),
  steps: [
    say(['VO', 'The Pelican Room sat just across the parish line, where the sheriff had a famous habit of not looking. Dice, cards, a wheel in the back. No sign on the highway. You had to know.'],
        ['PROF', "Mr. Dalton. You've had a table here all summer and we've never been introduced. Solomon Wexler. They call me the Professor because I can count, which in this business passes for a doctorate."],
        ['PROF', 'Every night this room makes a number. I report a smaller number. The difference leaves town in a suitcase, for some gentlemen in St. Louis who paid for the carpet.'],
        ['CELESTE', 'He leaves out the best part. Twice a month somebody tries to follow the suitcase.'],
        ['PROF', 'Celeste sings here. She also notices things, which I pay extra for. Take the case to the West Jetty. A man with a boat runs it across the lake to a car on the north shore. If you grow a tail, lose it first.']),
    { t: 'do', f: (m, A) => { A.V('caddy', 'caddy', 'pelican@', { tag: "THE PROFESSOR'S CADDY", color: '#e9e4d6' }); } },
    { t: 'enter', v: 'caddy', txt: "Take the Professor's Brougham." },
    { t: 'go', at: W.NODE.lake, veh: 'caddy', keep: ['caddy'], r: 110, txt: 'Drive the Brougham toward the lake. The West Jetty is north-east. Follow the pink marker.' },
    { t: 'do', f: (m, A) => { const s = G.randomRoadNear(8, 12, false) || { x: G.player.x - 300, y: G.player.y, dir: 0 }; const v = A.V('tail', 'sedan', { x: s.x, y: s.y }, { color: '#6b6f78', tag: 'THE TAIL', ai: 'chase', a: s.dir * Math.PI / 2 }); v.driver = true; G.toast('A gray sedan has been behind you since the parish line.'); } },
    { t: 'shake', v: 'tail', dist: 600, hold: 3.5, keep: ['caddy'], txt: 'Shake the gray sedan. Outrun it and stay ahead for a few seconds.' },
    { t: 'go', at: 'marina@', veh: 'caddy', keep: ['caddy'], stop: true, r: 60, time: Math.round(150 * K), txt: 'Deliver the suitcase to the boat at the West Jetty Marina.' },
    say(['VO', 'A man in a fishing hat took the case and never looked up. That was the whole trick of it. Nobody ever looked up.'])
  ] },
{ id: 'm5', poster: 'heat', title: 'Dizzy Spell', blurb: 'Jamey goes shopping on Crown Street.', start: 'pelican', glyph: 'P', reward: 1200, time: 16,
steps: [
say(['PROF', 'Your friend Jamey walked into Delacroix Jewelers on Crown Street this afternoon with a pillowcase and no plan.'],
['PROF', 'I run a quiet room, Dalton. Quiet is the product. He is standing on Crown Street right now being loud. Go and collect him before the police do it for me.']),
{ t: 'do', f: (m, A) => {
A.V('ride', 'sedan', 'pelican@', { tag: 'YOUR RIDE', color: '#3d4f7a' });
A.P('dizzy', 'civ', 'jewel', { look: A.look('DIZZY'), st: 'idle', invuln: true, label: 'DIZZY' });
} },
say(['PROF',"Go straight to the car and you're on your own. Signal me from the corner and I'll hold the ferry. One sailing, Dalton. Make it and you earn another two-fifty."]),
{t:'do',f(m){
 const a=m.v.ride;
 m.carSide={x:a.x,y:a.y};

 // Keep both choices available if the player starts beside the car.
 if(Math.hypot(P.x-a.x,P.y-a.y)<44){
  let far=0;
  for(let k=0;k<8;k++){
   const x=a.x+40*Math.cos(k*Math.PI/4);
   const y=a.y+40*Math.sin(k*Math.PI/4);
   const d=Math.hypot(x-P.x,y-P.y);
   if(d>far&&!W.solidPx(x,y)){
    far=d;
    m.carSide={x,y};
   }
  }
 }

 let best=Infinity;
 m.signal={x:W.LOC.carwash.cx,y:W.LOC.carwash.cy};

 // Look southeast toward the jewellery pickup.
 for(let i=0;i<=13;i++){
  for(let j=0;j<=13;j++){
   const tx=Math.floor(a.x/T)+i;
   const ty=Math.floor(a.y/T)+j;
   const x=tx*T+T/2,y=ty*T+T/2;

   if(Math.hypot(x-m.carSide.x,y-m.carSide.y)<260*K||
    W.solidPx(x,y))continue;

   // Prefer an approach that avoids walking through CAR.
   const dx=x-P.x,dy=y-P.y;
   const h=Math.max(0,Math.min(1,
    ((m.carSide.x-P.x)*dx+(m.carSide.y-P.y)*dy)/
    (dx*dx+dy*dy||1)
   ));
   const crosses=Math.hypot(
    P.x+h*dx-m.carSide.x,
    P.y+h*dy-m.carSide.y
   )<45;

   const score=(x-a.x-224*K)**2+(y-a.y-192*K)**2+
    (W.isRoad(tx,ty)?0:150000*K*K)+
    (crosses?300000*K*K:0);

   if(score<best){
    best=score;
    m.signal={x,y};
   }
  }
 }
}},
{t:'pick',key:'m5escape',
 txt:'Go to the car for the streets or signal the ferry from the corner.',
 opts:[
  {
   k:'streets',
   at:m=>P.car===m.v.ride?m.v.ride:m.carSide,
   label:'CAR',
   col:'rgba(255,140,40,1)',
   r:34
  },
  {
   k:'ferry',
   at:m=>m.signal,
   label:'FERRY SIGNAL',
   col:'rgba(111,224,208,1)',
   r:32
  }
 ]},
{ t: 'branch', f: () => S.flags.m5escape === 'ferry',
yes: [
say(['PROF', "There will be a gentleman at the ferry wearing Jamey's coat. He will board with a pillowcase."],
['REMY', "What's in it?"],
['PROF', "A pillow. You have seventy seconds to collect Jamey."]),
{ t: 'go', at: 'jewel@', r: 80, veh: 'ride', keep: ['ride'], time: Math.round(70 * K),
txt: 'Reach Delacroix Jewelers in the getaway car before the diversion starts.' }
],
no: [
{ t: 'go', at: 'jewel@', r: 80, veh: 'ride', keep: ['ride'],
txt: 'Take the car outside and reach Delacroix Jewelers on Crown Street.' }
] },
say(['DIZZY', 'Dalton! Tell me you left it running. It was just sitting there in the window. What was I supposed to do, not take it?']),
{ t: 'do', f: (m) => { m.p.dizzy.st = 'follow'; G.setHeat(2.4); S.maxCops = 3; } },
{ t: 'branch', f: () => S.flags.m5escape === 'ferry',
yes: [
{ t: 'go', at: 'ferryE', r: 85, veh: 'ride', withP: 'dizzy', keep: ['ride'], stop: true, time: Math.round(75 * K),
decoyLanding: true, txt: 'Get Dizzy to the Crown Street ferry. Stop at the landing before the whistle.' },
say(['DIZZY', "Dalton. That fella getting on the ferry's got my coat."],
['REMY', "Wave."],
['DIZZY', "That's a good coat!"]),
{ t: 'do', f: () => {
G.setHeat(0);
G.giveMoney(250);
G.toast('Police followed the decoy  +$250', 4);
} },
say(['VO', 'Three patrol cars went looking for Jamey on the Crossbank. Jamey spent the ride home wondering what was in his pockets.'])
],
no: [
{ t: 'lose', txt: "Get Dizzy into a car, then lose the police. Any Earl's Paint & Body (E on the map) clears heat for $100.", alive: ['dizzy'], withP: 'dizzy' }
] },
{ t: 'go', at: 'social', r: 60, withP: 'dizzy', txt: 'Take Dizzy to the Fontenelli Social Club.' },
say(['SIL', 'Jamey. You robbed a store four blocks from a police station, on a street I collect from.'],
['DIZZY', 'It went fine! Nobody got hurt but a mannequin. And Dalton drove beautiful.'],
['SIL', "Dalton, he's your responsibility now. I'm too old to raise another one."])
] },
River84.mission(G, say),
{ id: 'm6', poster: 'dawn', title: 'The Sunday Paper', blurb: 'Eleven minutes to sunup.', start: 'pelican', glyph: 'C', reward: 2000, time: 5.4,
  steps: [
    say(['CELESTE', "Dalton. Don't go in. Solomon went home early, and there are two men from St. Louis in the count room doing arithmetic."],
        ['CELESTE', "They think he's been skimming the skim. He hasn't. I'd know. But I heard one of them ask the valet which Brougham was his."],
        ['REMY', "He's been driving that car all week."],
        ['CELESTE', "He's been driving a loaner all week. The Brougham came back from the shop Friday. It's in his driveway on the lakefront, and every Sunday at dawn he takes it out for the paper."],
        ['CELESTE', "I told him in June the arithmetic would come for him. When this is over I'm taking him to Biloxi, whether he likes the Gulf or not. Take my car. Go."],
        ['VO', 'It was eleven minutes to sunup.']),
    { t: 'do', f: (m, A) => { A.V('cel', 'coupe', 'pelican@', { tag: "CELESTE'S COUPE", color: '#a84a3a' }); A.V('bomb', 'caddy', 'prof@', { tag: '', color: '#e9e4d6' }); m.v.bomb.locked = "Don't."; A.P('prof', 'civ', 'prof', { look: A.look('PROF'), st: 'idle', invuln: true, label: 'THE PROFESSOR' }); } },
    { t: 'go', at: 'prof', r: 70, veh: 'cel', keep: ['cel', 'bomb'], time: Math.round(80 * K), txt: "Race Celeste's coupe to the Professor's house on the lakefront. Beat the clock." },
    say(['PROF', "Dalton? It is six in the morning. I was only going for the paper."], ['REMY', 'Walk away from the car, Professor. Right now. Slow.']),
    { t: 'do', f: m => {
        const p = m.p.prof, v = m.v.bomb;
        if (v.dead || v.fireT > 0) return G.failMission('The Brougham went up too soon.');
        p.x = P.x + 20; p.y = P.y + 10; G.pushOut(p, 6);
        v.mustEscape = true; v.hp = 0; v.fireT = 1.6;
      } },
    { t: 'until', txt: 'Back away from the Brougham. Now.', f: m => {
        if (m.v.bomb.blastHit) { G.failMission('You were too close to the Brougham.'); return false; }
        return m.v.bomb.dead && m.st.t >= 3.6;
      } },
    say(['PROF', '... I had that car detailed on Friday.'],
        ['PROF', 'St. Louis. Of course. I taught them to count, and they counted me. You have just become very expensive to know, Dalton.'],
        ['VO', 'The Professor closed the Pelican Room that week and took Celeste to Biloxi. The suitcases stopped. And St. Louis started asking Mr. Sil who had tipped him.'])
  ] },
/* ================= CHAPTER THREE : KING CAKE ================= */
{ id: 'm7', poster: 'bayou', title: 'Ti-Boy', blurb: 'A fighter from Last Light.', start: 'gym', glyph: 'D', reward: 500, time: 13, chapter: card('NOVEMBER 1984 \u00b7 THE FAIR CLOSES', 'Chapter Three', 'King Cake'),
steps: [
say(['VO', 'The Fair closed on November eleventh, a hundred million in the hole. On closing night somebody walked out of the Treasures pavilion with the Evangeline: seventy-one carats, on loan from a family that still has not forgiven the city.'],
['VO', "I didn't know anything about that yet. I had a fighter problem."],
['DIZZY', "I'm promoting now. A smoker tonight at the icehouse on Lock Street. My fighter broke his hand on a parking meter. Don't ask."],
['DIZZY', "My cousin's over in Last Light, on Bayou Lanterne \u2014 shrimper's grandson, hits like a boat trailer. Chad. Everybody calls him Ti-Boy. Go get him. And Dalton, he gets carsick, so drive like you got a wedding cake in the back."]),
{ t: 'do', f: (m, A) => {
A.V('pick', 'pickup', 'gym@', { tag: 'THE PICKUP', color: '#b9783a' });
A.P('tiboy', 'civ', { x: W.LOC.camp.x + 10, y: W.LOC.camp.y + 6 }, { look: A.look('TIBOY'), st: 'idle', invuln: true, label: 'TI-BOY' });
A.P('maw', 'civ', { x: W.LOC.camp.x - 40, y: W.LOC.camp.y + 44 }, { look: A.look('MAWMAW'), st: 'idle', invuln: true, label: 'MAW-MAW' });
} },
{ t: 'go', at: 'camp', r: 70, txt: 'Take the pickup over the bridge to the Comeaux camp on Bayou Lanterne. Follow the shell road west.' },
say(['MAWMAW', "You the city boy? He's out back punching a cypress. Chad! Company!"],
['TIBOY', "You're early. Fight's Friday. I been on the boat since Monday, what day you think it is?"],
['REMY', "It's Friday."], ['TIBOY', '...'], ['TIBOY', "Maw-Maw, where's my shoes."]),
{ t: 'do', f: (m) => { m.p.tiboy.st = 'follow'; m.sick = 0; } },
say(['MAWMAW', "Take the good road if you got time. And if he quits talking, you pull over."],
['REMY', "How come?"],
['MAWMAW', "You'll see."]),
say(['TIBOY',"River road past the ferry, we got all day. Four hard hits and I'm done, though. Go by the gym, I can take seven. Just get me there before weigh-in."]),
{t:'do',f(m){
 // Calculate all three forks once, before the first choice.
 // Cache road tests across the six route searches.
 const cols=1+Math.floor(
  Math.max(W.LOC.fence.x,W.LOC.fence.cx)/T
 );
 const rows=1+Math.floor(
  Math.max(W.LOC.camp.y,W.LOC.camp.cy)/T
 );
 const size=cols*rows;
 const roads=new Uint8Array(size);
 const prev=new Int32Array(size);
 const queue=new Int32Array(size);

 const pt=i=>({
  x:(i%cols)*T+T/2,
  y:Math.floor(i/cols)*T+T/2
 });

 function road(i){
  if(!roads[i]){
   const x=i%cols,y=Math.floor(i/cols);
   roads[i]=W.isRoad(x,y)&&
    !W.solidPx(x*T+T/2,y*T+T/2)?1:2;
  }
  return roads[i]===1;
 }

 function path(from,to,dirs){
  const a=W.LOC[from],z=W.LOC[to];
  let root=-1,best=Infinity;
  const ax=Math.floor(a.cx/T);
  const ay=Math.floor(a.cy/T);

  // Find the closest usable tile to the starting kerb.
  for(let y=Math.max(0,ay-5);y<=Math.min(rows-1,ay+5);y++){
   for(let x=Math.max(0,ax-5);x<=Math.min(cols-1,ax+5);x++){
    const i=y*cols+x;
    const d=(x*T+T/2-a.cx)**2+(y*T+T/2-a.cy)**2;
    if(d<best&&road(i)){
     best=d;
     root=i;
    }
   }
  }

  if(root<0)return [];

  prev.fill(-1);
  prev[root]=root;
  let head=0,tail=0,end=root;
  queue[tail++]=root;
  best=Infinity;

  // Direction order breaks ties between equally short road paths.
  while(head<tail){
   const i=queue[head++];
   const x=i%cols,y=Math.floor(i/cols);
   const d=(x*T+T/2-z.cx)**2+(y*T+T/2-z.cy)**2;

   if(d<best){
    best=d;
    end=i;
   }
   if(d<=24*24*K*K)break;

   for(const dir of dirs){
    const j=i+dir;
    if(j<0||j>=size||
     (dir===1&&x===cols-1)||
     (dir===-1&&x===0)||
     prev[j]!==-1||!road(j))continue;

    prev[j]=i;
    queue[tail++]=j;
   }
  }

  const out=[];
  for(let i=end;i!==root;i=prev[i])out.push(pt(i));
  return out.reverse();
 }

 const east=[1,-cols,cols,-1];
 const north=[-cols,1,-1,cols];
 const west=[-1,-cols,cols,1];
 const south=[cols,-1,1,-cols];

 function fork(from,toA,toB,dirA,dirB){
  const a=path(from,toA,dirA);
  const b=path(from,toB,dirB);
  const start=W.LOC[from];

  const far=q=>Math.hypot(
   q.x-start.cx,q.y-start.cy
  )>=224*K;

  // An approach must not trigger the opposite choice first.
  const clear=(q,line,n)=>{
   for(let k=0;k<=n;k++){
    if(Math.hypot(q.x-line[k].x,q.y-line[k].y)<96*K){
     return false;
    }
   }
   return true;
  };

  let later=null;

  // Prefer the first genuine divergence between the routes.
  for(let i=7;i<Math.min(a.length,b.length);i++){
   const u=a[i],v=b[i];

   if(far(u)&&far(v)&&
    Math.hypot(u.x-v.x,u.y-v.y)>=260*K&&
    clear(u,b,i)&&clear(v,a,i)){
    if(i<28)return [u,v];
    later=[u,v];
    break;
   }
  }

  // If the shortest paths share a long initial road, look for
  // an earlier junction with a usable alternative branch.
  const local=(line,dir)=>{
   for(let i=0;i<Math.min(line.length,40);i++){
    const q=line[i];
    const dx=dir===1?1:dir===-1?-1:0;
    const dy=dir===cols?1:dir===-cols?-1:0;
    const x=Math.floor(q.x/T);
    const y=Math.floor(q.y/T);

    for(let n=1;n<=12;n++){
     const xx=x+n*dx,yy=y+n*dy;
     if(xx<0||yy<0||xx>=cols||yy>=rows||
      !road(yy*cols+xx))break;

     const j=i+n,v=pt(yy*cols+xx);

     if(j<line.length&&far(v)&&far(line[j])&&
      Math.hypot(v.x-line[j].x,v.y-line[j].y)>=260*K&&
      clear(v,line,j)&&clear(line[j],line,i)){
      return [line[j],v];
     }
    }
   }
   return null;
  };

  const alt=local(a,dirB[0]);
  if(alt)return alt;

  const rev=local(b,dirA[0]);
  if(rev)return rev.reverse();

  return later||[toA,toB].map(id=>({
   x:W.LOC[id].cx,
   y:W.LOC[id].cy
  }));
 }

 m.roadPicks=fork('camp','ferryE','gym',east,north);

 // Index 0 follows the river road. Index 1 follows the gym.
 m.coldPicks=[
  fork('ferryE','icehouse','snoball',north,west),
  fork('gym','icehouse','snoball',west,south)
 ];
}},
{t:'pick',key:'m7road',withP:'tiboy',
 txt:'Take the river road or race the weigh-in clock past the gym.',
 opts:[
  {
   k:'rough',
   at:m=>m.roadPicks[0],
   label:'RIVER ROAD',
   col:'rgba(255,140,40,1)',
   r:46
  },
  {
   k:'smooth',
   at:m=>m.roadPicks[1],
   label:'GYM ROUTE',
   col:'rgba(111,224,208,1)',
   r:46
  }
 ]},
{ t: 'branch', f: () => S.flags.m7road === 'smooth',
yes: [
{ t: 'go', at: 'gym@', r: 85, withP: 'tiboy', sick: 7, time: Math.round(150 * K),
txt: 'Take the paved route back past the gym before weigh-in. Keep Ti-Boy settled.' },
say(['TIBOY', "That's a nice road."],
['REMY', "You had your eyes shut."],
['TIBOY', "I can tell."])
],
no: [
{ t: 'go', at: 'ferryE@', r: 85, withP: 'tiboy', sick: 4,
txt: 'Take the river road past the Crown Street ferry. Four hard crashes will make Ti-Boy sick.' },
say(['TIBOY', "You know that little white line down the middle of the road?"],
['REMY', "Yeah."],
['TIBOY', "There's two of 'em now."])
] },
say(['TIBOY',"We can head straight to the icehouse if you trust my stomach. Or get me a spearmint sno-ball. One of those and I'm good as new."]),
{t:'pick',key:'m7stop',withP:'tiboy',
 sick:()=>S.flags.m7road==='smooth'?7:4,
 txt:'Head for the icehouse or turn off for a sno-ball.',
 opts:[
  {
   k:'keepgoing',
   at:m=>m.coldPicks[S.flags.m7road==='smooth'?1:0][0],
   label:'ICEHOUSE',
   col:'rgba(255,140,40,1)',
   r:46
  },
  {
   k:'snoball',
   at:m=>m.coldPicks[S.flags.m7road==='smooth'?1:0][1],
   label:'SNO-BALL',
   col:'rgba(111,224,208,1)',
   r:46
  }
 ]},
{ t: 'branch', f: () => S.flags.m7stop === 'snoball',
yes: [
{ t: 'branch', f: () => S.flags.m7road === 'smooth',
yes: [
{ t: 'go', at: 'snoball@', r: 65, withP: 'tiboy', sick: 7, stop: true,
txt: 'Stop at the sno-ball stand with Ti-Boy. Easy on the corners.' }
],
no: [
{ t: 'go', at: 'snoball@', r: 65, withP: 'tiboy', sick: 4, stop: true,
txt: 'Stop at the sno-ball stand with Ti-Boy. Easy on the corners.' }
] },
say(['TIBOY', "Spearmint. Little condensed milk on top."],
['REMY', "Thought you were sick."],
['TIBOY', "I am. Normally I get a large."]),
{ t: 'do', f: (m) => { m.sick = 0; G.toast('Spearmint sno-ball  •  Sickness cleared', 4); } }
],
no: [
say(['TIBOY', "You mind if I roll this window down?"],
['REMY', "I insist."])
] },
{ t: 'branch', f: () => S.flags.m7road === 'smooth',
yes: [
{ t: 'go', at: 'icehouse@', r: 70, withP: 'tiboy', sick: 7, stop: true, time: Math.round(90 * K),
txt: 'Get Ti-Boy to the Lock Street Icehouse before the opening bell. Stop inside the marker.' }
],
no: [
{ t: 'go', at: 'icehouse@', r: 70, withP: 'tiboy', sick: 4, stop: true,
txt: 'Drive Ti-Boy to the Lock Street Icehouse. Go easy: every crash makes him sicker.' }
] },
say(['TIBOY', "That bridge, cher. Twenty years on a boat and never sick once. Put me in a truck and I'm done."], ['DIZZY', "This is him? He's the color of a spearmint snoball."], ['TIBOY', "Give me ten minutes and a cold drink. Then show me who I'm hitting."])
] },
{ id: 'm8', poster: 'smoker', title: 'Smoker on Lock Street', blurb: 'Bare knuckles at the icehouse.', start: 'icehouse', glyph: 'D', reward: 1500, time: 21,
  steps: [
    say(['DIZZY', 'Full house. Half of Faubourg Tambour and every bookie in the parish. The other guy is Anvil Mouton out of Port Vela.'],
        ['TIBOY', "He's big."],
        ['DIZZY', "He's slow. Keep your hands up when he loads the right. When he misses he hangs there like laundry. That's when you hit him."]),
    { t: 'box', o: { name: '"ANVIL" MOUTON', hp: 105, wind: .56, dmg: 12, aggr: 1, rounds: 3, trunks: '#8a2f2f', skin: '#c68b5e' }, failTxt: 'Ti-Boy got put on the floor.' },
    say(['DIZZY', 'I TOLD you! Like a boat trailer!'],
        ['BOUCH', "A good boy. Strong. Clement. My people did the boucherie out past Thibodaux. Me, I make hot sausage out in Press End, and I take an interest in fighters."],
        ['BOUCH', "I'll want him again around Carnival. I'll be in touch about how I want it to go."],
        ['VO', 'Everybody called him Boucherie. He had forty men, a smokehouse, and a habit of sending a sympathy ham before anything had happened to you. I should have paid more attention to the word "how."'])
  ] },
{ id: 'm9', poster: 'kingcake', title: 'King Cake', blurb: 'Somebody always gets the baby.', start: 'social', glyph: 'S', reward: 2500, time: 11,
  steps: [
    card('TWELFTH NIGHT \u00b7 JANUARY 6, 1985', 'King Cake', 'somebody always gets the baby', 'kingcake'),
    say(['SIL', 'The Evangeline. Two months gone, and I finally hear where. The crew that took it brought it to Boucherie to fence. Boucherie tried to pay them in sausage, more or less.'],
        ['SIL', "So their runner, a boy named Felix, grabs the stone back and runs into H\u00e9bert's Bakery on Sidemen Street with Boucherie's people behind him. He comes out the back door with nothing in his hands."],
        ['REMY', 'He hid it in the bakery.'],
        ['SIL', "He hid it in the dough. It's Twelfth Night, Dalton. Miss Odessa baked two hundred king cakes this morning, and one of them's got something in it besides a plastic baby."]),
    { t: 'do', f: (m, A) => { A.V('ride', 'sedan', 'social@', { tag: 'YOUR RIDE', color: '#2f5a44' }); } },
    { t: 'go', at: 'bakery', r: 60, txt: "Take the car outside and drive to H\u00e9bert's Bakery in Faubourg Rosier." },
    say(['ODESSA', "If you're here about that boy, I already told the big fella with the apron: I bake, I don't hide. The van left ten minutes ago for the King's Ward."],
        ['ODESSA', "And you tell my driver the Fat Tuesday order's still on my counter, and so is his job."]),
    { t: 'do', f: (m, A) => { const R = G.gridRoute(W.ROUTES.bakery, { speed: 165 }); const v = A.V('van', 'van', R.pts[0], { tag: 'BAKERY VAN', color: '#e39ab0', ai: 'route', route: R, a: Math.PI }); v.driver = true; v.hp = 150; } },
    { t: 'ram', v: 'van', frac: .45, txt: "Ram the pink bakery van until it stops. Boucherie's men are after it too." },
    { t: 'do', f: (m, A) => { const v = m.v.van;
        // Drop the cakes at the crash, clear of walls and preferably clear of cars.
        for (const [dx, dy] of [[26,26], [-26,26], [26,-26], [-26,-26], [46,0], [-46,0], [0,46], [0,-46]]) {
          const x = v.x + dx, y = v.y + dy;
          if (W.solidPx(x, y) || G.pushOut({ x, y }, P.r)) continue;
          if (!G.nearestVehicle(x, y, 32)) { m.itemAt = { x, y }; break; }
        }
        if (!m.itemAt) m.itemAt = { x: v.x + 26, y: v.y + 26 };
        const s = G.randomRoadNear(7, 10, false) || { x: v.x + 200, y: v.y, dir: 0 }; [[0, 0, 'pistol'], [18, 12, 'pistol'], [-16, 14, 'pistol']].forEach((o, i) => A.P('g' + i, 'goon', { x: s.x + o[0], y: s.y + o[1] }, { wpn: o[2], label: "BOUCHERIE'S MAN", group: 'bou', hostile: true })); } },
    { t: 'kill', g: 'bou', txt: "Boucherie's men are here. Take them all out." },
    { t: 'collect', foot: true, txt: 'Walk to the marker by the van and grab the king cakes.', items: [
        { at: m => m.itemAt, label: 'KING CAKES', line: 'Forty-one king cakes. Purple, green and gold.' }] },
    { t: 'go', at: 'social', txt: 'Take the cakes to Mr. Sil.' },
    say(['SIL', 'Forty-one cakes. Open them.'],
        ['VO', 'We found forty-one plastic babies. We did not find a diamond.'],
        ['SIL', 'Then it went out on a cake that already got delivered. Somebody in this city is going to bite down on seventy-one carats, and I am going to read about it in the paper.'],
        ['VO', 'We ate king cake for a week. Dizzy chipped a tooth on a baby, and for one minute he was the happiest man in Louisiana.'])
  ] },
/* ================= CHAPTER FOUR : FAT TUESDAY ================= */
{ id: 'm10', poster: 'quarter', title: 'Caf\u00e9 au Lait', blurb: 'A detective buys the coffee.', start: 'clotilde', glyph: 'G', reward: 1500, time: 9, chapter: card('CARNIVAL \u00b7 FEBRUARY 1985', 'Chapter Four', 'Fat Tuesday'),
  steps: [
    say(['VO', 'By Carnival I had three problems. St. Louis wanted to know who warned the Professor. Boucherie wanted his stone. And a detective named Luke had started drinking his coffee wherever I drank mine.'],
        ['GUS', "Sit down, Dalton. Clotilde, two caf\u00e9 au lait and whatever he's having. I'm buying, which by my department makes me a radical."],
        ['GUS', "Half my district takes envelopes. I know because they keep offering to cut me in. I don't want your Mr. Sil. He's a symptom. I want the man who took the Evangeline."],
        ['GUS', "Steve, out of Chicago. Never fires a shot he doesn't need, never stays past the score. He's been here three months, so either he wants his stone back or he has one more. You'll hear before I do."],
        ['REMY', 'And if I hear, why would I tell you?'],
        ['GUS', "Because when it all comes down, and it's coming, you'll want one cop in this city who owes you a cup of coffee."],
        ['CLO', "This is neutral ground, baby. Cops and crooks both pay for their own beignets in here. And Dalton, you got sugar on your collar."],
        ['VO', 'He was right about the score. Steve found me that same afternoon.'],
        ['COLE', 'You are the driver. The one who got the bookkeeper out of his driveway, and the one who caught my bakery van. I do not hold grudges. I hire them.'],
        ['COLE', "Castelar Savings holds the Carnival cash from every hotel on Crown Street, and Tuesday it's locked for the holiday. Full vault, one guard. Follow the armored truck today and learn its route. Don't let them make you."]),
    { t: 'do', f: (m, A) => { A.V('ride', 'sedan', 'clotilde@', { tag: 'YOUR RIDE', color: '#565b66' }); const n = W.NODE.dome; const R = G.gridRoute(W.ROUTES.armored, { speed: 108, polite: true }); A.V('arm', 'armored', { x: n.x - T / 2, y: n.y + T / 2 }, { tag: 'ARMORED TRUCK', route: R, a: 0 }); } },
    { t: 'go', at: W.NODE.dome, r: 150, txt: 'Take the car outside. The armored truck is parked behind the Pelican Dome. Drive there.' },
    { t: 'do', f: (m) => { m.v.arm.ai = 'route'; m.v.arm.driver = true; } },
    { t: 'tail', v: 'arm', near: 92, far: 470, txt: 'Follow the armored truck to the bank. Not too close, not too far.' },
    { t: 'go', at: 'wbdock', r: 60, txt: 'Cross the river to Belle Rive Iron Works on the Crossbank. Take the Crown Street ferry or the Harbor Gate Bridge.' },
    say(['COLE', 'Four stops, eleven minutes, two guards who like their coffee. Good. Tuesday, you drive. Once that bell rings, you are the only man in this city I need.'])
  ] },
{ id: 'm11', poster: 'parade', title: 'Fat Tuesday', blurb: 'The score, on Mardi Gras day.', start: 'fair', glyph: 'C', reward: 8000, time: 10.5, parade: true,
  steps: [
    card('MARDI GRAS \u00b7 FEBRUARY 19, 1985', 'Fat Tuesday', 'throw me something, mister', 'parade'),
    say(['VO', 'Mardi Gras morning. The first krewe was already rolling, the second was lining up, and there were a million people between me and anywhere I needed to be.'],
        ['COLE', "You're late. You have blood on your collar and a trombone case. I am not going to ask."],
        ['REMY', "It's Mardi Gras. Everybody's got something on their collar."],
        ['COLE', 'Fine. Three of us go in. You stay with the car. If you see a patrolman, honk twice. If you see Luke, leave without us.']),
    { t: 'do', f: (m, A) => { A.V('get', 'coupe', 'fair@', { tag: 'GETAWAY CAR', color: '#1f2a33' }); if (S.wpn.pistol < 24) S.wpn.pistol = 24; } },
    { t: 'enter', v: 'get', txt: 'Get in the getaway car.' },
    { t: 'go', at: 'bank@', veh: 'get', keep: ['get'], stop: true, r: 50, txt: 'Drive the crew to Castelar Savings. Park at the side door, off Crown Street.' },
    { t: 'wait', s: 7, park: 'bank@', r: 50, veh: 'get', keep: ['get'], txt: 'Stay in the car and wait for the crew.', f: (m) => { if (!m.rang && m.st.t > 4) { m.rang = true; G.util.sfx('bell'); G.util.sfx('glass'); G.toast('The alarm.'); } } },
    say(['COLE', 'Drive. Do not look at the bag. Do not look at me.']),
    { t: 'do', f: () => { G.setHeat(3.4); S.maxCops = 3; } },
    { t: 'go', at: 'wharf', veh: 'get', keep: ['get'], r: 80, txt: 'Drive the crew to the Lafourche Street wharf. Crown Street is closed for the parade. Take the back streets.' },
    { t: 'lose', keep: ['get'], txt: "The boat won't load with police watching. Lose every fleur of heat first." },
    say(['COLE', "Eleven minutes. I've worked with drivers in six cities. None of them could find a street in this town with a map."],
        ['REMY', "There's no map. You just have to know who got shot on which corner."],
        ['COLE', 'Your end is in the bag. I am gone by tonight. And Dalton: somebody on Factors Street waved Luke the wrong way for us. Big fella, beard and sunglasses, built like a truck. Friend of yours?'],
        ['VO', 'He was. To explain Ti-Boy, and the blood, and the trombone case, I have to back up nineteen hours.'],
        ['VO', "I never did get that case to Mr. Sil. Monday there was Ti-Boy. Tuesday there was a bank. By Wednesday I'd carried it so long I wanted to know what it was worth to me."])
  ] },
/* ================= CHAPTER FIVE : THE MONDAY BEFORE (out of order, on purpose) ================= */
{ id: 'm12', poster: 'trombone', title: 'The Trombone Case', blurb: 'What you carry weighs double.', start: 'social', glyph: 'S', reward: 2500, time: 15, chapter: card('THE MONDAY BEFORE \u00b7 NINETEEN HOURS EARLIER', 'Chapter Five', 'The Trombone Case'),
  steps: [
    say(['SIL', 'St. Louis is sending a man down Wednesday to look at my books. My real books. Which a nephew of mine was keeping, until he decided to hold them for a raise.'],
        ['SIL', "He's in an apartment on All Saints Avenue with two of his little friends. The ledger is in his trombone case. He don't play the trombone. Go with Peter and get it. You'll call him Deacon. Everybody does."],
        ['DEACON', 'Peter. Everybody says Deacon. I did play the trombone, thirty years, so I take this personal.']),
    { t: 'do', f: (m, A) => { A.V('eldo', 'caddy', 'social@', { tag: "DEACON'S BROUGHAM", color: '#5a3d52' }); A.P('deacon', 'civ', 'social', { look: A.look('DEACON'), st: 'follow', invuln: true, label: 'DEACON' }); if (S.wpn.pistol < 18) S.wpn.pistol = 18;
        const p = W.LOC.apts; [[-34, 6, 'pistol'], [0, -4, 'pistol'], [36, 6, 'shotgun']].forEach((o, i) => A.P('n' + i, 'goon', { x: p.x + o[0], y: p.y + o[1] }, { wpn: o[2], guard: 140, label: i === 1 ? 'THE NEPHEW' : "NEPHEW'S FRIEND", group: 'neph' })); } },
    { t: 'go', at: 'apts@', r: 100, withP: 'deacon', txt: 'Drive Deacon to the Rosier Arms in Faubourg Rosier.' },
    say(['DEACON', 'You ever notice a po-boy shop asks you "dressed?" like it\'s a personal question?'],
        ['REMY', "Lettuce, tomato, pickle, mayo. It's not complicated."],
        ['DEACON', "It's philosophy. A man who orders it undressed is telling you he don't trust nothing he can't see. I won't work with a man like that."],
        ['REMY', 'How do I order?'],
        ['DEACON', 'Dressed, extra pickle. I asked around before I got in the car.']),
    { t: 'kill', g: 'neph', txt: 'Take down the nephew and his two friends.' },
    { t: 'collect', txt: 'Pick up the trombone case at the door of the Rosier Arms.', items: [{ at: 'apts', label: 'TROMBONE CASE' }] },
    say(['DEACON', "Don't open it."], ['REMY', "I wasn't going to."],
        ['DEACON', 'You were looking at the latches. My grandmother used to say: what you carry for another man weighs double once you know what it is.'],
        ['DEACON', 'Now look at my back seat. That boy bled like he was paid by the pint. We cannot drive through Carnival traffic like this. Suds-N-Shine, Shell Ridge. And Dalton, not one policeman.']),
    { t: 'do', f: () => { G.setHeat(0); } },
    { t: 'go', at: 'carwash@', r: 60, veh: 'eldo', keep: ['eldo'], clean: true, stop: true, time: Math.round(170 * K), txt: 'Drive the Brougham to Suds-N-Shine in Shell Ridge before time runs out. Any police heat fails it.' },
    say(['EARL', "Deacon. I don't see nothing, I don't smell nothing, and it's forty dollars."],
        ['DEACON', "Take the case to Mr. Sil tonight. Me, I'm going to hear some music. Thirty years I marched the night before Mardi Gras and never once got to stand still and listen."],
        ['VO', 'I meant to take it straight to Mr. Sil. Then Dizzy called about Ti-Boy.'])
  ] },
{ id: 'm13', poster: 'river', title: 'When He Folds His Arms', blurb: 'Boucherie wants it to go a certain way.', start: 'icehouse', glyph: 'T', reward: 3000, time: 22,
  steps: [
    say(['DIZZY', "Dalton, thank God. Boucherie's here. He's got forty thousand on the other guy, and he says when he folds his arms, Ti-Boy sits down."],
        ['BOUCH', "I told you in November I'd say how. This is how. I fold my arms, he sits down, he stays down. And you, driver, you owe me a stone. Tonight everybody pays a little."],
        ['TIBOY', "Maw-Maw's in the second row, Dalton. She took the bus from Last Light. She never seen me fight."]),
    { t: 'box', o: { name: '"SUGAR" DESHOTEL', hp: 115, wind: .47, dmg: 13, aggr: 1.2, heavyP: .3, startRound: 3, rounds: 3, trunks: '#2f6b4f', skin: '#9c6a43', askRound: 4, askTitle: 'Boucherie folds his arms', askText: 'There it is, from the back of the room. Maw-Maw is in the second row with her rosary.', askOpts: [{ k: 'fight', label: 'Fight on', sub: 'Ti-Boy does not sit down for anybody.' }, { k: 'dive', label: 'Take the dive', sub: 'He goes down, everybody gets paid, nobody gets hurt tonight.' }] }, failTxt: 'Ti-Boy got knocked out for real. Boucherie collects. You get nothing.' },
    { t: 'branch', f: m => m.res && m.res.threw, yes: [
        say(['TIBOY', "I never laid down for nothing before. It don't feel like I thought."],
            ['BOUCH', "Smart boy. Smart driver. That squares the fight. It don't square my stone."],
            ['TIBOY', 'I owe you one anyway, Dalton. For standing next to me while I did it. Whatever you need, you say so.'],
            ['REMY', 'Tomorrow morning, on Factors Street. A detective in a brown Marquette is going to ask you which way a car went. Be wrong.'],
            ['VO', "I drove him to the ferry myself. His cousin was meeting him on the Couronne Point side with a truck. When I got back, one of Boucherie's men was waiting at my car to discuss the stone. That's the blood on the collar. It wasn't mine."]),
        { t: 'do', f: () => { S.flags.threw = true; } }
      ], no: [
        say(['DIZZY', 'He didn\'t go down. Dalton. He DID NOT GO DOWN. We need to not be here.'],
            ['DIZZY', "I got Maw-Maw. She's already in my coupe telling me I drive too fast, and I ain't started it yet."]),
        { t: 'do', f: (m, A) => { S.flags.threw = false; A.V('pick', 'pickup', 'icehouse@', { tag: 'THE PICKUP', color: '#b9783a' }); A.P('tiboy', 'civ', 'icehouse', { look: A.look('TIBOY'), st: 'follow', invuln: true, label: 'TI-BOY' }); S.noFerry = true;
            for (let i = 0; i < 2; i++) { const s = G.randomRoadNear(7 + i * 3, 11 + i * 3, false); if (s) { const v = A.V('bc' + i, 'sedan', { x: s.x, y: s.y }, { color: '#4a1f1f', tag: "BOUCHERIE'S MEN", ai: 'chase', a: s.dir * Math.PI / 2 }); v.driver = true; } } } },
        { t: 'go', at: 'ferryE', r: 44, withP: 'tiboy', txt: "Take the pickup and get Ti-Boy to the Crown Street ferry landing. Boucherie's cars are chasing." },
        say(['TIBOY', "Forty thousand he lost, him. On me! Maw-Maw's gonna light a candle, and then she's gonna kill me."],
            ['TIBOY', 'I owe you, Dalton. You need a truck moved, a door held, anything, you say so.'],
            ['REMY', 'Tomorrow morning, on Factors Street. A detective in a brown Marquette is going to ask you which way a car went. Be wrong.'],
            ['TIBOY', "That's all? Cher, I been giving bad directions my whole life."],
            ['VO', "I put him on the last boat. His cousin had a truck waiting on the Couronne Point side. I walked back to my car and one of Boucherie's men was leaning on it. That's the blood on the collar. It wasn't mine."])
      ] }
  ] },
/* ================= EPILOGUE ================= */
{ id: 'm14', poster: 'wake', title: 'Ash Wednesday', blurb: 'Everybody pays a little.', start: 'clotilde', glyph: '\u2020', reward: 0, time: 5.7, chapter: card('ASH WEDNESDAY \u00b7 5:40 A.M.', "Clotilde's All-Nite", 'everybody pays a little', 'wake'),
  steps: [
    say(['TOOKIE', 'Nobody move! Hands where... Jolene, which pocket did I put the speech in?'],
        ['CLO', 'Tookie Robichaux, I changed your diapers. Put that thing down before you shoot my pie case.'],
        ['JOLENE', 'Forget the register, Tookie. Nobody holds a trombone that tight. Get the case.'],
        ['REMY', "Kid. You don't want this case. There's a line of men in this city who'd kill me for what I'm carrying, or what they think I'm carrying. The front of that line is parked outside."],
        ['TOOKIE', "...Is that Mr. Clement? Jolene, that's Mr. Clement. I owe him for a ham."], ['REMY', 'Look out the window.'],
        ['CLO', "Under the pie case, baby. My late husband's. Mind the glass, and mind my sugar jar."]),
    { t: 'do', f: (m, A) => { S.wpn.shotgun = S.flags.m14Ammo ? Math.max(S.wpn.shotgun, 12) : S.wpn.shotgun + 12;
        S.flags.m14Ammo = true; S.wpn.pistol = Math.max(S.wpn.pistol, 30); S.cur = 'shotgun'; G.player.hp = 100; S.noHeat = true; const p = W.LOC.clotilde;
        [[-70, -70, 'pistol', "BOUCHERIE'S MAN"], [-96, -30, 'shotgun', "BOUCHERIE'S MAN"], [-84, 40, 'pistol', "BOUCHERIE'S MAN"], [-60, 96, 'pistol', 'ST. LOUIS'], [-110, 84, 'smg', 'ST. LOUIS'], [-130, -84, 'pistol', 'BOUCHERIE']].forEach((o, i) => { const e = A.P('e' + i, 'goon', { x: p.x + o[0], y: p.y + o[1] }, { wpn: o[2], label: o[3], group: 'final', hostile: true, hp: o[3] === 'BOUCHERIE' ? 160 : 70 }); if (o[3] === 'BOUCHERIE') e.look = A.look('BOUCH'); }); } },
    { t: 'kill', g: 'final', txt: "Use the shotgun. Clear all six men off the street outside Clotilde's." },
    { t: 'do', f: () => { S.noHeat = false; G.setHeat(0); } },
    say(['GUS', "I heard it from two blocks off. Six men down on Vespers Street and it isn't even light out. Happy Lent, Dalton."],
        ['GUS', "Steve is gone and the money's gone. What I have is you and that case, and I can guess what a bookkeeper's nephew kept in it. Hand me Sil's ledger, testify, and live somewhere with no humidity."],
        ['SIL', "Or you walk it across the street to me, like you were told. By Friday you're running everything from the Cut to Press End. St. Louis will need a new friend down here, and as far as they hear it, Boucherie shot their boys."],
        ['CLO', "Or you could finish your coffee, baby. First ferry's at six. Take your little something extra and go."]),
    { t: 'sayf', f: () => (G.S.stats.hurt || 0) >= 10 ? [['GUS', 'One more thing before you choose. I keep a list of the people who got hurt this year standing near you. Bystanders. It runs two pages, Dalton. Whatever you pick, pick it knowing I have that list.']] : [['GUS', "One more thing. All year I looked for a bystander you'd hurt, so I could quit liking you. Came up short. That's rarer than a diamond in this town."]] },
    { t: 'choice', key: 'ending', title: 'The trombone case', text: 'A detective, a boss, and a woman holding a paper bag are all looking at you.', opts: [
        { k: 'witness', label: 'Hand it to Luke', sub: 'Testify. Disappear. Live a long time as nobody.' },
        { k: 'boss', label: 'Carry it to Mr. Sil', sub: 'Take the corner table. Become the man they come to see.' },
        { k: 'ferry', label: "Leave it on the counter", sub: "Take Clotilde's paper bag and the six o'clock ferry." }] },
    { t: 'branch', f: () => S.flags.ending === 'witness', yes: [
        say(['VO', 'I gave it to him. Mr. Sil got nine years. St. Louis lost interest in New Crescent. Luke made captain, and the department hated him for it.'],
            ['VO', "They put me in a town with one stoplight and a grocery that never heard of chicory. I'm a cab driver's boy who drives a school bus. Every Monday I make red beans, and every Monday they come out wrong."]),
        { t: 'sayf', f: () => G.endLines('witness') },
        { t: 'do', f: () => G.giveMoney(5000) }, card('ENDING ONE OF THREE', 'The Witness', 'somewhere with no humidity', 'bayou')
      ], no: [{ t: 'branch', f: () => S.flags.ending === 'boss', yes: [
        say(['VO', 'I walked it across the street. By summer I had the corner table at the social club and a man who started my car for me every morning.'],
            ['VO', "Mr. Sil retired to Bay St. Louis. Dizzy lasted until August. I still take an envelope from the bar, the snoball stand and the barber. I send a boy. He's quick. He has his daddy's eyes."]),
        { t: 'sayf', f: () => G.endLines('boss') },
        { t: 'do', f: () => G.giveMoney(25000) }, card('ENDING TWO OF THREE', 'The Corner Table', 'a nice quiet year', 'quarter')
      ], no: [
        say(['VO', 'I left the case on the counter between the sugar and the napkins, for whichever of them wanted it more. They were still arguing when I reached the door.'],
            ['CLO', "Here. For the boat. Don't open it till you're on the water."]),
        { t: 'do', f: () => { S.noFerry = true; } },
        { t: 'go', at: 'ferryE', r: 44, txt: 'Walk to the ferry landing at the foot of Crown Street.' },
        say(['VO', 'A bag of beignets, still hot. Under the beignets, wrapped in wax paper: seventy-one carats. Miss Odessa is her sister. Clotilde had been keeping the Evangeline in the sugar jar since Twelfth Night.'],
            ['VO', 'Lagniappe. A little something extra. And the ferry was free. Gumbo ran for the front of the boat like she had bought the ticket, and slid the last six feet of deck on her chin. Oops, girl.']),
        { t: 'sayf', f: () => G.endLines('ferry') },
        { t: 'do', f: () => G.giveMoney(71000) }, card('ENDING THREE OF THREE', "The Six O'Clock Ferry", 'lagniappe', 'river')
      ] }] },
    card('RAP SHEET: NEUTRAL GROUND', 'End of Act One', 'that was the first year', 'title'),
    card('ACT TWO \u00b7 AUGUST 1985 \u00b7 SIX MONTHS LATER', 'Hurricane Season', "somebody is asking for you at Clotilde's", 'quarter')
  ] }
];
})();
