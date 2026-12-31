/* NEUTRAL GROUND — extra.js : cab passengers, ending variants and Celeste's last lines. Drafted by ChatGPT to our brief, checked against the period notes. */
(function () {
var G = window.G = window.G || {};
var F = [
["You take tired nurses? I'm practically asleep.","Twelve hours at the hospital, and the vending machine ate my last quarter.","Keep the change. You've got a softer ride than an ambulance."],
["Mind if I bring this cardboard box?","Twenty years designing oil platforms, and my whole career fits in this box.","Expense account's closed. This one's on me."],
["I've got cash. Unlike my employer.","My Fair paycheck bounced. Apparently the future of Louisiana is overdrawn.","Count it. I've learned to."],
["Easy on the brakes. I've got a trumpet back here.","Played a wedding Saturday and a funeral Sunday. Half the same songs.","Buy yourself something that doesn't come in a paper cup."],
["Help me with these groceries, sweetheart.","My grandson says my gumbo needs less salt. He can cook his own disappointment.","Here. Don't tell your mother I let you keep it."],
["We're the couple with the completely useless road map.","My husband thought the King's Ward was shaped like a square.","Thank you. We're finally starting to understand this city."],
["If you smell onions, that's me.","I cook on a riverboat. People pay good money to eat what my mama made for free.","Get yourself a proper supper."],
["Good evening. May I put my cooler in the trunk?","My family lives in New Crescent East. Shrimp prices are worse than last season.","Thank you, my friend. Drive carefully."],
["Evening, son. Is that seat belt working?","Sunday attendance improves considerably when the Levee Hounds play out of town.","A little extra. Consider it entirely unofficial."],
["Nothing personal, but I prefer paying in cash.","Half my customers think the Levee Hounds owe them money. The Levee Hounds don't know them.","Exact change. I didn't get where I am by rounding up."],
["Please tell me you've got air conditioning.","My daughter's debut costs more than my first house. Nobody warned me about flowers.","At least somebody's bill came in under budget."],
["First decent seat I've had in six weeks.","You spend two months at sea and suddenly a house that doesn't move seems luxurious.","Keep it. I've still got my sea pay."],
["I've been standing since five this morning.","Working the ferry teaches you how many people cross a river without looking at it.","See you on the water sometime."],
["Don't worry about the grease. It washes out.","I've fixed cars in Last Light since I was sixteen. Water gets into everything.","Your front wheel sounds funny. Get that looked at."],
["That's a nice cab. You own it?","Bought a house in Laforge. Now the mortgage is the only thing working overtime.","Next payday, I'll be more generous."],
["Watch that hole. I know that hole personally.","I patch streets for the city. We filled that one twice before lunch.","Put this toward your suspension."],
["You follow football? Don't answer if you don't.","I've cut hair through eighteen Levee Hounds seasons. Never once sold a playoff haircut.","Come see me when that hair gets away from you."],
["I beg your pardon. These choir robes are enormous.","Our church organ has three bad notes. The congregation thinks it's my playing.","Thank you kindly. I'll remember you Sunday."],
["I've got a drum. It won't make any trouble.","At a funeral, you play for the family going out and for the living coming back.","Much obliged. My feet appreciate you."],
["Sorry about the shoes. Been dancing all afternoon.","My uncle taught me to second-line before he taught me to cross the street.","That's for not making me walk another block."],
["Just finished making forty beds.","Fair visitors leave towels all over the floor. At least Texans leave tips.","People ought to tip people who work."],
["Can I put this sewing basket beside me?","I started Carnival costumes in September. My husband hasn't seen the dining table.","Don't spend it all on beads."],
["I'm off duty. I promise that's only soda.","A lieutenant drinks at my bar for free. Funny how the inspections stopped.","You didn't hear that from me."],
["Would you mind turning the radio down a little?","My son moved to Houston for work. His room's still exactly how he left it.","Thank you for the company."]
];
G.FARES = F.map(function (a) { return { hail: a[0], chat: a[1], tip: a[2] }; });
/* 1993 overrides for fares whose chat line framed the 1984 Fair or an oil-bust layoff as
 * breaking news; same sparse index->text idea as flavor.js's O93. Picked at use in main.js. */
var FARE_O93 = {
  1: "Twenty years designing oil platforms. They still can't decide if they're hiring or firing out there.",
  2: "My casino boat paycheck bounced. Apparently the house always wins, even against payroll.",
  20: "Casino visitors leave towels all over the floor. At least Texans leave tips."
};
G.FARES93 = G.FARES.map(function (f, i) { return FARE_O93[i] != null ? { hail: f.hail, chat: FARE_O93[i], tip: f.tip } : f; });
G.ENDX = {
  witness_clean: "I told them everything I knew. For once, the people paying for what I did were the people who had asked me to do it. Nobody ever answered for the Evangeline. The file closed unsolved, and I let it stay that way.",
  witness_dirty: "They called me a cooperating witness. I could name every man I worked for, but not every innocent person I hurt. That distinction never sat right with me. The Evangeline stayed unsolved too, filed in with everybody I couldn't name.",
  boss_clean: "I took Sil's chair and made myself a few rules. Nobody had to get hurt unless there was no other way. Every year, it got easier to find no other way. A man came by my new corner table swearing he knew who had seventy-one carats to move. I told him I run king cakes now, not diamonds, and sent him on his way.",
  boss_dirty: "People started calling me Mister Dalton. I knew what that meant. I'd heard the same respect in men's voices when they were afraid of Sil. A man found my new corner table and swore he knew who had the Evangeline. I didn't tell him no.",
  ferry_fought: "Ti-Boy kept his pride, and I kept my promise. Crossing that river, I thought maybe I'd done one thing right without somebody having to pay for it.",
  ferry_dove: "I had a diamond in my pocket and Ti-Boy's shame on my conscience. The river was wide enough to get me out of town, but not nearly wide enough for that."
};
G.CEL = [
  "Clotilde told me you'd be on this boat. I asked her which morning. She said that depended on how long it took you to come to your senses.",
  "I see you've got Sil's table now. I'll sing for you, Dalton, but don't mistake that for applause.",
  "Dear Dalton, the trouble with telling the truth is that people expect you to keep doing it. I hope you will. Biloxi's treating me well. Love, Celeste."
];
})();
/* place names for text that lives in core.js and audio.js */
(function () {
var C = window.G && window.G.CARNAME; if (C) { C.cop = 'N.C.P.D. Cruiser'; C.caddy = 'Montbrun Brougham'; }
try { AudioSys.stations.forEach(function (s) { s.genre = String(s.genre).replace('New Orleans', 'New Crescent'); }); } catch (e) {}
})();
