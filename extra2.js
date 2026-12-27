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
"Good evening, Mr. Drake. I'm calling from St. Louis on behalf of some mutual acquaintances. We appreciate your discretion. Enjoy your evening.",
"Mr. Drake, thank you for your recent assistance. Our records are quite particular, and yours have been satisfactory. Please continue as before.",
"Good evening. We've received some rather disappointing figures from Louisiana. Naturally, we'd prefer not to trouble Mr. Fontenelli with small discrepancies.",
"Mr. Drake, we've taken the liberty of learning a little more about your circumstances. Your father sounds like a very respectable man.",
"Good evening, Dalton. We understand you have several decisions ahead of you. Our office will be open Ash Wednesday. We look forward to hearing which." ],
street: {
ch1: ["Fifteen dollars to get into the Fair. That's before lunch.", "That diamond's worth more than my whole neighborhood.", "It's May and I'm already tired of sweating.", "Somebody stole a whole truck of cigarettes?", "I heard three shots. My husband insists it was four.", "The King's Ward smells especially expensive today.", "They paved around that pothole.", "Houston can keep its oil people. I'll miss the jobs."],
ch2: ["Somebody ought to tell August it's practically October.", "That jewelry store had insurance, I hope.", "A car bomb? Whatever happened to a fistfight?", "The Pelican Room looks awfully dark tonight.", "My brother's company is moving to Houston.", "Another year of explaining the Levee Hounds to my children.", "They say the Fair's losing money by the minute.", "An honest policeman must have a lonely lunch break."],
ch3: ["The Ferris wheel looks sad sitting still.", "A hundred million dollars. Who gets that bill?", "Imagine losing a diamond that size.", "My cousin went to that fight on Lock Street.", "At least the Fair left us something to argue about.", "I got the baby. Apparently I owe everybody cake.", "Forty-one king cakes? What a terrible waste.", "Carnival already? I just paid for Christmas."],
ch4: ["I took my good shoes off three blocks ago.", "Don't stand there unless you want beads in your coffee.", "Who robs a bank on a bank holiday?", "The police couldn't get through the parade either.", "My daughter's been saving pennies for that costume.", "I've got glitter in places I can't explain.", "The ferry's running. That's more than the traffic.", "Every year I swear I'm staying home next year."],
ch5: ["Somebody was asking about an old trombone case.", "I wouldn't put a nickel on that fight.", "Clotilde's coffee could wake the dead.", "I saw police outside the cafe.", "Mr. Sil hasn't been around much lately.", "Yesterday was feathers. Today it's ashes.", "The street sweepers deserve their own parade.", "Somebody should check on that boy from West Landing."] },
dj: {
rock: ["The Gator 101. Rock and roll from the high side of New Crescent.", "The Gator 101. Turn it up until the guy in the next car knows the chorus.", "This power ballad goes out to everybody whose girlfriend kept the good cassette deck.", "Tonight's music is brought to you by Rattletrap Radiators. Overheating is our business.", "You're listening to the Gator. Big guitars, bigger hair, absolutely no apologies.", "If your dashboard's vibrating, that's either this next record or your motor mounts.", "For everybody working the graveyard shift, here's four minutes of pretending you own the place.", "Requests are open. Keep it brief. We've only got one telephone line that works.", "It's midnight on the Gator. Your neighbors have had plenty of time to learn the words."],
elec: ["The river's up, the dollar's down, and you're listening to Electric Boulevard, New Crescent.", "Electric Boulevard. Drum machines, synthesizers and nothing your father understands.", "Put a fresh cassette in the deck. We're going twelve inches deep into the good stuff.", "Tonight's mix is sponsored by Neon Needle Records. Bring cash and know your alphabet.", "That bass line was made by a machine. The gentleman dancing to it was not.", "From the East to the Crossbank, you're riding Electric Boulevard.", "If you're calling from a pay phone, save your quarter. We're getting to the requests.", "The temperature's ridiculous, the rhythm's electronic, and the night is still young.", "For all you breakers practicing on cardboard, stay loose. Concrete doesn't forgive."],
smooth: ["New Crescent, turn that kitchen radio up. It's Saturday on Quiet Storm 96.", "Quiet Storm 96. The traffic's thinning, the lights are low, and nobody's in a hurry.", "For the woman driving home from her second shift, this next record is yours.", "Brought to you by Velvet Iris Florists. Because apologies sound better with flowers.", "Some records are best heard with the telephone unplugged.", "Good evening to everybody watching the river instead of watching the clock.", "If you're waiting for somebody to call, let me keep you company awhile.", "Quiet Storm 96. A little warmth for those of you driving through the night alone.", "It's getting late. Whatever you've been carrying around all day, set it down for a minute."] },
gumbo: ["Gumbo never paid a fare. She did leave plenty on the upholstery.", "That dog had better instincts about people than I did, and she still licked every one of them.", "Gumbo considered every red light a personal insult. She told them so.", "She fought the windshield wipers for a block and a half. The wipers won.", "I bought her a red collar. She was so proud she walked into a door.", "Gumbo made one exception, for the Professor. The Professor had sandwiches. Then he didn't. Oops.", "She slept through gunfire but woke up for a potato chip.", "The only partner I ever had who didn't ask for a percentage.", "Gumbo tried to jump in the back seat and landed in the front. She acted like that was the plan.", "Malinois are supposed to be police dogs. Gumbo would have confessed for a biscuit.", "She chased her tail at every stop sign. Caught it once. Didn't know what to do next.", "Gumbo knocked over a sno-ball stand saying hello. If a dog could say oops, that was it.", "Whatever kind of man I became, that dog came running so hard she fell down."]
};
if (window.FLAVOR && window.FLAVOR.radio) { for (var k in G.X2.dj) window.FLAVOR.radio[k] = G.X2.dj[k]; }
})();
