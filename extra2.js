/* NEUTRAL GROUND — extra2.js : radio news, Dalton's reflections, the St. Louis messages, street talk by chapter, DJ lines, Gumbo.
   Drafted by ChatGPT to our brief, checked against the period notes. */
(function () {
var G = window.G = window.G || {};
G.X2 = {
radio_news: {
1: "Three merchants report demands for cash. At the World's Fair, visitors are lining up to see the 71-carat Evangeline diamond.",
2: "A cigarette delivery truck bound for the Fair is missing. Officials decline to disclose what it costs to insure the Evangeline diamond.",
3: "Police investigate gunfire at a neighborhood pool hall. A schoolchild visiting the Evangeline exhibit asked why nobody could touch it.",
4: "Motorists report a late-night chase near the West Jetty. Despite disappointing Fair attendance, the Evangeline exhibit continues to draw lines.",
5: "A Crown Street jewelry robbery ends in a police pursuit. A visitor claims to have found a guard asleep near the Fair's Evangeline exhibit.",
6: "A man survives a lakefront car bombing. With the Fair nearing its close, officials say the Evangeline diamond remains securely on display.",
7: "The World's Fair closes with an estimated hundred million dollars in debt. Authorities confirm the Evangeline diamond is missing.",
8: "Authorities are investigating reports of an unlicensed prizefight at a Lock Street icehouse. No participants have come forward.",
9: "A bakery truck pursuit interrupts Twelfth Night festivities. Police report recovering forty-one king cakes and little else.",
10: "An armored truck crew reports suspicious activity along its route. Meanwhile, the investigation into police corruption continues.",
11: "A downtown bank vault has been robbed during Mardi Gras. Police say parade traffic complicated their response.",
12: "In Monday's news, a missing trombone case has reportedly been recovered. Its owner has declined to discuss the matter.",
13: "Unusually heavy wagering has been reported on a local prizefight. Authorities appear reluctant to discuss who collected.",
14: "Gunfire outside an all-night cafe interrupts Ash Wednesday preparations. Police have released few details." },
reflections: {
1: "All I ever wanted was cab number nine with my name on the title. Sil's errands paid better than fares. I figured I'd be my own boss by Christmas.",
2: "When the Pelican Room closed, I had enough money for a down payment on number nine. Trouble was, I'd started owing things that money couldn't settle.",
3: "Forty-one king cakes and nothing to show for it. Daddy would have laughed. Somewhere along the way, buying that cab had stopped being enough.",
4: "There was more money in that vault than number nine could earn in a lifetime. Funny thing was, I couldn't remember the last honest fare I'd enjoyed.",
5: "That Monday night, I sat behind the wheel of number nine. I'd spent nine months trying to buy a cab and somehow managed to sell myself." },
stlouis: [
"Good evening, Mr. Dalton. I'm calling from St. Louis on behalf of some mutual acquaintances. We appreciate your discretion. Enjoy your evening.",
"Mr. Dalton, thank you for your recent assistance. Our records are quite particular, and yours have been satisfactory. Please continue as before.",
"Good evening. We've received some rather disappointing figures from Louisiana. Naturally, we'd prefer not to trouble Mr. Sil with small discrepancies.",
"Mr. Dalton, we've taken the liberty of learning a little more about your circumstances. Your father sounds like a very respectable man.",
"Good evening, Dalton. We understand you have several decisions ahead of you. Our office will be open Ash Wednesday. We look forward to hearing which." ],
street: {
ch1: ["Fifteen dollars to get into the Fair. That's before lunch.", "That diamond's worth more than my whole neighborhood.", "It's May and I'm already tired of sweating.", "Somebody stole a whole truck of cigarettes?", "I heard three shots. My husband insists it was four.", "The King's Ward smells especially expensive today.", "They paved around that pothole.", "Houston can keep its oil people. I'll miss the jobs."],
ch2: ["Somebody ought to tell August it's practically October.", "That jewelry store had insurance, I hope.", "A car bomb? Whatever happened to a fistfight?", "The Pelican Room looks awfully dark tonight.", "My brother's company is moving to Houston.", "Another year of explaining the Levee Hounds to my children.", "They say the Fair's losing money by the minute.", "An honest policeman must have a lonely lunch break."],
ch3: ["The Ferris wheel looks sad sitting still.", "A hundred million dollars. Who gets that bill?", "Imagine losing a diamond that size.", "My cousin went to that fight on Lock Street.", "At least the Fair left us something to argue about.", "I got the baby. Apparently I owe everybody cake.", "Forty-one king cakes? What a terrible waste.", "Carnival already? I just paid for Christmas."],
ch4: ["I took my good shoes off three blocks ago.", "Don't stand there unless you want beads in your coffee.", "Who robs a bank on a bank holiday?", "The police couldn't get through the parade either.", "My daughter's been saving pennies for that costume.", "I've got glitter in places I can't explain.", "The ferry's running. That's more than the traffic.", "Every year I swear I'm staying home next year."],
ch5: ["Somebody was asking about an old trombone case.", "I wouldn't put a nickel on that fight.", "Clotilde's coffee could wake the dead.", "I saw police outside the cafe.", "Mr. Sil hasn't been around much lately.", "Yesterday was feathers. Today it's ashes.", "The street sweepers deserve their own parade.", "Somebody should check on that boy from West Landing."] },
dj: {
rock: ["The Gator 101. Rock and roll from the high side of New Crescent.", "The Gator 101. Turn it up until the guy in the next car knows the chorus.", "This power ballad goes out to everybody whose girlfriend kept the good cassette deck.", "Tonight's music is brought to you by Rattletrap Radiators. Overheating is our business.", "You're listening to the Gator. Big guitars, bigger hair, absolutely no apologies.", "If your dashboard's vibrating, that's either this next record or your motor mounts.", "For everybody working the graveyard shift, here's four minutes of pretending you own the place.", "Requests are open. Keep it brief. We've only got one telephone line that works.", "It's midnight on the Gator. Your neighbors have had plenty of time to learn the words.",
  "That guitar solo ran four minutes longer than the song needed. We wouldn't cut a second of it.",
  "The Gator 101, proudly powered by hairspray fumes and a transformer that should've retired years ago.",
  "This next one's got a key change so big the drummer needed a warning.",
  "Somebody's leather jacket is melting in this heat and they will not take it off. Respect.",
  "If you're cruising the lakefront with the windows down, this is your song, your night, your gas money problem.",
  "Sponsor break: Delacroix Amp Repair. They'll fix your Marshall stack or die trying, mostly the former.",
  "That bass solo cleared the room at the show last week. We're playing it anyway. Art demands sacrifice.",
  "The Hounds lost again, so here's forty watts of pure consolation.",
  "This drummer's been through three kits and two marriages. The kits lasted longer.",
  "If the chorus doesn't make you want to flip your visor down, you're listening wrong.",
  "Tonight's dedication: to every garage band that practiced till the cops showed up, twice.",
  "That's a double-necked guitar. Yes, he can actually play both necks. No, we don't know why he needs to.",
  "The Gator's broadcast tower got struck by lightning last spring. We consider it a style choice now.",
  "Somebody's Camaro just backfired in time with the snare hit. We're calling that a collaboration.",
  "This next track's got a guitar tone that could strip paint off the Harbor Gate Bridge.",
  "For every roadie who's ever loaded an amp up three flights of stairs for forty dollars cash.",
  "The lead singer lost his voice last tour. Gained a rasp that sold twice as many tickets. Business is business.",
  "That power ballad's got more key changes than the Fair's got excuses for losing money.",
  "Sponsor time: Tremaine Street Leather. Jackets, vests, and the smell of commitment.",
  "This one's for everybody still arguing about which album was better. You're both wrong, it's this one.",
  "The Gator 101 does not do slow news days. We do loud ones, exclusively.",
  "That cymbal crash woke up half of Chicory Bend. We regret nothing.",
  "If your engine's knocking along with this riff, that's not rhythm, that's a mechanic bill.",
  "This band broke up twice and got back together for the money both times. We salute the honesty.",
  "The Gator thanks whoever keeps stealing our parking lot sign. We've got twelve more.",
  "That solo's been building for three minutes straight. It's not showing off. It's a lifestyle.",
  "Somebody brought a lighter to a car radio concert. We appreciate the energy, if not the logic.",
  "This next record's loud enough to replace your car alarm. Consider it a public service.",
  "The Gator 101: where the hair's big, the amps are bigger, and the apologies are nonexistent."],
elec: ["The river's up, the dollar's down, and you're listening to Electric Boulevard, New Crescent.", "Electric Boulevard. Drum machines, synthesizers and nothing your father understands.", "Put a fresh cassette in the deck. We're going twelve inches deep into the good stuff.", "Tonight's mix is sponsored by Neon Needle Records. Bring cash and know your alphabet.", "That bass line was made by a machine. The gentleman dancing to it was not.", "From the East to the Crossbank, you're riding Electric Boulevard.", "If you're calling from a pay phone, save your quarter. We're getting to the requests.", "The temperature's ridiculous, the rhythm's electronic, and the night is still young.", "For all you breakers practicing on cardboard, stay loose. Concrete doesn't forgive.",
  "That vocoder's doing more emotional work than most of these lyrics, and that's saying something.",
  "Electric Boulevard thanks the roller rink for letting us broadcast from the snack bar again.",
  "This beat was built on a drum machine the size of a suitcase and twice as temperamental.",
  "Somebody's doing the robot in the parking lot. We cannot confirm it's intentional.",
  "Sponsor break: Crossbank Cassette Exchange. Trade two scratched tapes for one slightly less scratched.",
  "This mix is twelve inches of vinyl and roughly four hundred dollars of drum machine debt.",
  "The breakers are out on cardboard again. Concrete's undefeated, but they keep trying anyway.",
  "That's a sampled handclap. No human hands were involved, or harmed, in this recording.",
  "Electric Boulevard, broadcasting on pure electricity and whatever's left of the DJ's nerves.",
  "This next track's got a bassline deep enough to rattle the roller rink's disco ball loose.",
  "Somebody's boom box just outcompeted our studio monitors. We're not mad, we're impressed.",
  "The drum machine doesn't take breaks, doesn't call in sick, and never once asks for a raise.",
  "This one's for everybody still arguing cassette versus eight-track. The future already decided, folks.",
  "Electric Boulevard's DJ booth is a converted phone booth. We've made our peace with it.",
  "That synth stab hit so clean it startled the DJ, and the DJ programmed it.",
  "From the Crossbank to the Crown Street underpass, this groove doesn't care where you're from.",
  "This next twelve-inch cost more to press than most folks' rent. The groove justifies it, mostly.",
  "Somebody requested a ballad. Electric Boulevard does not carry ballads. Try the Quiet Storm.",
  "That drum machine pattern's been looping since nine o'clock and nobody's complained yet.",
  "Electric Boulevard thanks whoever keeps leaving spare quarters by the pay phone for the requests line.",
  "This beat's got more edits than the evening news, and twice the energy.",
  "If you're breaking on cardboard out there, hydrate. Concrete shows no mercy and neither does summer.",
  "That bassline was programmed, sequenced, and apparently possessed. We don't ask questions anymore.",
  "Electric Boulevard, where the future sounds like a drum machine that's finally found its groove.",
  "This next one's a remix of a remix. We've lost track of the original. Nobody minds.",
  "Somebody's Members Only jacket just short-circuited the static electricity in this booth. Worth it.",
  "That twelve-inch single runs nine minutes. We consider that a short one.",
  "Electric Boulevard: all synthesizers, all sequencers, zero apologies to the guitar crowd."],
smooth: ["New Crescent, turn that kitchen radio up. It's Saturday on Quiet Storm 96.", "Quiet Storm 96. The traffic's thinning, the lights are low, and nobody's in a hurry.", "For the woman driving home from her second shift, this next record is yours.", "Brought to you by Velvet Iris Florists. Because apologies sound better with flowers.", "Some records are best heard with the telephone unplugged.", "Good evening to everybody watching the river instead of watching the clock.", "If you're waiting for somebody to call, let me keep you company awhile.", "Quiet Storm 96. A little warmth for those of you driving through the night alone.", "It's getting late. Whatever you've been carrying around all day, set it down for a minute.",
  "This next record's got strings on it thick enough to wrap around you like a good coat.",
  "Quiet Storm 96 thanks the all-night diner for keeping the coffee on and the lights low.",
  "For everybody who said 'I'm fine' tonight and didn't mean it, this one's for you.",
  "That saxophone solo is doing the apologizing nobody in this city knows how to do out loud.",
  "Sponsor break: Delorme Street Flowers. Open late, for reasons we don't need to ask about.",
  "This hour's dedicated to anybody still awake because the quiet got too loud.",
  "Quiet Storm 96, where the only rush is the one you left behind at five o'clock.",
  "That bassline's walking slow tonight, same pace as everybody driving home alone.",
  "Somebody out there's rehearsing an apology in the car. Take your time. We've got the hour.",
  "This next one's got a key change that feels like forgiveness, or close enough to it.",
  "Quiet Storm 96 thanks whoever's still running the lakefront jukebox past closing time.",
  "For the fellas working the late shift at the port, this one's slow enough to match your pace home.",
  "That string arrangement cost somebody a fortune. Sounds like it bought back a marriage, maybe two.",
  "This record's older than some of you listening, and it still knows exactly what to say.",
  "Quiet Storm 96, easing you past the bridge traffic and into whatever's waiting at home.",
  "Somebody's slow-dancing in a kitchen right now to this exact song. We like to think so, anyway.",
  "This next one's for anybody who answered the phone tonight hoping it was somebody else.",
  "Quiet Storm 96 thanks Velvet Iris Florists again, because some weeks need two apologies' worth.",
  "That horn section's playing so soft you'd think it was embarrassed to be felt this deeply.",
  "For the lady working her second job and still finding time to call her mother every Sunday.",
  "This record's got a bridge so tender it ought to come with a warning for the brokenhearted.",
  "Quiet Storm 96, where midnight sounds a little less lonely, even if it still is.",
  "Somebody out on the lakefront is parked with the engine off just listening. We see you. We approve.",
  "This next one's slow enough to sway to in a kitchen with nobody watching but the dog.",
  "Quiet Storm 96 wishes you a gentle drive home, wherever home's turned out to be tonight."] },
gumbo: ["Gumbo never paid a fare. She did leave plenty on the upholstery.", "That dog had better instincts about people than I did, and she still licked every one of them.", "Gumbo considered every red light a personal insult. She told them so.", "She fought the windshield wipers for a block and a half. The wipers won.", "I bought her a red collar. She was so proud she walked into a door.", "Gumbo made one exception, for the Professor. The Professor had sandwiches. Then he didn't. Oops.", "She slept through gunfire but woke up for a potato chip.", "The only partner I ever had who didn't ask for a percentage.", "Gumbo tried to jump in the back seat and landed in the front. She acted like that was the plan.", "Malinois are supposed to be police dogs. Gumbo would have confessed for a biscuit.", "She chased her tail at every stop sign. Caught it once. Didn't know what to do next.", "Gumbo knocked over a sno-ball stand saying hello. If a dog could say oops, that was it.", "Whatever kind of man I became, that dog came running so hard she fell down."]
};
// Dialogue uses the speaker ID and verbatim line as its voice key. Date
// only the visible names. machine() increments stl before the intro plays.
const in93 = () => G.era93 && G.era93();
function caption(key, label) {
  const speaker = G.CAST && G.CAST[key];
  if (!speaker) return;
  const original = speaker.name;
  Object.defineProperty(speaker, 'name', { enumerable: true, configurable: true,
    get() { return (in93() && label()) || original; } });
}
function tapeYear() {
  if ((G.M && G.M.cur) || !G.S.flags.stl) return '';
  return G.S.flags.stl <= 2 ? '1984' : '1985';
}
caption('VO', () => { const year = tapeYear(); return year && 'Dalton \u00b7 Flashback ' + year; });
caption('STL', () => { const year = tapeYear(); return year && 'St. Louis \u00b7 Tape ' + year; });
caption('REMY', () => {
  const job = G.M && G.M.cur && G.M.cur.def;
  return job && job.side === 'job' && job.flashbackYear && 'Dalton \u00b7 ' + job.flashbackYear;
});
// tickVoices supplies fixed prefixes. Keep the normal toast queue, duration
// and driving controls. Only the original prefixes trigger voice.js, so play
// the existing Dalton clip by its exact key and leave new bulletins unvoiced.
G.X2.silentNews = new Set();
const toast = G.toast;
if (toast) G.toast = function (text, seconds) {
  if (typeof text === 'string') {
    if (text.startsWith('RADIO NEWS: ') && G.X2.silentNews.has(text.slice(12))) {
      return toast.call(this, 'RADIO NEWS \u00b7 ' + text.slice(12), seconds);
    }
    if (text.startsWith('DALTON: ') && in93()) {
      const line = text.slice(8);
      if (window.VoiceSys && VoiceSys.has('VO', line)) VoiceSys.say('VO', line, { prio: 2 });
      return toast.call(this, 'FLASHBACK \u00b7 1984\u201385 \u00b7 ' + text, seconds);
    }
  }
  return toast.apply(this, arguments);
};
if (window.FLAVOR && window.FLAVOR.radio) { for (var k in G.X2.dj) window.FLAVOR.radio[k] = G.X2.dj[k]; }
})();
