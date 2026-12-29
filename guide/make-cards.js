// Writes guide/cards.md: the Premier pool sorted by what each card does.
//   node guide/make-cards.js            write it
//   node guide/make-cards.js --check    fail if it's out of date
const fs=require('fs'),{C,PRE}=require('../sim/cards.js'),O=require('../sim/opponents.js'),src=fs.readFileSync(__dirname+'/../index.html','utf8');
const arr=n=>src.match(new RegExp(n+'=\\[(.*?)\\]'))[1].match(/\w+/g),PREM=arr('PREM'),ROT=arr('ROT'),sets=c=>(c.ids||[c.id]).map(i=>i.split('_')[0]);
const L=C.filter(c=>sets(c).some(s=>PREM.includes(s))&&!c.sus&&!['Leader','Base'].includes(c.t)),rot=c=>!sets(c).some(s=>PREM.includes(s)&&!ROT.includes(s));
const met=new Set;for(const d of [...PRE.filter(d=>d.win||d.won),...Object.values(O)])for(const i in d.main)met.add(i);
const X=c=>(c.x||'').replace(/\([^)]*\)/g,'').replace(/[–‑]/g,'-'),U=c=>c.t=='Unit',sp=c=>(c.ar||[])[0]=='Space',has=r=>c=>r.test(X(c));
const R=[
['Defeats a unit outright','Events, upgrades and units that remove a unit whatever its HP, some with limits on cost, power or remaining HP.',has(/defeat (a|an|any number of|up to \w+|that|the)((?!upgrade|token|resource|shield|friendly)[^.]){0,40}units?\b(?! you control)|defeats? all (enemy |non-leader )*units/i),c=>/friendly unit\. If you do|defeat (a|another) friendly/i.test(X(c))],
['Hits the whole board','Damage or defeat for each unit, or each enemy unit.',has(/(damage to|defeat|give) (each|all)( other)?( enemy| non-leader| ground| space| damaged)*( ground| space)? units?|(defeat|damage) .*all .*units|each enemy (ground |space )?unit (gets )?-|each unit in that arena/i)],
['Deals 3 or more damage to a unit','Direct damage big enough to defeat most early units.',has(/deals? ([3-9]|1\d) (indirect )?damage to (a|an|another)[^.]{0,30}unit/i),c=>/to (a|another) friendly/i.test(X(c))],
['Unit deals damage equal to its power','Best with a big unit already in play. No damage comes back.',has(/deals? (damage equal to its power|damage equal to (this unit's|her|his) power)/i)],
['Exhausts, locks or returns a unit','Buys time or opens the way to the base.',has(/exhaust (a|an|up to|each|that)[^.]{0,25}unit|can't ready|return (a|an|up to)[^.]{0,30}unit[^.]{0,20}to (its|their) owner|bottom of (its|their)( owner's)? deck/i),c=>/return (a|an)( \w+)* friendly/i.test(X(c))],
['Takes control',"Takes an opponent's unit.",has(/take control of/i),c=>/Credit token/.test(X(c))],
['Removes upgrades','Useful in a sideboard against Craving Power, Shadow of Stygeon Prime, Condemn and pilots.',has(/defeat (an?|any number of|all|up to \w+)( non-\w+| enemy)* upgrades?|return (an?|all|any number of)( \w+)* upgrades?|return all upgrades/i),c=>/friendly upgrade/i.test(X(c))],
["Attacks the opponent's hand",'Discards or looks at cards.',has(/(opponent|controller|player|each opponent)[^.]{0,40}discards?|look at (an opponent's|its controller's|their) hand/i),c=>/each player discards the top|from (their|your) deck/i.test(X(c))],
['Draws or finds cards','',has(/draw (a|\d|two|that many) cards?|draw it|draws? \d cards/i),c=>/Its owner draws/.test(X(c))],
['Adds resources or Credits','',has(/resource (the top card|a card|this card|it\b)|create (a|\d) Credit|ready (a|\d|up to \d) (friendly )?resource/i),c=>/opponent creates? a Credit|opponent resources/i.test(X(c))&&!/you create|If you do, create/i.test(X(c))],
['Readies a unit or gives an extra attack','',has(/ready (this unit|another|a|an|up to)[^.]{0,30}(unit|units)?\b|enters play ready|(you may )?attack with (a|another)( \w+)? unit|, even if it's exhausted/i),c=>/ready (a|\d|up to \d) (friendly )?resource/i.test(X(c))&&!/unit/i.test(X(c))],
['Damages the base without attacking','',has(/damage to (a|an enemy|each enemy|its controller's|each opponent's|the defending player's) base/i)],
['Heals the base','Restore 2 or more, or a healing effect. None of it works while General Grievous (HMW) is in play.',c=>/Restore [2-9]/.test(X(c))||/heal (up to )?\d+ damage from (your|a) base/i.test(X(c))],
['Ground Sentinels with 4 or more HP','',c=>U(c)&&!sp(c)&&c.h>=4&&/\bSentinel\b/.test(X(c))&&!/ignore Sentinel|loses? Sentinel/i.test(X(c))],
['Space Sentinels','',c=>U(c)&&sp(c)&&/\bSentinel\b/.test(X(c))],
['Ambush','',c=>U(c)&&/\bAmbush\b/.test(X(c))],
['Saboteur','Gets past Sentinels and Shields.',c=>U(c)&&/\bSaboteur\b/.test(X(c))]];
const A=['Vigilance','Command','Aggression','Cunning'],SH={Vigilance:'Vig',Command:'Com',Aggression:'Agg',Cunning:'Cun',Villainy:'V',Heroism:'H'},main=c=>c.a.filter(a=>A.includes(a));
const one=c=>`${c.n.replace(/\|/g,'')}${c.u&&c.s?', '+c.s.trim():''} (${c.a.map(a=>SH[a]).join(' ')||'no aspect'} ${c.c||0}${U(c)?`, ${c.w}/${c.h}${sp(c)?' space':''}`:''}${rot(c)?', leaves':''})${met.has(c.id)?'*':''}`;
let o=`# Premier cards by what they do\n\nWritten by \`node guide/make-cards.js\` from the card data in \`index.html\`. Don't edit it by hand.\n\n- ${L.length} cards, not counting leaders, bases and suspended cards. ${L.filter(rot).length} are marked "leaves": they rotate out on February 12, 2027.\n- Each entry shows aspects, cost and power/HP. V is Villainy, H is Heroism. A star means the card is in one of the tournament lists on the site.\n- Cards are matched by their wording, so a card can be missing or in an odd place. Read the card text before giving advice.\n`;
const seen=new Set;for(const[n,d,f,not]of R){const l=L.filter(c=>f(c)&&!(not&&not(c)));l.forEach(c=>seen.add(c.id));o+=`\n## ${n}\n\n${d?d+'\n\n':''}`;const g=[...A.map(a=>[a,l.filter(c=>main(c).length==1&&main(c)[0]==a||main(c).length>1&&main(c).every(x=>x==a))]),['Two aspects',l.filter(c=>new Set(main(c)).size>1)],['Other',l.filter(c=>!main(c).length)]];
 for(const[a,x]of g)if(x.length)o+=`- **${a}:** ${x.sort((p,q)=>(p.c||0)-(q.c||0)||p.n.localeCompare(q.n)).map(one).join('; ')}\n`}
const f=__dirname+'/cards.md';if(process.argv[2]=='--check'){if(!fs.existsSync(f)||fs.readFileSync(f,'utf8')!=o){console.error('guide/cards.md is out of date. Run node guide/make-cards.js');process.exit(1)}}else{fs.writeFileSync(f,o);console.log(L.length,'cards,',seen.size,'sorted,',(o.length/1024|0)+' KB');for(const[n,,f,not]of R)console.log(n,L.filter(c=>f(c)&&!(not&&not(c))).length)}
