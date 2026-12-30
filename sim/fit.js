// Fits scale.json: how much a simulated edge is worth in real matches, plus a small correction per known deck.
//   node sim/fit.js [--write] [games per pairing]     plays on every core
// Reports how well it predicts pairings of a deck it was not fitted on, next to raw simulation and a coin flip.
const fs=require('fs'),{DECKS}=require('./engine.js'),R=require('./games.json'),N=+process.argv.slice(2).find(a=>/^\d+$/.test(a))||800,key={BobaBlue:'Boba',WicketGreen:'Wicket',MaulForce:'Maul',TalzinForce:'Talzin',VaderYellow:'Vader'},k=x=>key[x]||x;
const lg=p=>Math.log(p/(1-p)),sg=x=>1/(1+Math.exp(-x)),clip=p=>Math.min(.97,Math.max(.03,p));
const PR=R.pairs.map(p=>[k(p[0]),k(p[1]),...p.slice(2)]).filter(p=>DECKS[p[0]]&&DECKS[p[1]]);
require('./pool.js')(PR.map(([a,b])=>({a,b,n:N,p:15485863,off:7}))).then(wins=>{
const X=PR.map(([a,b,w,l,d],i)=>{const p=Math.min(.98,Math.max(.02,wins[i]/N)),n=w+l+d;return{a,b,n,r:(w+d/2)/n,z:lg(p*p*(3-2*p))}}),K=[...new Set(X.flatMap(q=>[q.a,q.b]))];
const fit=D=>{let a=.5;const b=Object.fromEntries(K.map(x=>[x,0]));for(let it=0;it<5000;it++){let ga=20*(a-.5);const g=Object.fromEntries(K.map(x=>[x,30*b[x]]));for(const q of D){const e=q.n*(sg(a*q.z+b[q.a]-b[q.b])-q.r);ga+=e*q.z;g[q.a]+=e;g[q.b]-=e}a-=ga*.0012;for(const x of K)b[x]-=g[x]*.0012}return{a,b}};
const score=(f,D=X)=>{let l=0,g=0,n=0;for(const q of D){const p=clip(f(q));l-=q.n*(q.r*Math.log(p)+(1-q.r)*Math.log(1-p));g+=q.n*Math.abs(p-q.r);n+=q.n}return[l,g,n]},show=(t,[l,g,n])=>console.log(t.padEnd(34),'log loss',(l/n).toFixed(4),'average miss',(g/n*100).toFixed(1));
show('Raw simulation, as matches',score(q=>sg(q.z)));show('Always 50%',score(()=>.5));
const h=[0,0,0];for(const d of K){const m=fit(X.filter(q=>q.a!=d&&q.b!=d));score(q=>sg(m.a*q.z+(q.a==d?0:m.b[q.a])-(q.b==d?0:m.b[q.b])),X.filter(q=>q.a==d||q.b==d)).forEach((v,i)=>h[i]+=v)}show('Fitted, on decks it never saw',h);
let g=0,n=0;for(const q of X){g+=q.n*.8*Math.sqrt(q.r*(1-q.r)/q.n);n+=q.n}console.log('Average miss from sample size alone'.padEnd(34),(g/n*100).toFixed(1));
const m=fit(X),o={slope:+m.a.toFixed(3),deck:Object.fromEntries(K.map(x=>[x,+m.b[x].toFixed(3)]))};console.log(o);if(process.argv.includes('--write'))fs.writeFileSync(__dirname+'/scale.json',JSON.stringify(o,null,1)+'\n');});
