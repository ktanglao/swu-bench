// Pits two ways of deciding against each other with the same decks: node sim/arena.js [games per pairing] [options for A as JSON] [options for B]
// Prints how often A wins. 50% means no difference; the margin is about two standard errors.
const E=require('./engine.js');
function arena(a,b,n=60,keys=Object.keys(E.DECKS).slice(2),off=0){n=Math.max(4,Math.round(n/4)*4);/* four games a pairing: each side, each going first */let w=0,t=0;const by={};
 keys.forEach((k,i)=>keys.forEach((l,j)=>{for(let x=0;x<n;x++){const side=x%2,sd=off+i*7919+j*104729+(x>>1)*15485863;/* A holds deck k in one game and deck l in the next */const think=g=>g.cur==side?a(g):b(g);/* weights used outside of actions, for resources and mulligans */think.ws=side?[b.w,a.w]:[a.w,b.w];const r=E.game(E.DECKS[side?l:k],E.DECKS[side?k:l],x>>1&1,sd,null,think).win==side;w+=r;t++;(by[k]??=[0,0])[1]++;by[k][0]+=r}}));
 return{win:w/t,games:t,margin:1/Math.sqrt(t),by}}
module.exports=arena;
if(require.main===module){const o=i=>process.argv[i]?JSON.parse(process.argv[i]):{},t=Date.now(),mk=x=>{const f=g=>E.choose(g,{...E.LOOK,...x,w:x.w&&{...E.W,...x.w}});f.w=x.w&&{...E.W,...x.w};return f};const r=arena(mk(o(3)),mk(o(4)),+process.argv[2]||10,undefined,+process.argv[5]||0);
 console.log(`A wins ${(r.win*100).toFixed(1)}% of ${r.games} games, give or take ${(r.margin*100).toFixed(1)}. ${((Date.now()-t)/r.games).toFixed(1)} ms a game`);console.log(Object.entries(r.by).map(([k,[w,n]])=>k+' '+Math.round(w/n*100)).join('  '))}
