// Compares the simulator with real tournament games between the same decks.
//   node sim/real.js [games per pairing]
const {DECKS}=require('./engine.js'),R=require('./games.json'),N=+process.argv[2]||600,rows=[],bias={};
const PR=R.pairs.filter(([a,b])=>DECKS[a]&&DECKS[b]);
require('./pool.js')(PR.map(([a,b])=>({a,b,n:N,p:15485863,off:7}))).then(wins=>{
PR.forEach(([a,b,,,,gw,gl],i)=>{const x=wins[i],n=gw+gl,s=x/N*100,r=gw/n*100;rows.push([a,b,s,r,n]);for(const[k,d]of[[a,s-r],[b,r-s]]){bias[k]??=[0,0];bias[k][0]+=d*n;bias[k][1]+=n}});
rows.sort((a,b)=>b[4]-a[4]);for(const r of rows)console.log(`${r[0]} vs ${r[1]}`.padEnd(20),r[2].toFixed(0).padStart(4)+'% simulated',r[3].toFixed(0).padStart(4)+'% real',String(r[4]).padStart(4)+' games');
const T=rows.reduce((a,r)=>a+r[4],0),ab=rows.reduce((a,r)=>a+Math.abs(r[2]-r[3])*r[4],0)/T;const big=rows.filter(r=>r[4]>=40),same=big.filter(r=>(r[2]-50)*(r[3]-50)>0).length;
console.log(`Average gap ${ab.toFixed(1)} points, weighted by games. Same favorite in ${same} of ${big.length} pairings with 40 or more games.`);
console.log('Simulated minus real, by deck: '+Object.entries(bias).map(([k,[d,n]])=>[k,Math.round(d/n)]).sort((a,b)=>a[1]-b[1]).map(([k,v])=>k+' '+(v>0?'+':'')+v).join(', '));});
