// Strategy guides, one entry per leader, shown on the site by guideOf() and strat() in index.html.
//   leader, base   card ids. A guide shows for every Standard deck with this leader.
//   by             whose list it was written for
//   facts          [figure, label]            hand   which opening hands to keep
//   steps          [when, title, text, card ids]
//   combos, tips   [title, card ids, text]    [title, text]
//   match          [opponent, estimated match win %] from the simulator, or
//   rec            [opponent, wins, losses, draws] from real tournaments
//   mtips, mnote   advice per opponent, and where the numbers come from
//   side           [against, [[copies, id] to put in], [[copies, id] to take out], note]
//   sidecards, snote   the whole sideboard, and a note on it
// A guide for one matchup also has vs, the other leader's card id. It opens from the list and from the main guide for its leader,
// never by itself on a deck. For these: combos is what to do about their cards, odds is [what happened, % of games won], and side
// and sidecards can be left out, which leaves only snote.
const STRATS=[
{id:'sidious',by:'Kyle’s Sidious',name:'Darth Sidious',sub:'There Is No Mercy, on Origin Tree',leader:'HMW_011',base:'HMW_024',
 plan:'Remove a unit most rounds and keep hitting the base. Every hit of 4 or more damage adds 1 damage somewhere else.',
 facts:[['6','resources to deploy Sidious'],['40','units in the deck'],['Feb 12','only Craving Power leaves']],
 hand:['Keep a hand with something to play in round 1 or 2, and a second play by round 3.','Send back a hand with nothing to play before round 3. That start won 24% of simulated games, against 47% with a unit in both early rounds.','Resource extra 7- and 8-cost cards first.'],
 steps:[
  ['Rounds 1 and 2','Play a unit in both','Any cheap unit will do. Missing round 1 costs you more than a weak play does.',['LAW_172','IC27_058','HMW_106']],
  ['Round 3','Match them unit for unit','Being ahead on units here won 57% of simulated games. Being behind won 35%. Use Open Fire to catch up.',['LAW_174','LAW_175','IC27_136']],
  ['Round 4','Overgrowth, then deploy Sidious','Overgrowth gives you a 6th resource, and deploying is free. He lands a round early, right after you removed something.',['HMW_151','HMW_011']],
  ['Round 5 on','One big unit a round','Keep hitting the base while events clear the way. Long games get worse for you.',['HMW_186','HMW_159','ASH_148']]],
 combos:[
  ['One extra ping from General Grievous',['HMW_159','HMW_011'],'He deals 4 to a base when you play him. That sets off Sidious for 1 more on a unit.'],
  ['Snoke clears the board and pings',['IC27_109','HMW_011'],'With Sidious deployed, each unit Snoke hits for 4 can set off another ping. Attack with your weak units first, then play him. You draw a card for each of yours that dies.'],
  ['Breach with an Overwhelm unit',['HMW_114','HMW_146'],'Damage left over after the unit is defeated goes to their base.'],
  ['Krrsantan late',['HMW_046','HMW_011'],'He deals your resources minus 3. At 7 resources that is 4 damage, enough to set off Sidious.'],
  ['Vader gives everyone Ambush',['IC27_067','ASH_148'],'Every unit you play after him can attack at once.']],
 tips:[
  ['Save the ping before he deploys.','It exhausts Sidious, so it works once a round. Use it to finish a unit left on 1 HP.'],
  ['Kill with events, attack the base with units.','Trade only when it saves more damage than it costs.'],
  ['Don’t play Secessionist Convert for healing after Grievous.','Grievous stops all base healing, yours too.'],
  ['Count the race from round 5.','Add up what each side can deal to the base. If you’re faster, stop trading.']],
 mnote:'Estimated match wins from our simulator, 400 games per opponent, December 30, 2026. Good for seeing which matchups are hard, not for predicting a match.',
 match:[['Vader (JTL)',57],['Wicket',52],['Sidious',52],['Lando',49],['Bossk',49],['Maul',49],['Talzin',48],['Mace Windu',46],['Hemlock, Data Vault',39],['Hemlock, red base',38],['Boba Fett',35]],
 mtips:[['Hemlock','Save Haymaker and Open Fire for his big units. In the losses we traced, he won by hitting the base from round 5 while this deck built its board.'],['Boba Fett','He wins in space. Put a unit there early and don’t leave his first ship alone.'],['Mace Windu','His units are sturdy. Remove the key one instead of trading evenly.']],
 side:[
  ['Hemlock or Boba Fett',[[3,'ASH_171']],[[2,'ASH_097'],[1,'LAW_174']],'The best swap we tested. The gain is small.'],
  ['Bossk',[[3,'IC27_181'],[3,'HMW_143']],[[3,'LAW_175'],[3,'HMW_155']],'From an older test. Skip it if you’re already winning.']],
 sidecards:[[3,'ASH_171'],[3,'IC27_181'],[3,'HMW_143'],[1,'LAW_178']],snote:'Pegasus Tri-Wing takes the place of Corpo Thugs, which didn’t help in the bad matchups.'},
{id:'sidious-rey',by:'Kyle’s Sidious and Nigel’s Rey',name:'Sidious against Rey',sub:'For playing Nigel’s Rey, In Balance',leader:'HMW_011',base:'HMW_024',vs:'IC27_002',
 plan:'Nigel wants to block, heal and win late. Kill the units that matter, keep hitting his base, and don’t let the game drag.',
 facts:[['60%','estimated match wins for you'],['68%','of simulated single games won'],['4','the round you pull ahead']],
 hand:['Keep a hand with a unit for round 1 and another for round 2. You won 75% of games that started that way, and under 60% when you missed one.','Overgrowth is the best card to see early. It sets up round 4.','Go first if you can: 70% of games won, against 65% going second.'],
 steps:[
  ['Rounds 1 and 2','Play a unit in both','He starts slowly, so get attackers down before his Sentinels arrive.',['LAW_172','IC27_058','LAW_190']],
  ['Round 4','Overgrowth, then deploy Sidious','Remove a unit, go up to 6 resources and deploy in the same round. You won 75% of games that way, against 67% when he came down in round 5.',['HMW_151','HMW_011']],
  ['Round 6 or so','General Grievous turns off his healing','He deals 4 to the base and stops every heal in Nigel’s deck. He stops your Secessionist Convert’s healing too.',['HMW_159']],
  ['After that','Close it out','Put half to three quarters of your attacks into the base. That won 81% of games. Mostly fighting units won far fewer.',['HMW_186','HMW_146']]],
 combos:[
  ['Finish units, don’t just hurt them',['IC27_002','HMW_011'],'Rey can only give Experience to a damaged unit. Use Sidious’s extra damage to finish something off or hit the base, not to scratch a healthy unit.'],
  ['Kill whoever carries an upgrade',['ASH_135','LAW_129','LAW_168'],'You won 80% of games when he never played The Darksaber or Mastery, 64% after one upgrade and 53% after two or more. Save Haymaker for that unit.'],
  ['Pop the Shield first',['ASH_029','HMW_011'],'Scorpenek arrives with a Shield. Spend Sidious’s 1 damage on it before the big hit.'],
  ['Open Fire kills these two exactly',['IC27_136','IC27_075','ASH_072'],'Red Leader and Doctor Pershing both have 4 HP, as long as nothing has raised it.'],
  ['Go around his Sentinels',['IC27_032','ASH_109','LAW_175'],'A Sentinel only guards its own arena. If the ground is blocked, attack in space, or the other way round.'],
  ['Expect Lost and Forgotten',['LAW_133','LOF_091','HMW_011'],'From 6 resources he can defeat any unit that isn’t a leader. Put Craving Power on Sidious, where that can’t reach it.']],
 tips:[
  ['Watch for damaged units before Rey acts.','If one of his is hurt and still standing, she can grow it. That also turns on Cinta Kaz, Peppi Bow and Finn, who all get better with an upgrade.'],
  ['Agree on one ruling first.','Haymaker and Overgrowth have your unit deal the damage. This guide counts that as damage you dealt, so it sets off Sidious. Check it with Nigel before you start.'],
  ['Don’t slow down when you’re ahead on units.','With more units than Nigel at the start of round 5 you won 89% of games.']],
 mnote:'From about 5,500 simulated games between these two lists, December 30, 2026. The simulated players aren’t experts, and this shows what went along with winning, not what caused it.',
 odds:[['Units in rounds 1 and 2',75],['Only one of them',57],['Sidious in round 4',75],['Sidious in round 5',67],['No upgrades for Nigel',80],['Two or more upgrades',53],['Ahead on units, round 5',89],['Behind on units, round 5',53]],
 snote:'Leave your deck as it is. Eight sideboard swaps were tried and none clearly helped, including Rogue-class Starfighter, Banking Clan Warship, Corpo Thugs and Persecutor.'},
{id:'vader',by:'the tournament-winning',name:'Darth Vader',sub:'No One to Stop Us, on Otoh Gunga',leader:'IC27_001',base:'HMW_033',
 plan:'Play cheap units that reward you for dying, and sacrifice one to Vader every round. Steal or defeat their best unit, clear the board, and win late.',
 facts:[['1st','of 38, Milton Keynes qualifier, December 19'],['7','resources to deploy Vader'],['18 of 61','cards leave February 12']],
 hand:['Look for two cheap units, so Vader has something to sacrifice by round 2 or 3.','A slow hand is fine if it has early units. A hand of only 7- and 8-cost cards is not.','Resource Annihilator and extra copies of unique units first.'],
 steps:[
  ['Rounds 1 to 3','Play units you want to lose','Block and trade with them. Krennic makes the first one with a “When Defeated” ability cost 1 less each round.',['LAW_097','LOF_059','JTL_032']],
  ['Every round','Pay 1 and sacrifice one','Vader draws you a card and heals your base for 2. Do it after the unit has attacked.',['IC27_001','IC27_015']],
  ['Rounds 4 to 6','Hold the ground','Commando and Shin Hati protect your base while you steal, exhaust or defeat their best unit.',['ASH_048','ASH_200','JTL_043']],
  ['Round 7 on','Clear the board, then finish','Wipe when they have more units than you. Then play your big units onto an empty board.',['ASH_053','LAW_096','HMW_204']]],
 combos:[
  ['Steal a unit, then sacrifice it',['ASH_200','IC27_001'],'Rehabilitation gives you their unit until the round ends. Attack with it if it’s ready, then defeat it with Vader so they never get it back.'],
  ['Sacrifice The Legacy Run',['LOF_213','IC27_001'],'It deals 6 damage, split among their units as you like. You also draw a card and heal 2.'],
  ['Bring it back with Nightbrother',['HMW_204','LOF_213'],'At 9 resources, Nightbrother replays The Legacy Run for 2. It attacks, then dies when the round ends, for another 6 damage.'],
  ['Double value from small units',['LOF_059','LAW_097'],'Nightsister Warrior gives you a second card. Imperial Door Technician heals 2 more, 4 in all.'],
  ['Jango Fett returns an event',['IC27_144','ASH_200'],'When he’s defeated, discard a card to get Rehabilitation or a board wipe back.']],
 tips:[
  ['Attack first, sacrifice second.','A unit that already attacked costs you the least.'],
  ['Know your three wipes.','Rhydonium Detonation spares leaders and lets each player save one unit. Single Reactor Ignition defeats everything, your deployed Vader too. Pre Vizsla picks targets with up to 6 HP in total.'],
  ['Before he deploys, he’s once a round.','After that, he sacrifices when he attacks, for free.'],
  ['Name cards that beat you.','Garindan takes one from their hand. Ryder Azadi stops one from being played. Look for board wipes and finishers.'],
  ['Don’t rush.','You win by running them out of cards. Protect your base first.']],
 mnote:'Real tournament matches, November 27 to December 30, 2026, for this Vader on a yellow 30 HP base: wins, losses, draws. The numbers are small, so treat them as hints. Our simulator plays this style badly, so its scores aren’t shown.',
 rec:[['Mace Windu',11,7,1],['Lando',7,3,4],['Hemlock',6,2,1],['Maul (LOF)',3,2,1],['Bossk',1,3,0],['Boba Fett',1,4,1]],
 mtips:[['Boba Fett','His ships go over your ground blockers. Hyperspace Disaster defeats every space unit, and Commandeer steals a ship.'],['Bossk','He damages small units before you can use them. Sacrifice them early and lean on Commando.'],['Hemlock and Lando','Good so far. Keep your steals for their biggest units.']],
 side:[
  ['Decks with many ships',[[2,'SEC_078'],[1,'JTL_235']],[[2,'ASH_049'],[1,'HMW_094']],'Our suggestion from the card texts, not tested.'],
  ['Fast decks',[[2,'ASH_042']],[[2,'JTL_041']],'Jabba heals 2 whenever he attacks. Also untested.']],
 sidecards:[[2,'SEC_078'],[1,'JTL_235'],[2,'ASH_042'],[1,'HMW_232'],[1,'LAW_149'],[1,'IC27_149'],[2,'ASH_133']],snote:'The sideboard is the winner’s own.'}
];
