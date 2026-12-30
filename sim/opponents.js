const {by,C}=require('./cards.js');
const L={wicket:['Wicket - Few Greater Battles to Fight','Bright Tree Village',`3x Adamant Ewoks
3x Blue Leader - Scarif Air Support
3x Commandeered Tour Shuttle
3x Emerie Karr - For Your Own Good
3x Karis Nemik - Freedom is a Pure Idea
3x Leia Organa - These are My Friends
3x Logray - Bright Tree Shaman
3x Migs Mayfeld - How About a Toast?
3x Nightfall
3x Red Five - Running the Trench
3x Ryyk Blademaster
3x Verdant Fortress
3x Wicket - Yub Nub!
2x Arvel Skeen - Win and Walk Away
2x Captain Tarpals - Grand Army Captain
2x Fennec Shand - A Ship for a Life
2x Gungi - Fighting for Kashyyyk
2x Rebellious Hammerhead
2x Sabine's Masterpiece - Crazy Colorful`],
mace:['Mace Windu - Here With Backup','Shadowlands',`3x Blue Leader - Scarif Air Support
3x Boba Fett's Rancor - Emotionally Complex Creature
3x Captain Typho - All Necessary Precautions
3x Green Leader - Crynyd's Sacrifice
3x Gungi - Finding Himself
3x Ima-Gun Di - Holding out for Resupply
3x Karis Nemik - Freedom is a Pure Idea
3x Kelleran Beq - The Sabered Hand
3x Krrsantan - Santo
3x Mina Bonteri - Stop This War
3x Mon Mothma - Truth is an Abyss
3x Obi-Wan Kenobi - Protective Padawan
3x Overgrowth
3x Red Five - Running the Trench
3x Sabine Wren - Liberator of Krownest
2x Arvel Skeen - Win and Walk Away
1x Direct Hit
1x K-2SO - Evacuate the Vault Door
1x Luminara Unduli - Besieged General
1x Mace Windu - Dropping By
1x Protect the Pod`],
lando:['Lando Calrissian - Full Sabacc','Great Grass Plains',`3x Bo-Katan Kryze - Alone
3x Finn - Stand and Fight
3x Galen Erso - You'll Never Win
3x Hello There
3x I've Got A Bad Feeling
3x Kanan Jarrus - Spectre One
3x Liberty - Draw Their Fire!
3x Qui-Gon Jinn - The Negotiations will be Short
3x R2-D2 - The First Protagonist
3x Raddus - Hope of the Resistance
3x The Mandalorian - Devoted Rescuer
2x Ahsoka Tano - Not on My Death Watch
2x Blue Ace - Colorful Racer
2x Bo-Katan Kryze - Right Place, Right Time
2x New Tactics
2x Qui-Gon Jinn - We'll Handle This
2x The Mandalorian - From the Shadows
2x Yoda - A Disturbing Puzzle
2x Yoda - Trickster in Exile
1x Direct Hit
1x Lost and Forgotten`],
maul:['Darth Maul - Sith Revealed','Nightsister Lair',`3x Acolyte of the Beyond
3x Karis - We Don't Like Strangers
2x Outer Rim Constable
3x Secretive Sage
3x Trayus Acolyte
3x Marrok - Mysterious Warrior
2x Merrin - Alone with the Dead
3x Mother Talzin - Pledged to the Sisterhood
2x Oggdo Bogdo - Bogano Brute
3x Darth Tyranus - Servant of Sidious
3x Talzin's Assassin
2x The Cyborg Mech - Mysterious Threat
2x Lando Calrissian - Trust Me
2x Ninth Sister - Hulking Inquisitor
3x Pre Vizsla - Strong-Willed Ruler
3x IG-2000 - Assassin's Aggressor
1x Lawbringer - Shadow Over Lothal
3x No Glory, Only Results
1x Single Reactor Ignition
3x Condemn
1x Constructed Lightsaber
2x Darth Maul's Lightsaber`],
talzin:['Mother Talzin - Power Through Magick','The Holy City',`3x Karis
2x Morgan Elsbeth
3x Secretive Sage
3x Trayus Acolyte
2x Barriss Offee
3x Mae
3x Shin Hati
3x Darth Tyranus
3x Talzin's Assassin
3x The Stranger
2x Pre Vizsla
2x Snub Fighter Squadron
3x Victor Squadron
2x Nightbrother
2x Cunning Ploy
3x No Glory, Only Results
3x Villainous Ambition
2x Condemn
2x Constructed Lightsaber
1x Mastery`],
vader:['Darth Vader - Victor Squadron Leader','Kyyyalstaad Swamp',`3x Garindan
2x Chancellor Palpatine
2x Galen Erso
3x A-Wing
3x First Order TIE Fighter
3x Screeching TIE Fighter
3x Black Sun Patroller
3x Emissary's Sheathipede
3x Pirate Snub Fighter
2x Lurking Snub Fighter
3x Stolen AT-Hauler
3x Victor Leader
3x Clone Combat Squadron
2x Snub Fighter Squadron
3x Victor Squadron
2x The Axe Forgets
2x Hold For Questioning
2x Cunning Ploy
3x Overgrowth`]};
const k=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const PR=['JTL','LOF','IBH','SEC','LAW','ASH','HMW','IC27'],OV={'Shin Hati':'LOF_183'};
const f=(s,t)=>{if(OV[s])return by[OV[s]];const q=C.filter(c=>(!t||c.t==t)&&(k(c.n+(c.s||''))==k(s)||(!s.includes(' - ')&&k(c.n)==k(s)))),m=q.filter(c=>(c.ids||[c.id]).some(i=>PR.includes(i.split('_')[0])));return(m.length?m:q).pop()};
const out={};for(const n in L){const[l,b,m]=L[n];const o={leader:f(l,'Leader')?.id,base:f(b,'Base')?.id,main:{}};for(const r of m.split('\n')){const[,q,s]=r.match(/^(\d)x (.*)$/);const c=f(s);if(!c){console.log('MISSING',n,s);continue}o.main[c.id]=+q}out[n]=o}
module.exports=out;
if(require.main===module){const seen=new Set;for(const n in out){const d=out[n];console.log('#',n,d.leader,d.base,Object.values(d.main).reduce((a,b)=>a+b));for(const i of[d.leader,d.base,...Object.keys(d.main)]){const c=by[i];if(!c||seen.has(i))continue;seen.add(i);console.log(c.id,c.n,c.t,c.c,(c.w??'')+'/'+(c.h??''),(c.ar||[])[0]?.[0]||'',c.a.map(x=>x[0]+x[1]).join(''),'|',(c.x||'').replace(/\([^)]*\)/g,'').replace(/\n/g,' / '))}}}
