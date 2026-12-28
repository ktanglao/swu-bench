// Prints one simulated game, move by move.
//   node sim/trace.js "Tarkin, green" Wicket 7     deck, opponent key, seed
const {deck,DECKS,game,pw,rem,DEF}=require('./engine.js'),{PRE}=require('./cards.js');
const d=PRE.find(x=>x.name.includes(process.argv[2]||''))||PRE[0],opp=process.argv[3]||'Mace';const D=deck(d);
let tot=0,un=0;for(const c of D.main){tot+=D.cost[c.id];if(c.t=='Unit')un++}console.log(d.name,'avg cost',(tot/D.main.length).toFixed(2),'units',un,'penalised',[...new Set(D.main.filter(c=>D.cost[c.id]>c.c).map(c=>c.n+' '+D.cost[c.id]))].join(', '));
game(D,DECKS[opp],0,+process.argv[4]||3,(g,a)=>{const s=g.cur;if(a.k=='pass'||a.k=='init')return;const p=g.P[s],e=g.P[1-s];console.log((s?'      OPP ':'ME ')+'R'+g.rn,p.hp+'v'+e.hp,p.rd+'/'+p.res,'h'+p.hand.length,a.k,a.k=='play'?p.hand[a.i].n+(a.v!=null?' on '+p.us[a.v].d.n:''):a.u!=null?p.us[a.u].d.n+' '+pw(g,s,p.us[a.u])+'/'+rem(p.us[a.u])+' -> '+(a.t<0?'base':e.us[a.t].d.n+' '+pw(g,1-s,e.us[a.t])+'/'+rem(e.us[a.t])):'')});
