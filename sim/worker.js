// Runs the simulator in the browser. The page starts a few of these and sends {base, cards, pre, deck, games, part:[i, of]}; each takes
// every of-th opponent. It replies with {p} while it works, then {r, n, un}: [opponent index, estimated match win rate] pairs, games per
// matchup, and the cards it only partly understands. only (an opponent's index) plays that one matchup, and from skips that many games, so
// a second look at a deck uses games it hasn't seen. A worker can be sent more decks: the files are loaded once. It loads the same files Node uses, through a small stand-in for require().
let kit;
async function load0({base,cards,pre}){
  const get=async f=>{const r=await fetch(base+f);if(!r.ok)throw Error(f);return r.text()};
  const[engine,text,more,opp,field,scale]=await Promise.all(['engine.js','text.js','more.js','opponents.js','field.json','scale.json'].map(get)),SCALE=JSON.parse(scale);
  const by={};for(const c of cards)for(const i of c.ids||[c.id])by[i]=c;
  const load=(code,req)=>{const m={exports:{},src:code};new Function('require','module','exports',code)(Object.assign(req,{main:null}),m,m.exports);return m.exports};
  const data={by,PRE:pre,C:cards},E=load(engine,f=>f=='./cards.js'?data:f=='./text.js'?load(text,()=>0):f=='./more.js'?load(more,()=>0):load(opp,()=>data));
  return{E,F:JSON.parse(field),SCALE,by,engine}}
onmessage=async({data:{deck:src,games:N,part:[me,of],only,from=0,...rest}})=>{try{
  const{E,F,SCALE,by,engine}=kit||=await load0(rest),mine=F.map((f,k)=>[k,f]).filter(([k])=>only==null?k%of==me:k==only);
  // Every card without hand-written effects is read from its text; miss lists the sentences it couldn't read.
  const D=E.deck(src),r=[],un=[src.leader,src.base,...Object.keys(src.main)].map(i=>by[i]).filter(c=>c&&(E.DEF[c.id]?E.DEF[c.id].miss?.length:c.x&&!D.BT&&!engine.includes(`'${c.s}'`))).map(c=>c.id);
  let q=0;for(const[k,f]of mine){let w=0;for(let i=0;i<N;i++){const j=i+from;w+=E.game(D,E.DECKS[f.key],j%2,(j>>1)*15485863+k*977+7).win==0;if(i%25==24)postMessage({p:(q+i/N)/mine.length})}q++;r.push([k,E.est(SCALE,w/N,f.key)])}
  postMessage({r,n:N,un});
}catch(e){postMessage({e:String(e.message||e)})}};
