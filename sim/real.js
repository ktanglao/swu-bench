// Compares the simulator with real tournament matches between the same decks.
//   node sim/real.js [games per pairing]
const {DECKS,game}=require('./engine.js'),R=require('./real.json'),N=+process.argv[2]||1000;
const key={BobaBlue:'Boba',WicketGreen:'Wicket',MaulForce:'Maul',TalzinForce:'Talzin',VaderYellow:'Vader'},k=x=>key[x]||x,rows=[];for(const[a0,b0,w,l,d]of R.pairs){const a=k(a0),b=k(b0);if(!DECKS[a]||!DECKS[b])continue;let x=0;for(let j=0;j<N;j++)x+=game(DECKS[a],DECKS[b],j%2,(j>>1)*15485863+7).win==0;const n=w+l+d;rows.push([a,b,x/N*100,(w+d/2)/n*100,n])}
rows.sort((a,b)=>b[4]-a[4]);for(const r of rows)console.log(`${r[0]} vs ${r[1]}`.padEnd(20),r[2].toFixed(0).padStart(4)+'% simulated',r[3].toFixed(0).padStart(4)+'% real',String(r[4]).padStart(4)+' matches');
const T=rows.reduce((a,r)=>a+r[4],0),ab=rows.reduce((a,r)=>a+Math.abs(r[2]-r[3])*r[4],0)/T;const big=rows.filter(r=>r[4]>=20),same=big.filter(r=>(r[2]-50)*(r[3]-50)>0).length;
console.log(`Average gap ${ab.toFixed(1)} points, weighted by matches. Same favorite in ${same} of ${big.length} pairings with 20 or more matches.`);
