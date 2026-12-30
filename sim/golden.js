// Proves a change to the engine didn't change any game: plays a fixed set of games and compares a fingerprint of every action
// and the board after it with sim/golden.json.
//   node sim/golden.js            compare; exits with 1 and lists the first games that differ
//   node sim/golden.js --write    save new fingerprints, after a change that is meant to alter games
//   node sim/golden.js --time     also print milliseconds per game, with and without the look-ahead
// Three groups: every pairing of the opponents, every recommended deck against three of them, and random decks of
// Premier-legal cards so that cards read from their text are covered.
const fs=require('fs'),path=require('path'),E=require('./engine.js'),{PRE,C,by}=require('./cards.js'),file=path.join(__dirname,'golden.json');
const fnv=(h,x)=>Math.imul(h^x,16777619)>>>0;
const mark=(g,a,h)=>{h=fnv(h,a.k.charCodeAt(0)+(a.k.charCodeAt(1)<<8));for(const k of['i','u','t','v','e'])if(typeof a[k]=='number')h=fnv(h,a[k]+7);h=fnv(h,g.cur+g.rn*2);
  for(const p of g.P){h=fnv(h,p.hp+64);h=fnv(h,p.hand.length);h=fnv(h,p.deck.length);h=fnv(h,p.disc.length);h=fnv(h,p.res*16+p.rd);for(const u of p.us){h=fnv(h,E.pw(g,g.P.indexOf(p),u)*32+E.rem(u)+8);h=fnv(h,u.ex)}}return h};
function one(A,B,first,seed,think){let h=2166136261,n=0;const r=E.game(A,B,first,seed,(g,a)=>{h=mark(g,a,h);n++},think);return[fnv(fnv(h,r.win),r.rn),n]}
/* Random decks: a leader, a base and 50 cards from the sets the recommended decks use, picked with their own generator */
function randomDecks(n){let s=20261230;const r=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const sets=new Set(PRE.flatMap(d=>Object.keys(d.main)).map(i=>i.split('_')[0])),ok=c=>sets.has(c.id.split('_')[0]),L=C.filter(c=>c.t=='Leader'&&ok(c)),B=C.filter(c=>c.t=='Base'&&ok(c)),M=C.filter(c=>'Unit Event Upgrade'.includes(c.t)&&ok(c)&&by[c.id]===c),out=[];
  for(let i=0;i<n;i++){const main={};let k=0;while(k<50){const c=M[r()*M.length|0];if((main[c.id]||0)<3){main[c.id]=(main[c.id]||0)+1;k++}}out.push({name:'random '+i,leader:L[r()*L.length|0].id,base:B[r()*B.length|0].id,main})}return out}
function list(){const K=Object.keys(E.DECKS),J=[];
  K.forEach((a,i)=>K.forEach((b,j)=>{if(i!=j)for(let x=0;x<2;x++)J.push([a+':'+b+':'+x,E.DECKS[a],E.DECKS[b],x,i*7919+j*104729+x*15485863+5])}));
  PRE.forEach((d,i)=>{const D=E.deck(d);['Mace','Vader','HemRed'].forEach((b,j)=>{for(let x=0;x<2;x++)J.push([d.name+':'+b+':'+x,D,E.DECKS[b],x,i*4409+j*977+x*611953+11])})});
  const R=randomDecks(40).map(d=>E.deck(d));for(let i=0;i<R.length;i+=2)for(let x=0;x<2;x++)J.push(['random '+i+':'+x,R[i],R[i+1],x,i*3571+x*86028121+17]);
  return J}
if(require.main===module){const args=process.argv.slice(2),J=list(),got={},t=Date.now();let acts=0;for(const[k,A,B,f,sd]of J){const[h,n]=one(A,B,f,sd);got[k]=h;acts+=n}const ms=Date.now()-t;
  if(args.includes('--write')){fs.writeFileSync(file,JSON.stringify(got,null,0).replace(/,"/g,',\n"')+'\n');console.log('Saved',J.length,'games,',acts,'actions')}
  else{const want=JSON.parse(fs.readFileSync(file,'utf8')),bad=J.map(j=>j[0]).filter(k=>want[k]!==got[k]),gone=Object.keys(want).filter(k=>!(k in got));
    if(bad.length||gone.length){console.log(bad.length+' of '+J.length+' games differ'+(gone.length?', '+gone.length+' are missing':'')+'. First: '+[...bad,...gone].slice(0,8).join(' | '));process.exitCode=1}else console.log('All '+J.length+' games match ('+acts+' actions)')}
  if(args.includes('--time')){const off=g=>E.choose(g,{...E.LOOK,k:0});let t2=Date.now(),n2=0;for(const[k,A,B,f,sd]of J){if(n2>=400)break;E.game(A,B,f,sd,null,off);n2++}
    console.log((ms/J.length).toFixed(1)+' ms a game with the look-ahead, '+((Date.now()-t2)/n2).toFixed(2)+' without')}}
module.exports={list,one};
