// Plays many games on every processor core. Used by run.js, fit.js, real.js and compare.js.
//   const wins=await pool([{a,b,n,p,off}])   a and b: a key of DECKS or a deck as written in PRE; game j uses seed (j>>1)*p+off
// Returns how many of the n games a won, in the order given. CORES=2 node ... limits the cores used.
const {fork}=require('child_process'),os=require('os');
if(process.argv[2]=='--pool-child'){const {deck,DECKS,game}=require('./engine.js'),memo=new Map,get=x=>typeof x=='string'?DECKS[x]:memo.get(x.name+JSON.stringify(x.main))||(memo.set(x.name+JSON.stringify(x.main),deck(x)),memo.get(x.name+JSON.stringify(x.main)));
  process.on('message',([i,{a,b,n,p,off}])=>{const A=get(a),B=get(b);let w=0;for(let j=0;j<n;j++)w+=game(A,B,j%2,(j>>1)*p+off).win==0;process.send([i,w])})}
module.exports=(jobs,tick)=>new Promise((done,fail)=>{const out=Array(jobs.length),n=Math.max(1,Math.min(jobs.length,+process.env.CORES||os.availableParallelism?.()||os.cpus().length));let next=0,left=jobs.length;if(!left)return done(out);
  /* the longest jobs go out first, so the cores finish together */const order=jobs.map((j,i)=>i).sort((x,y)=>jobs[y].n-jobs[x].n);
  const all=[];for(let k=0;k<n;k++){const c=fork(__filename,['--pool-child']),give=()=>next<order.length?c.send([order[next],jobs[order[next++]]]):c.kill();all.push(c);
    c.on('message',([i,w])=>{out[i]=w;left--;tick?.(jobs.length-left,jobs.length);if(left)give();else{done(out);for(const x of all)x.kill()}});c.on('error',fail);c.on('exit',code=>{if(code&&left)fail(Error('A worker stopped with code '+code))});give()}});
