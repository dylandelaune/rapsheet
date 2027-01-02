window.GPTSIDE_MAKE = function (G, W, say, roadLen) {
'use strict';
function vehicle(key, type, loc, tag) {
return {t: 'do',f: function (m, A) {A.V(key, type, loc + '@', { tag: tag});}};
}
function enter(key, txt) {
return { t: 'enter', v: key, txt: txt };
}
function drive(key, loc, txt, time) {
var step = {t: 'go',at: loc + '@',r:60,txt: txt,veh: key,keep: [key],stop: true};
if (time) step.time = time;
return step;
}
function go(loc, txt, time) {
var step = { t: 'go', at: loc, r:40, txt: txt };
if (time) step.time = time;
return step;
}
function wait(seconds, txt) {
return { t: 'wait', s: seconds, txt: txt };
}
function collect(items, txt) {
return {t: 'collect',items: items.map(function (item) {
return { at: item[0], label: item[1] };
}),txt: txt};
}
function heat(level, message) {
return {t: 'do',f: function (m, A) {G.setHeat(level);G.toast(message);}};
}
function lose(txt, key) {
var step = { t: 'lose', txt: txt };
if (key) step.keep = [key];
return step;
}
function trouble(loc, group, labels) {
return {t: 'do',f: function (m, A) {
var p = W.LOC[loc];
var offsets = [
[-48, 24], [48, 24], [0, -55], [-68, -35]
];
labels.forEach(function (label, i) {
A.P(group + '_' + i, 'goon', {x: p.x + offsets[i][0],y: p.y + offsets[i][1]}, {guard:130,label: label,group: group});
});
}};
}
function choice(key, title, text, opts) {
return {t: 'choice',key: key,title: title,text: text,opts: opts};
}
function secondsBetween(from,to,speed){return Math.ceil(roadLen(from,to)/(16*speed));}
function deadline(from, to, grace) {
var k = W.T / 32; // the fixed allowances scale with the map, like the driving time does
return Math.max(Math.round(25*k), secondsBetween(from,to,7)+Math.round((grace+15)*k));
}
function vincePays() {
  const f = G.S.flags;
  return f.side_four_ten_alibi === 'correct' && f.side_four_ten_testimony === 'alibi';
}
function race(id, title, blurb, start, car, reward, route) {
var previous = start;
var par = 0;
route.forEach(function (loc) {
par += secondsBetween(previous, loc, 14) + 2;
previous = loc;
});
par = Math.max(24, par);
return {id: id,title: title,blurb: blurb,start: start,car: car,reward: reward,gold: Math.max(20, Math.round(par * 0.90)),silver: par,bronze: Math.ceil(par * 1.24),route: route};
}
var races = [
race('side_race_meter','The Meter Is Running',
'Every cabbie claims he knows a shortcut. Tonight the dispatcher brought a stopwatch.',
'cab','taxi',175,['bakery', 'barber', 'bank', 'social', 'cab']),
race('side_race_shaved','Anything but Plain',
'The snoball stand puts up the purse. Last place spends Saturday turning the crank.',
'snoball','compact',225,['pool', 'carwash', 'gym', 'apts', 'snoball']),
race('side_race_whistle','The Five O\'Clock Whistle',
'A dockside sprint for men who punch a clock all week and refuse to do it on Sunday.',
'wharf','pickup',325,['icehouse', 'boucherie', 'ferryE', 'pelican', 'marina', 'wharf']),
race('side_race_sunday','Sunday Shoes',
'Big cars, whitewalls and a gentlemen\'s agreement about fenders. Nobody signed it.',
'social','caddy',425,['clotilde', 'jewel', 'bank', 'bar', 'bakery', 'social']),
race('side_race_exposition','The Unofficial Exhibition',
'The Fair forgot to schedule a motor race. Dizzy took care of the printing himself.',
'fair','pony',600,['prof', 'paint1', 'hospital', 'police', 'pawn1', 'ferryE', 'fair']),
race('side_race_crescent','All the Way Around',
'Eight marks across the Crescent. Win this one and nobody asks whose car it is until tomorrow.',
'paint3','gt',900,['marina', 'wharf', 'fair', 'bank', 'gym', 'paint2', 'cab', 'paint3'])
];
var jobs = [
{
id: 'side_four_notes',title: 'Four Notes Behind',giver: 'EARL',start: 'pool',reward: 240,
blurb: 'Earl wants his peach-colored coupe back. Its present owner has developed a religious objection to payments.',
steps: [
say(
['EARL', 'Lenny owes me four notes on that coupe. He says money is the root of all evil.'],
['REMY', 'That why he keeps losing it at the pool hall?'],
['EARL', 'Bring her to the pawnshop. I got the spare right here.']
),
vehicle('repoCoupe', 'coupe', 'pool', 'Lenny\'s coupe'),
enter('repoCoupe', 'Repossess Lenny\'s coupe outside the pool hall.'),
say(
['REMY', 'Earl, there is a lady sitting in the back.'],
['EARL', 'Blue dress? Little red purse?'],
['REMY', 'She says to keep driving.'],
['EARL', 'That would be his mother. She signed the note.']
),
drive('repoCoupe', 'pawn1', 'Deliver the coupe and Mrs. Lenny to Earl.'),
say(
['EARL', 'How come she gave you the time of day? She won\'t even answer my telephone calls.'],
['REMY', 'She wants to know what you\'ll take for the car.'],
['EARL', 'For her? Nine hundred.'],
['REMY', 'She says make it eight and she\'ll tell you where he keeps the boat.']
)
]
},
{
id: 'side_february',title: 'Put Me Down for February',giver: 'MAWMAW',start: 'bakery',reward: 180,
blurb: 'Two fresh king cakes, an unforgiving layer of icing and a special delivery to the hospital.',
steps: [
say(
['REMY', 'King cakes? For the hospital?'],
['MAWMAW', 'Mr. Albert in room twelve wants one more Carnival. I made an extra for his floor.'],
['MAWMAW', 'Drive like you got a bowl of soup in your lap. One little bump and we start decorating all over.']
),
vehicle('cakeVan', 'van', 'bakery', 'The cake wagon'),
enter('cakeVan', 'Take the bakery van. The cakes are on the rear shelf.'),
Object.assign(drive(
'cakeVan',
'hospital',
'Deliver both king cakes without hitting anything. Take your time.'
),{bumps:3}),

say(
['MAWMAW', 'They made him a crown out of a supper menu. He wore it through visiting hours.'],
['REMY', 'Who got the little baby?'],
['MAWMAW', 'Albert did. Made me put him down for February.']
)
]
},
{
id: 'side_payable_cash',title: 'Payable to Cash',giver: 'EARL',start: 'carwash',reward: 315,
blurb: 'The parade permit costs more than the parade. Earl would like to see the arithmetic.',
steps: [
say(
['EARL', 'City wants six hundred dollars to let us walk around our own block.'],
['REMY', 'How long a block?'],
['EARL', 'Get the bank receipt and the police copy. I\'d like to meet the man who measured it.']
),
collect([
['bank', 'Canceled parade check'],
['police', 'Yellow permit duplicate']
], 'Collect both copies of the parade paperwork.'),
say(
['REMY', 'City got thirty-five dollars. The rest went to a Sergeant Bell for crowd control.'],
['EARL', 'Dalton, we got eleven people in this parade.'],
['COP', 'You boys interested in joining the crowd downtown?']
),
heat(1, 'Sergeant Bell wants his yellow copy back.'),
lose('Lose the police with the paperwork intact.'),
go('carwash', 'Bring the receipts to Earl at the car wash.'),
say(
['EARL', 'Sergeant called. Says he\'ll refund every penny if we leave his name out of it.'],
['REMY', 'You going to?'],
['EARL', 'Certainly. The bass drum just says THIEF.']
)
]
},
{
id: 'side_ransom',title: 'A Note in the Wrong Key',giver: 'DEACON',start: 'bar',reward: 275,
blurb: 'Somebody has kidnapped the club tuba. The ransom note contains unusually detailed complaints about rehearsal.',
steps: [
say(
['DEACON', 'They took Junior\'s tuba. Left a note made out of letters from the grocery circular.'],
['REMY', 'What do they want?'],
['DEACON', 'Two hundred dollars. And something about Tuesday evenings.']
),
trouble('icehouse', 'sideHornRansom', [
'The note writer',
'The lookout'
]),
go('icehouse', 'Find the kidnappers behind the icehouse.'),
{
t: 'kill',
g: 'sideHornRansom',
txt: 'Knock out the two men guarding Junior\'s tuba.'
},
collect([
['icehouse', 'Junior\'s dented tuba']
], 'Recover the tuba and check inside the bell.'),
say(
['REMY', 'Deacon, there\'s two hundred dollars inside the horn.'],
['GOON', 'Read the other side of the note. We\'re paying you to move rehearsal.'],
['DEACON', 'Well, look at Junior. Four lessons and he\'s already making money.']
)
]
},
{
id: 'side_live_cargo',title: 'Something Red for Houston',giver: 'BOUCH',start: 'boucherie',reward: 540,
blurb: 'A departing oil executive wants forty pounds of live Louisiana crawfish. His company is paying the freight.',
steps: [
say(
['BOUCH', 'Fellow from Houston bought forty pounds of crawfish for a board meeting.'],
['REMY', 'They going to vote on something?'],
['BOUCH', 'He wants them alive. I told the produce inspector they were green beans.']
),
vehicle('mudbugTruck', 'pickup', 'boucherie', 'Green beans'),
enter('mudbugTruck', 'Take the pickup with the wet burlap sacks.'),
heat(2, 'One of the green beans just pinched the inspector.'),
lose('Shake the police without abandoning the crawfish.', 'mudbugTruck'),
drive(
'mudbugTruck',
'marina',
'Get the live shipment to the oilman\'s boat.',
deadline('boucherie', 'marina', 45)
),
say(
['REMY', 'He took one look in the sack and started crying.'],
['BOUCH', 'Something wrong with my crawfish?'],
['REMY', 'No. His company moved him to Houston in April.'],
['REMY', 'Said it was the first thing from home that fought to stay here.']
)
]
},
{
id: 'side_good_boy',title: 'A Very Good Reason',giver: 'CLO',start: 'home',reward: 80,
blurb: 'Gumbo slipped out before breakfast. Half the neighborhood has seen her and nobody agrees on where she went.',
steps: [
say(
['CLO', 'Your dog took off with a biscuit in her mouth. Didn\'t even stop at the butcher.'],
['REMY', 'You sure it was my dog?'],
['CLO', 'She owed the butcher money when she passed.']
),
collect([
['bakery', 'Half a biscuit'],
['barber', 'A familiar muddy paw print'],
['snoball', 'Blue syrup on a dog collar']
], 'Follow Gumbo\'s breakfast trail through the neighborhood.'),
say(
['REMY', 'Somebody says she\'s been carrying food down behind the apartments all week.'],
['CLO', 'Well, there goes my theory about the groceries.']
),
go('apts', 'Look behind the apartments for Gumbo.'),
wait(6, 'Sit down and let Gumbo come to you.'),
say(
['REMY', 'There you are. What you got under those steps?'],
['CLO', 'Three little stray puppies. She has been feeding them. Look at her dividing that biscuit up.'],
['REMY', 'All right, partner. You can put them on my account.']
)
]
},
{
id: 'side_fog',title: 'Authentic Mississippi Fog',giver: 'DIZZY',start: 'fair',reward: 360,
blurb: 'Dizzy has secured exclusive distribution rights to the weather at the World\'s Fair.',
steps: [
say(
['DIZZY', 'The souvenir people are getting four dollars for a little glass bird.'],
['REMY', 'What are you selling?'],
['DIZZY', 'Authentic Mississippi fog. I need jars, labels and a respectable-looking signature.']
),
collect([
['bakery', 'Empty preserves jars'],
['prof', 'Official-looking gold seals'],
['wharf', 'A genuine riverboat manifest']
], 'Gather the materials for Dizzy\'s souvenir stand.'),
say(
['REMY', 'Dizzy, it\'s ninety-six degrees. I can see the other bank.'],
['DIZZY', 'That is why we call this the summer edition.']
),
choice(
'side_fog_label',
'Choose the sales pitch',
'Dizzy has room for one more line on the label.',
[
['morning', 'Packed fresh before sunrise.'],
['delicate', 'Do not open in direct sunlight.'],
['rare', 'The last fog of the 1984 World\'s Fair.']
]
),
go('fair', 'Deliver the first shipment to the Fair souvenir stand.'),
say(
['DIZZY', 'Lady from Ohio brought a jar back already.'],
['REMY', 'Wanted her money?'],
['DIZZY', 'Wanted to trade it for a clear day. I took the lid off.']
)
]
},
{
id: 'side_cold_feet',title: 'Something Borrowed',giver: 'CLO',start: 'clotilde',reward: 425,
blurb: 'A bride needs a discreet ride out of her own wedding. Dalton has a yellow cab and a dog.',
steps: [
say(
['CLO', 'My niece is getting married in twenty minutes. Get her away from here.'],
['REMY', 'Where does she want to go?'],
['CLO', 'The ferry. Stop at the bar first. Her suitcase is behind the piano.']
),
vehicle('weddingCab', 'taxi', 'clotilde', 'The getaway cab'),
enter('weddingCab', 'Get the bride into the waiting cab.'),
drive(
'weddingCab',
'bar',
'Pick up the bride\'s suitcase before the mothers notice.',
deadline('clotilde', 'bar', 18)
),
say(
['REMY', 'Clotilde, the groom is sitting on her suitcase.'],
['CLO', 'Lord. What does he want?'],
['REMY', 'A ride to the ferry. I haven\'t told either one who\'s in the cab yet.']
),
drive(
'weddingCab',
'ferryE',
'Get both fugitives to the ferry landing.',
deadline('bar', 'ferryE', 20)
),
say(
['CLO', 'Did they make it?'],
['REMY', 'Went aboard holding hands. Said they might get married on the other side.'],
['CLO', 'Then who in the world were they running from?'],
['REMY', 'I got both their mothers on the hood. Take a guess.']
)
]
},
{
id: 'side_long_way',title: 'Take the Long Way',giver: 'DEACON',start: 'social',reward: 220,
blurb: 'A jazz funeral needs a lead car, a patient driver and one last stop that is missing from the printed program.',
steps: [
say(
['DEACON', 'Mr. Clarence left instructions. One slow number, two fast ones and Dalton out front.'],
['REMY', 'He remembered my name?'],
['DEACON', 'Your daddy drove him home every Friday for fourteen years. He remembered the cab number too.']
),
vehicle('funeralCar', 'caddy', 'social', 'The lead car'),
enter('funeralCar', 'Take the wheel of the funeral lead car.'),
drive('funeralCar', 'bar', 'Lead the procession to Clarence\'s old place. Stop outside.'),
wait(12, 'Give the band time to play Clarence\'s last request.'),
drive('funeralCar', 'wharf', 'Take the procession down to the river.'),
say(
['REMY', 'They carried him around to the kitchen door back there.'],
['DEACON', 'He washed dishes there forty-three years. Never once came in the front.'],
['REMY', 'They opened both doors for him today.']
)
]
},
{
id: 'side_missing_boat',title: 'Grand Theft Aluminum',giver: 'GUS',start: 'police',reward: 390,
blurb: 'Lt. Luke has misplaced fourteen feet of fishing boat and would prefer to keep the department out of it.',
steps: [
say(
['GUS', 'Somebody stole my fishing boat off the trailer last night.'],
['REMY', 'You file a report?'],
['GUS', 'You have any idea what those boys would put on my desk every morning?']
),
go('marina', 'Inspect Luke\'s empty trailer at the marina.'),
collect([
['marina', 'A torn impound sticker'],
['wbdock', 'Carbon copy of a towing slip']
], 'Trace the boat through the waterfront paperwork.'),
say(
['REMY', 'Lieutenant, the city picked it up for having an expired registration.'],
['GUS', 'Which miserable son of a gun authorized that?'],
['REMY', 'I got the signature right here. You want to sit down?']
),
go('police', 'Return Luke\'s signed impound order.'),
say(
['GUS', 'They bring me a stack of those things every Friday.'],
['REMY', 'You still owe sixty dollars storage.'],
['GUS', 'Dalton, if a rubber duck shows up on my desk, I know where you live.']
)
]
},
{
id: 'side_noise',title: 'Name That Noise',giver: 'ODESSA',start: 'barber',reward: 150,
blurb: 'The radio station is giving away cash to the first caller who can identify a sound everybody in town knows.',
steps: [
say(
['RADIO', 'One hundred and fifty American dollars if you can name our mystery noise before the next record!'],
['ODESSA', 'Dalton, the telephone here is dead. Get to my apartment. I know that sound.']
),
go('apts', 'Reach Odessa\'s telephone before the record ends.', deadline('barber', 'apts', 22)),
wait(5, 'Dial the station. Keep trying through the busy signal.'),
say(
['RADIO', 'Caller number nine! Listen close. Three knocks, a squeal and a little change falling on the floor.'],
['ODESSA', 'I hear it six days a week and twice when it rains.']
),
choice(
'side_radio_answer',
'You are on the air',
'What makes that noise?',
[
['meter', 'The meter in Dalton\'s cab.'],
['washer', 'The washing machine downstairs.'],
['chair', 'The barber\'s second chair.']
]
),
say(
['RADIO', 'Hold the line, folks. Our engineer just dropped the mystery tape out the window.'],
['ODESSA', 'So who won?'],
['RADIO', 'You did, ma\'am. Tell us where to send the money and what that noise was.']
)
]
},
{
id: 'side_last_shift',title: 'The Last Shift',giver: 'EARL',start: 'cab',reward: 285,
blurb: 'Three refinery hands need their regular ride to work. The company has already sold the gate.',
steps: [
say(
['EARL', 'Three fellows booked the old morning run. Apartments, bakery, icehouse, then the dock.'],
['REMY', 'I thought that plant closed Friday.'],
['EARL', 'It did. They paid me Thursday.']
),
vehicle('shiftCab', 'taxi', 'cab', 'The six o\'clock run'),
enter('shiftCab', 'Take the morning cab.'),
drive('shiftCab', 'apts', 'Pick up Leon and his lunch pail.'),
drive('shiftCab', 'bakery', 'Pick up Frank with the coffee and sweet rolls.'),
drive('shiftCab', 'icehouse', 'Meet Willie at the old time clock.'),
say(
['REMY', 'All three got out and punched their cards. Willie had saved the clock from the scrap man.'],
['EARL', 'You going to charge them for the rest of the ride?'],
['REMY', 'No. We sat on the loading steps until the coffee ran out.']
)
]
},
{
id: 'side_one_round',title: 'Ten Dollars a Round',giver: 'TIBOY',start: 'gym',reward: 200,
blurb: 'Ti-Boy has found two sparring partners who claim they can take a punch. He neglected to ask who would be throwing it.',
steps: [
say(
['TIBOY', 'I need somebody to work with the new boys. They paid ten dollars apiece for a lesson.'],
['REMY', 'What happened to the regular trainer?'],
['TIBOY', 'They gave him a lesson yesterday.']
),
trouble('gym', 'sideGymBoys', [
'Light Heavy Leonard',
'His little brother'
]),
{
t: 'kill',
g: 'sideGymBoys',
txt: 'Put both sparring partners on the canvas.'
},
wait(10, 'Give the boys a proper ten count.'),
say(
['TIBOY', 'Those two have been taking lunch money off every little kid around here.'],
['REMY', 'This part of the lesson cost extra?'],
['TIBOY', 'Look up at the windows. The little kids took up a collection.']
)
]
},
{
id: 'side_room_tone',title: 'Thirty Seconds of Home',giver: 'TIBOY',start: 'gym',reward: 325,
blurb: 'Ti-Boy borrowed a cassette recorder and wants the sound of New Crescent on tape before the mail goes out.',
steps: [
say(
['TIBOY', 'Hold this recorder steady. I need fifteen seconds at the ferry and fifteen at the icehouse.'],
['REMY', 'You making a record?'],
['TIBOY', 'For my sister. She\'s been in Arizona eleven years.']
),
go('ferryE', 'Find the ferry landing and face the river.'),
wait(15, 'Record the ferry whistle, the chains and the water.'),
go('icehouse', 'Take the cassette recorder to the icehouse.'),
wait(15, 'Record the ice sliding down the chute.'),
go('gym', 'Return the cassette to Ti-Boy at the gym.'),
say(
['TIBOY', 'There. Just before the ice falls. You hear that fellow whistle twice?'],
['REMY', 'That ruin your tape?'],
['TIBOY', 'That\'s our daddy. She hasn\'t heard him whistle since she left.']
)
]
},
{
id: 'side_dent',title: 'A Controlled Demonstration',giver: 'DIZZY',start: 'paint2',reward: 475,
blurb: 'Dizzy has arranged a public demonstration of his new dent-removal business. First he needs a dent.',
steps: [
say(
['DIZZY', 'The car wash is letting me demonstrate my new bodywork service. Half the neighborhood is coming.'],
['REMY', 'Where\'s the wreck?'],
['DIZZY', 'That part of the demonstration is yours.']
),
{
t: 'do',
f: function (m, A) {
A.V('dentTruck', 'pickup', 'paint2@', {
tag: 'Dizzy\'s work truck'});
A.V('dentWagon', 'wagon', 'carwash@', {
tag: 'Unoccupied demonstration car'});
G.toast('Dizzy owns both vehicles. He has paperwork for one.');
}
},
enter('dentTruck', 'Get in the work truck.'),
{
t: 'ram',
v: 'dentWagon',
frac:0.7,
stationary: true,
failMsg: 'Dizzy\'s demonstration wagon got towed before you could dent it.',
txt: 'Put a respectable dent in the marked station wagon at the car wash.'
},
say(
['REMY', 'All right, Professor Bodywork. Show them how you get it out.'],
['DIZZY', 'I was counting on a smaller demonstration.']
),
wait(8, 'Give Dizzy a moment with the rubber mallet.'),
say(
['DIZZY', 'Good news. I got seven customers.'],
['REMY', 'You fixed it?'],
['DIZZY', 'No. They want to know what you charge to do that to a car.']
)
]
},
{
id: 'side_story',title: 'The Society Page',giver: 'CLO',start: 'clotilde',reward: 650,
blurb: 'Clotilde needs three photographs recovered before tomorrow\'s society column goes to press.',
steps: [
say(
['CLO', 'Somebody photographed a private supper at my house. Three gentlemen are very anxious about the pictures.'],
['REMY', 'Anybody I know?'],
['CLO', 'You voted for two of them. The third counted the votes.']
),
go('pawn2', 'Find the photographer\'s bag at the second pawnshop.'),
collect([
['pawn2', 'A roll of exposed film'],
['jewel', 'An envelope of negatives'],
['bar', 'The last glossy print']
], 'Recover the film, the negatives and the finished print.'),
say(
['REMY', 'Clotilde, nobody is doing anything in these pictures. They\'re eating supper.'],
['CLO', 'Look closely at the tablecloth, darling.']
),
choice(
'side_photo_fate',
'A familiar tablecloth',
'The city seal is embroidered on the linen. The silver has a hospital inventory number.',
[
['return', 'Give Clotilde everything.'],
['copy', 'Keep one print for the morning paper.']
]
),
go('clotilde', 'Take the photographer\'s envelope back to Clotilde.'),
say(
['CLO', 'Do you think the picture will get out?'],
['REMY', 'Depends how many people saw the supper.'],
['CLO', 'Well, I did invite the gentleman who owns the newspaper. He brought the chairs.']
)
]
},
{
id: 'side_wet_paint',title: 'Wet Paint',giver: 'DIZZY',start: 'paint1',reward: 825,
blurb: 'Dizzy needs a freshly painted car moved across town before the wrong people recognize it.',
steps: [
say(
['DIZZY', 'I bought a car at a city auction. Beautiful little thing underneath all that police blue.'],
['REMY', 'You got a bill of sale?'],
['DIZZY', 'I have a man working on a bill of sale.']
),
vehicle('wetPony', 'pony', 'paint1', 'Fresh paint'),
enter('wetPony', 'Take Dizzy\'s freshly painted pony car.'),
drive(
'wetPony',
'paint3',
'Reach the other paint shop before the auction office closes.',
deadline('paint1', 'paint3', 25)
),
heat(3, 'The auction clerk recognizes the car. He is still making payments on it.'),
lose('Lose the police and keep Dizzy\'s car.', 'wetPony'),
say(
['REMY', 'Dizzy, I found a badge in the glove compartment.'],
['DIZZY', 'Throw it away.'],
['REMY', 'It\'s got your picture on it.'],
['DIZZY', 'Well, keep the picture. My mother likes that one.']
)
]
},
{
id: 'side_freezer',title: 'Everybody Eats Tonight',giver: 'BOUCH',start: 'boucherie',reward: 350,
blurb: 'The butcher\'s freezer has quit. There are two hundred pounds of sausage and no time to be particular.',
steps: [
say(
['BOUCH', 'Motor quit at noon. Repairman says Tuesday. I got two hundred pounds of sausage getting ideas.'],
['REMY', 'How much ice you need?'],
['BOUCH', 'Forget the ice. Go find me every barbecue pit in the neighborhood.']
),
vehicle('sausageVan', 'van', 'boucherie', 'Emergency supper'),
enter('sausageVan', 'Load the sausage and take the butcher\'s van.'),
drive(
'sausageVan',
'gym',
'Drop the first load with the boxing club.',
deadline('boucherie', 'gym', 20)
),
drive(
'sausageVan',
'apts',
'Get the second load to the apartment courtyard.',
deadline('gym', 'apts', 20)
),
drive(
'sausageVan',
'social',
'Deliver the rest to the social club cookout.',
deadline('apts', 'social', 20)
),
say(
['REMY', 'Bouch, there must be three hundred people out here.'],
['BOUCH', 'Four hundred. The repairman came too.'],
['REMY', 'He fix your freezer?'],
['BOUCH', 'Tuesday. Tonight he brought potato salad.']
)
]
},
{
id: 'side_lucky_find',title: 'Finders Keepers',giver: 'TOOKIE',start: 'pawn2',reward: 260,
blurb: 'Tookie swears a winning lottery stub is loose somewhere between three trash cans. He is prepared to split it four ways, which is generous for a stub he has not found.',
steps: [
say(
['TOOKIE', 'I sold a ticket Tuesday and I am almost positive it hit.'],
['REMY', 'Almost positive?'],
['TOOKIE', 'The fellow who bought it throws his trash in three different places out of pure spite.']
),
collect([
['carwash', 'A soggy losing stub'],
['gym', 'A stub torn in half'],
['bar', 'The winning stub, folded in a coaster']
], 'Search the trash for the right lottery stub.'),
heat(1, 'The garbage man recognizes you going through his route twice.'),
lose('Lose the sanitation department with the stub intact.'),
go('pawn2', 'Bring Tookie his stub before someone else claims the jackpot.'),
say(
['TOOKIE', 'Four hundred dollars. I am a changed man.'],
['REMY', 'Changed how?'],
['TOOKIE', 'I am buying two tickets next time.']
)
]
},
{
id: 'side_second_dent',title: 'Repeat Business',giver: 'DIZZY',start: 'paint2',reward: 300,
blurb: 'Dizzy booked a second demonstration. This time the customer insisted on picking the car herself.',
steps: [
say(
['DIZZY', 'Word got around. Lady at the bank wants to see it done to something nicer than a wagon.'],
['REMY', 'She know what "it" means?'],
['DIZZY', 'She drew a circle on the fender. Right where she wants it.']
),
{
t: 'do',
f: function (m, A) {
A.V('dentTruck2', 'pickup', 'paint2@', { tag: 'Dizzy\'s work truck' });
A.V('dentCoupe', 'coupe', 'bank@', { tag: 'Circled demonstration car' });
G.toast('The circle is chalk. Try to hit inside the line.');
}
},
enter('dentTruck2', 'Get in the work truck.'),
{
t: 'ram',
v: 'dentCoupe',
frac: 0.45,
stationary: true,
failMsg: 'The bank\'s circled coupe got towed before you could dent it.',
txt: 'Dent the coupe at the bank, inside the chalk circle.'
},
say(
['REMY', 'Dizzy, she drew that circle awful small.'],
['DIZZY', 'She used to be an insurance adjuster. Precision is a professional courtesy.']
)
]
},
{
id: 'side_two_cars',title: 'Two Cars Back',giver: 'RAY',start: 'fair',reward: 700,
blurb: 'A nervous Fair purchasing clerk has an envelope full of contract fraud and a brown sedan following him. Losing the sedan is easy. Figuring out who replaced it is the job.',
steps: [
say(
['RAY', 'You working?'],
['REMY', 'Depends.'],
['RAY', 'I need a ride downtown. You see that brown Ford across the street? I had breakfast with that automobile this morning.'],
['REMY', 'What are you carrying?'],
['RAY', 'Paper. The kind eleven different contractors would pay a considerable amount of money to get back. I can give you six hundred dollars.'],
['REMY', 'That is not what I asked you.'],
['RAY', 'It is what I have got.']
),
vehicle('rayEnvelope', 'sedan', 'fair', 'Ray\'s brown-Ford tail'),
go('fair', 'Get Ray in the car. Keep the envelope down.'),
say(
['REMY', 'What is in the envelope?'],
['RAY', 'The original bids. Eleven contracts. Same company got every one, by exactly one dollar.'],
['REMY', 'They are very good.']
),
heat(1, 'The brown sedan peels off at the next light. Something else picks up the tail.'),
say(
['REMY', 'There. He turned off.'],
['RAY', 'Who is that behind us now?'],
['REMY', 'How long has he been there?'],
['RAY', 'I was hoping you knew.']
),
lose('Circle the block, pull over or double back to pick out both tails, then lose them clean for ten seconds.'),
go('wharf', 'Take Ray to the old freight office in the Warehouse District.', deadline('fair', 'wharf', 25)),
say(
['RAY', 'Keep going.'],
['REMY', 'Who is that?'],
['RAY', 'Frank Voss. He signs the contracts.']
),
choice(
'side_two_cars_ending',
'Nine hundred dollars',
'Voss offers nine hundred for the envelope and a quiet drive home for everybody. Ray already paid you six.',
[
['carbon', 'Drive away with Ray.'],
['supper', 'Hand Voss the envelope.']
]
),
say(
['VOSS', 'How\'d that upstairs addition turn out, Ray?'],
['REMY', 'Get me out of here.']
)
]
},
{
id: 'side_everybody_down',title: 'Everybody Down',giver: 'LEON',start: 'bar',reward: 150,
rewardLabel:'Up to $150',
payout:()=>G.S.flags.side_everybody_down_handoff === 'talk' ? 150 : 0,
blurb: 'A terrified kid comes out of a neighborhood grocery with a pistol and a handful of cash. An off-duty cop draws down. Dalton is standing directly between them.',
steps: [
say(
['BEA', 'Leon! You get your ass back in here!'],
['LEON', 'Stay inside, Miss Bea!'],
['COP', 'POLICE! DROP IT! EVERYBODY DOWN! GET ON THE GODDAMN GROUND!'],
['LEON', 'Mister. Please don\'t get down. Please.']
),
say(
['REMY', 'Hey. What\'s your name?'],
['LEON', 'Leon.'],
['REMY', 'All right, Leon. Look at me. You keep pointing that thing at him, he might shoot.'],
['LEON', 'I didn\'t shoot anybody.'],
['BEA', 'He didn\'t, Al!'],
['COP', 'I can see the goddamn gun, Beatrice!']
),
say(
['REMY', 'How much you get?'],
['BEA', 'Twenty-eight dollars. He left the tens underneath the tray.'],
['BEA', 'Your mama\'s been buying groceries in here since before you were born. You could\'ve asked me for twenty-eight dollars.'],
['LEON', 'I know.']
),
choice(
'side_everybody_down_handoff',
'Keep everybody alive',
'Leon lowers the weapon. Landry wants a clear shot. Dalton is still the only thing in the way.',
[
['talk', 'Walk him down. Take the gun yourself.'],
['clear', 'Clear the line and let Landry take it from here.']
]
),
{t:'branch',f:()=>G.S.flags.side_everybody_down_handoff === 'talk',yes:[
say(
['REMY', 'Give it to me.'],
['LEON', 'He\'s gonna shoot me when I move.'],
['REMY', 'Al. He\'s giving it to me.'],
['COP', 'Then let him.']
),
say(
['BEA', 'Hundred and fifty dollars.'],
['REMY', 'You just told me there was twenty-eight in the register.'],
['BEA', 'I told you what he got out of it.']
)
],no:[
  {t:'card',over:'WLOT',title:'Everybody Down',ms:8500,
    get under() { return window.FLAVOR?.LOT_OUTCOMES?.find(o=>o.mark==='leon' && o.val==='clear')?.line; }}
]}
]
},
{
id: 'side_four_ten',title: 'The Four-Ten',giver: 'VINCE',start: 'cab',reward: 200,
rewardLabel:'Up to $200',
payout:()=>vincePays() ? 200 : 0,
blurb: 'A well-dressed stranger on the streetcar offers two hundred dollars to say they\'ve been riding together for twenty minutes. He has rehearsed everything except the one detail Dalton heard while boarding.',
steps: [
say(
['MOTORMAN', 'Keep your change, folks. Fare box\'s been jammed since lunch. Just get on.']
),
say(
['VINCE', 'You interested in making two hundred dollars? Couple of gentlemen are gonna get on this car in a minute. They\'re gonna ask you about me.'],
['REMY', 'Where were you?'],
['VINCE', 'Sitting here. With you. We caught the four-ten downtown. You were a dime short, I put one in for you. Then I told you about my divorce.']
),
choice(
'side_four_ten_alibi',
'The rehearsal',
'Vince\'s story has the fare box taking a dime that was never collected — the motorman said it\'s been broken since lunch.',
[
['correct', 'Tell him the fare box is broken.'],
['silent', 'Keep what you heard to yourself.']
]
),
say(
['KEENE', 'Afternoon, Vincent.'],
['VINCE', 'Walter. How\'s your wife?'],
['KEENE', 'How long you been sitting with Mr. Marino?'],
['KEENE', 'Who paid your fare?']
),
choice(
'side_four_ten_testimony',
'Three questions',
'Keene wants it straight: who paid the fare, and how long has Dalton really been sitting here.',
[
['alibi', 'Since downtown. Nobody paid, the box is busted.'],
['truth', 'About a minute ago. I don\'t know him.'],
['bribe', 'He offered me two hundred dollars.']
]
),
{t:'sayf',f:()=>{
  const t = G.S.flags.side_four_ten_testimony;
  const pressure = [
    ['KEENE', "You know a fellow named Louis D'Amico? Somebody walked in and broke every finger on his right hand. Then they did the left."],
    ['KEENE', 'You still comfortable with what you told me?']
  ];
  const family = [
    ['REMY', "D'Amico. You break his hands?"],
    ['VINCE', "Three months ago, my sister had to learn how to eat with her left hand. She didn't care for it."]
  ];
  if (vincePays()) return [...pressure,['VINCE','Pleasure doing business with you.'],...family];
  if (t === 'alibi') return pressure;
  if (t === 'truth') return [pressure[0],...family];
  return [...pressure,...family];
}}
]
}
];
// These are Dalton's jobs. The catalog persists across saves and era
// changes, so resolve the offer and opening poster when the player sees them.
jobs.forEach(function (job) {
  const original = job.blurb;
  const year = job.start === 'fair' ? '1984' : '1984\u201385';
  const label = 'DALTON FLASHBACK \u00b7 ' + year;
  job.flashbackYear = year;
  job.chapter = { over: label, title: 'New Crescent' };
  Object.defineProperties(job, {
    blurb: { enumerable: true, configurable: true, get() {
      return G.era93 && G.era93() ? label + ' \u2014 ' + original : original;
    } },
    poster: { enumerable: true, configurable: true, get() {
      return G.era93 && G.era93() ? (job.start === 'fair' ? 'fair' : 'quarter') : undefined;
    } }
  });
});
var collectibles = {
  id: 'side_last_band',
  title: 'Walking Daddy Home',
  blurb: "Ernest played cornet for the Magnolia Bend band. After his funeral, his daughter made a list. Find all twenty keepsakes.",
  reward: 900,
  items: [
    {at: 'social', dx: -64, dy: 38, name: "Miss Alma's Second-Line Parasol",
     line: "Miss Alma made the fringe out of Daddy's old neckties."},

    {at: 'bakery', dx: 54, dy: -42, name: 'Last Slice of King Cake',
     line: "He'd slip the baby into his own slice so he could buy the next one."},

    {at: 'ferryE', dx: -72, dy: 18, name: "Oscar's Trombone Case",
     line: "Oscar laid it across the bench every morning till Daddy got aboard."},

    {at: 'barber', dx: 36, dy: 61, name: "Jules' Straight Razor",
     line: "Jules went down to the funeral home and gave him his usual shave."},

    {at: 'icehouse', dx: -48, dy: -57, name: 'Red-Handled Ice Tongs',
     line: "He'd chip a little off for us kids, then weigh the block again."},

    {at: 'wharf', dx: 75, dy: -26, name: "Longshoreman's Hook",
     line: "Daddy always took this out of his belt before he picked me up."},

    {at: 'clotilde', dx: -31, dy: 68, name: "Clotilde's Bean Pot",
     line: "Clotilde fed the band Monday. We were still eating red beans Thursday."},

    {at: 'bar', dx: 62, dy: 29, name: 'Roast Beef Po-Boy',
     line: "Dressed, extra gravy. He ate it standing up over the sink in his good pants."},

    {at: 'pool', dx: -53, dy: -36, name: "Raymond's Eight Ball",
     line: "From Daddy's shoulders I could see Raymond moving the balls with his pinky."},

    {at: 'apts', dx: 44, dy: 57, name: 'Throws on the Gallery Rail',
     line: "Daddy put his shoe over that doubloon till the crowd thinned out and I could get it."},

    {at: 'gym', dx: -69, dy: 14, name: "Kid Magnolia's Gloves",
     line: "They billed him as Kid Magnolia. Grandma stood up in the second row and yelled, 'Ernest!'"},

    {at: 'camp', dx: 32, dy: -74, name: "Aunt Vi's Washboard",
     line: "With two spoons Aunt Vi could make a freight train come through that fishing camp."},

    {at: 'marina', dx: -58, dy: 44, name: 'Crab Trap Float',
     line: "We could pick out our traps from the levee. He painted the corks to match Mama's stove."},

    {at: 'wbdock', dx: 71, dy: 22, name: 'Quarter Muffuletta',
     line: "By the time we got across, you could see the olive salad through the bag."},

    {at: 'pawn1', dx: -37, dy: -61, name: 'Bent-Bell Cornet',
     line: "Mr. Levy tore up the ticket. Said Daddy had paid in lessons."},

    {at: 'hospital', dx: 59, dy: 35, name: 'Jazz Funeral Handkerchief',
     line: "I took it out of his bedside drawer and waved it all the way back from the cemetery."},

    {at: 'prof', dx: -43, dy: 63, name: "The Professor's Metronome",
     line: "The Professor set it to Daddy's walk from the gate to the porch."},

    {at: 'snoball', dx: 66, dy: -24, name: 'Nectar Cream Sno-Ball',
     line: "He bought one with two straws and pretended his was stopped up."},

    {at: 'ferryW', dx: -76, dy: -18, name: 'Sunken Parking Meter',
     line: "Daddy said I grew a foot that summer. Mama said the meter sank eight inches."},

    {at: 'home', dx: 48, dy: -54, name: "Daddy's Two-Tone Shoes",
     line: "Mama stuffed the toes with newspaper. I walked the whole route in them."}
  ]
};
var encounters = [
{id: 'side_enc_umbrella',where: 'any',who: 'A woman with a good hat',lines: [
'You got an umbrella in that cab?',
'I spent nine dollars getting this hair fixed and the sky has been watching me ever since.'
],offer: 'Lend her your umbrella?',
yes: 'She slips you a five and heads straight into the sunshine. A minute later the bottom falls out.',
no: 'She puts a grocery sack over her hat and walks away with considerable dignity.',cost: 0,reward: 5},
{id: 'side_enc_dog',where: 'any',who: 'A little boy with a biscuit',lines: [
'Mister, does your dog know any tricks?',
'My uncle says every dog in Louisiana knows how to shake hands with a stranger.'
],offer: 'Let Gumbo demonstrate?',
yes: 'Gumbo shakes hands, takes the biscuit and offers the other paw for a second opinion.',
no: 'Gumbo spends the next block looking at you like you cost him a business opportunity.',cost: 0,reward: 0},
{id: 'side_enc_change',where: 'ferryE',who: 'A deckhand counting pennies',lines: [
'Short a little change for the crossing.',
'I work on the thing, but apparently that only helps when I\'m in uniform.'
],offer: 'Cover his fare for $2?',
yes: 'He waves from the upper deck and gets the captain to give you two short blasts.',
no: 'He starts buttoning a damp uniform shirt over his good clothes.',cost: 2,reward: 0},
{id: 'side_enc_picture',where: 'fair',who: 'A family in matching yellow shirts',lines: [
'Would you take our picture?',
'We drove all the way from Missouri and every picture so far is missing the same grandfather.'
],offer: 'Take the family photograph?',
yes: 'Grandpa insists Gumbo get in the picture. Then he folds a ten into your shirt pocket.',
no: 'Grandpa gets behind the camera again. He seems comfortable there.',cost: 0,reward: 10},
{id: 'side_enc_crabs',where: 'marina',who: 'A crabber with one glove',lines: [
'I got a dozen good blue crabs left.',
'The other dozen are loose in my truck and I have decided to let them settle down.'
],offer: 'Buy the quiet dozen for $8?',
yes: 'He throws in a lemon, three ears of corn and some sound advice about the front seat.',
no: 'Something in the truck blows the horn. The crabber takes a step back.',cost: 8,reward: 0},
{id: 'side_enc_gas',where: 'any',who: 'A man carrying a red gas can',lines: [
'My wife told me that needle was on empty.',
'I told her I knew my automobile. We have reached an understanding.'
],offer: 'Give him $4 for gasoline?',
yes: 'He thanks you and starts practicing how to say she was right before he gets back.',
no: 'He takes a deep breath and starts walking toward the passenger side of the car.',cost: 4,reward: 0},
{id: 'side_enc_bread',where: 'bakery',who: 'The baker\'s youngest daughter',lines: [
'Daddy says yesterday\'s bread is half price.',
'He also says if I sell the whole basket I can go swimming.'
],offer: 'Buy the last three loaves for $3?',
yes: 'She is halfway down the block before you notice she was wearing her bathing suit underneath.',
no: 'She redraws the price sign and starts watching the clouds.',cost: 3,reward: 0},
{id: 'side_enc_tie',where: 'bank',who: 'A young man holding a necktie',lines: [
'Got an interview upstairs in five minutes.',
'My daddy tied this for me the day I graduated. I have been slipping it over my head ever since.'
],offer: 'Show him how to tie it?',
yes: 'He gets it right on the second try and makes you promise to come back when he has an office.',
no: 'He studies his reflection in the bank window and starts working on a very unusual knot.',cost: 0,reward: 0},
{id: 'side_enc_tip',where: 'cab',who: 'A retired cab driver',lines: [
'You still taking that left by the old warehouse?',
'I know a way around those railroad tracks. Been saving up the information for somebody worthy.'
],offer: 'Buy him a $2 cup of coffee and hear him out?',
yes: 'His shortcut takes twice as long. His story about the mayor makes up the difference.',
no: 'He gives you the first turn for free and says the rest belongs to his estate.',cost: 2,reward: 0},
{id: 'side_enc_tipjar',where: 'bar',who: 'A piano player on his break',lines: [
'I got a five-dollar bet with the drummer.',
'He says nobody remembers the second verse of the song I wrote for my first wife.'
],offer: 'Help him invent a second verse?',
yes: 'The drummer pays up. The piano player gives you half and asks if you know a word that rhymes with alimony.',
no: 'He goes back inside and plays the first verse a little slower.',cost: 0,reward: 2},
{id: 'side_enc_shoe',where: 'any',who: 'A little girl with one roller skate',lines: [
'My other skate went down that drain.',
'Mama says I have to come home with the same number of things I left with.'
],offer: 'Fish the skate out with a coat hanger?',
yes: 'You recover a skate, two marbles and a quarter. She pays you the quarter and takes the rest.',
no: 'She finds a stick and begins interviewing taller pedestrians.',cost: 0,reward: 0},
{id: 'side_enc_ice',where: 'icehouse',who: 'A fisherman in rubber boots',lines: [
'Can you help me lift this block of ice?',
'I was considerably younger when I paid for it at the other end of the counter.'
],offer: 'Help him load the ice?',
yes: 'He hands you six dollars and says to call him when you need a refrigerator moved.',
no: 'He asks the clerk how long it takes a hundred pounds of ice to become fifty.',cost: 0,reward: 6},
{id: 'side_enc_phone',where: 'any',who: 'A woman beside a pay phone',lines: [
'You got change for a dollar?',
'My son is calling from the service tonight and I promised his grandmother I would tell her first.'
],offer: 'Give her a handful of change?',
yes: 'She dials before you leave. The first thing she says is that his voice sounds just the same.',
no: 'She checks the coin return one more time, just in case.',cost: 1,reward: 0},
{id: 'side_enc_num',where: 'pool',who: 'A fellow with a fancy cue',lines: [
'Ten dollars says I can sink that striped ball with my eyes shut.',
'You look like a man who appreciates a little confidence.'
],offer: 'Take the $10 bet?',
yes: 'He sinks the cue ball in the corner. His eyes stay shut until you finish counting the money.',
no: 'He finds another customer and sinks the stripe without looking. You feel pretty good about your decision.',cost: 10,reward: 20},
{id: 'side_enc_honeymoon',where: 'pelican',who: 'A honeymooning couple',lines: [
'The desk clerk says there is a beautiful view of the river from our room.',
'Would you hold this mirror while my husband leans out the bathroom window?'
],offer: 'Help them find the river?',
yes: 'They catch a glimpse between two chimneys. He tips you fifteen dollars for saving the honeymoon.',
no: 'They decide to go downstairs and look at the river in person.',cost: 0,reward: 15},
{id: 'side_enc_rose',where: 'hospital',who: 'An elderly man with a paper cup',lines: [
'My wife likes yellow roses.',
'The flower lady has one left and I spent the last of my cash getting here.'
],offer: 'Buy the last yellow rose for $5?',
yes: 'He puts it in the paper cup, straightens his collar and knocks on her door.',
no: 'He picks a little white flower from the grass and straightens his collar anyway.',cost: 5,reward: 0},
{id: 'side_enc_cooling',where: 'snoball',who: 'A boy in a paper hat',lines: [
'I invented a flavor this morning.',
'My sister says nobody is ever going to order it unless I quit telling them what is in it.'
],offer: 'Try the experimental snoball for $1?',
yes: 'It tastes like wedding cake until halfway through. Then the pickle arrives.',
no: 'He writes down another vote for changing the name.',cost: 1,reward: 0},
{id: 'side_enc_boot',where: 'police',who: 'A patrolman on his lunch hour',lines: [
'My keys are in the patrol car.',
'If you help me get the window down, I can forget I saw that little crack in your windshield.'
],offer: 'Help the patrolman get back into his car?',
yes: 'He finds the spare in his trouser pocket and pays you twenty dollars to forget the entire conversation.',
no: 'He walks back to the station arranging an expression of official concern.',cost: 0,reward: 20},
{id: 'side_enc_luggage',where: 'apts',who: 'A woman with three suitcases',lines: [
'My daughter got a scholarship up north.',
'She says she can carry everything herself. You see the size of those books?'
],offer: 'Carry the suitcases downstairs?',
yes: 'Her mother slips you twelve dollars. Her daughter carries the books and both their purses.',
no: 'The daughter takes two suitcases at once and tells her mother to bring the little one.',cost: 0,reward: 12},
{id: 'side_enc_weather',where: 'camp',who: 'An old man watching the water',lines: [
'Five dollars says it rains before that bird leaves the post.',
'I have been doing business with that bird all summer.'
],offer: 'Bet $5 on the bird leaving first?',
yes: 'Gumbo barks. The bird leaves. The old man pays you and announces a new rule concerning dogs.',
no: 'A single drop lands on his hat. He congratulates the bird.',cost: 5,reward: 10},
{id: 'side_enc_letter',where: 'any',who: 'A man with an unopened envelope',lines: [
'Would you read this to me?',
'My daughter writes real small. I left my good glasses in a place that closed down.'
],offer: 'Read him the letter?',
yes: 'You read the part about his new grandson three times. He says the third time is how he wants to remember it.',
no: 'He smooths the envelope flat and heads toward the library.',cost: 0,reward: 0},
{id: 'side_enc_song',where: 'social',who: 'A nervous young trumpeter',lines: [
'They said I could sit in tonight if I bring my own mouthpiece.',
'Mine is in the pawnshop with the rest of the trumpet.'
],offer: 'Give him $15 to get his horn out?',
yes: 'A few minutes later a very uncertain high note comes floating out of the club. The next one is beautiful.',
no: 'He goes inside anyway. Somebody hands him a pair of sticks.',cost: 15,reward: 0},
{id: 'side_enc_purse',where: 'carwash',who: 'A girl with a coffee can',lines: [
'We are washing cars to pay for new uniforms.',
'The boys have a hose. I am in charge of the money and keeping them pointed away from the customers.'
],offer: 'Contribute $6 to the uniform fund?',
yes: 'The cab comes out clean. Gumbo comes out cleaner. Neither one of you had time to roll up a window.',
no: 'She directs the hose crew toward a much larger automobile.',cost: 6,reward: 0},
{id: 'side_enc_sunset',where: 'wharf',who: 'A woman with a folding chair',lines: [
'My husband and I used to come down here every evening after supper.',
'I brought his chair again. You got a minute?'
],offer: 'Sit with her and watch the river?',
yes: 'A towboat goes by. She tells you its name, where it came from and which deckhand owes her seven dollars.',
no: 'She nods and puts her purse on the empty chair. The river keeps moving.',cost: 0,reward: 0}
];
return {races: races,jobs: jobs,collectibles: collectibles,encounters: encounters};
};
