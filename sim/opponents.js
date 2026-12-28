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
1x Lost and Forgotten`]};
const k=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const f=(s,t)=>{const m=C.filter(c=>(!t||c.t==t)&&(k(c.n+(c.s||''))==k(s)||(!s.includes(' - ')&&k(c.n)==k(s))));return m[m.length-1]};
const out={};for(const n in L){const[l,b,m]=L[n];const o={leader:f(l,'Leader')?.id,base:f(b,'Base')?.id,main:{}};for(const r of m.split('\n')){const[,q,s]=r.match(/^(\d)x (.*)$/);const c=f(s);if(!c){console.log('MISSING',n,s);continue}o.main[c.id]=+q}out[n]=o}
module.exports=out;
if(require.main===module){const seen=new Set;for(const n in out){const d=out[n];console.log('#',n,d.leader,d.base,Object.values(d.main).reduce((a,b)=>a+b));for(const i of[d.leader,d.base,...Object.keys(d.main)]){const c=by[i];if(!c||seen.has(i))continue;seen.add(i);console.log(c.id,c.n,c.t,c.c,(c.w??'')+'/'+(c.h??''),(c.ar||[])[0]?.[0]||'',c.a.map(x=>x[0]+x[1]).join(''),'|',(c.x||'').replace(/\([^)]*\)/g,'').replace(/\n/g,' / '))}}}
