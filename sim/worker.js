// Runs the simulator in the browser. The page sends {base, cards, pre, deck, games}; this replies with
// {p} while it works, then {r, n, un}: one estimated match win rate per opponent plus the weighted average, games per matchup, and
// the cards it only partly understands. It loads the same files Node uses, through a small stand-in for require().
onmessage=async({data:{base,cards,pre,deck:src,games:N}})=>{try{
  const get=async f=>{const r=await fetch(base+f);if(!r.ok)throw Error(f);return r.text()};
  const[engine,text,opp,field,scale]=await Promise.all(['engine.js','text.js','opponents.js','field.json','scale.json'].map(get)),SCALE=JSON.parse(scale);
  const by={};for(const c of cards)for(const i of c.ids||[c.id])by[i]=c;
  const load=(code,req)=>{const m={exports:{},src:code};new Function('require','module','exports',code)(Object.assign(req,{main:null}),m,m.exports);return m.exports};
  const data={by,PRE:pre,C:cards},E=load(engine,f=>f=='./cards.js'?data:f=='./text.js'?load(text,()=>0):load(opp,()=>data)),F=JSON.parse(field),T=F.reduce((a,f)=>a+f.share,0);
  // Every card without hand-written effects is read from its text; miss lists the sentences it couldn't read.
  const D=E.deck(src),r=[],un=[src.leader,src.base,...Object.keys(src.main)].map(i=>by[i]).filter(c=>c&&(E.DEF[c.id]?E.DEF[c.id].miss?.length:c.x&&!D.BT&&!engine.includes(`'${c.s}'`))).map(c=>c.id);
  for(const[k,f]of F.entries()){let w=0;for(let j=0;j<N;j++){w+=E.game(D,E.DECKS[f.key],j%2,(j>>1)*15485863+k*977+7).win==0;if(j%25==24)postMessage({p:(k+j/N)/F.length})}r.push(E.est(SCALE,w/N,f.key))}
  postMessage({r:[...r.map(x=>Math.round(x*100)),Math.round(r.reduce((a,x,k)=>a+x*F[k].share/T,0)*100)],n:N,un});
}catch(e){postMessage({e:String(e.message||e)})}};
