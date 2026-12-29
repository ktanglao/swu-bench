// Runs the simulator in the browser. The page sends {base, cards, pre, deck, games}; this replies with
// {p} while it works, then {r, n, un}: eight estimated match win rates plus the weighted average, games per matchup, and
// the cards it only partly understands. It loads the same files Node uses, through a small stand-in for require().
onmessage=async({data:{base,cards,pre,deck:src,games:N}})=>{try{
  const get=async f=>{const r=await fetch(base+f);if(!r.ok)throw Error(f);return r.text()};
  const[engine,opp,field,scale]=await Promise.all(['engine.js','opponents.js','field.json','scale.json'].map(get)),SCALE=JSON.parse(scale);
  const by={};for(const c of cards)for(const i of c.ids||[c.id])by[i]=c;
  const load=(code,req)=>{const m={exports:{}};new Function('require','module','exports',code)(Object.assign(req,{main:null}),m,m.exports);return m.exports};
  const data={by,PRE:pre,C:cards},E=load(engine,f=>f=='./cards.js'?data:load(opp,()=>data)),F=JSON.parse(field),T=F.reduce((a,f)=>a+f.share,0);
  // A card counts as known when its id appears in the engine, or when its text is only keywords.
  const known=c=>engine.includes(c.id),plain=c=>!(c.x||'').replace(/\([^)]*\)/g,'').replace(/\b(Grit|Saboteur|Overwhelm|Sentinel|Hidden|Ambush|Shielded|Support|Raid \d|Restore \d)\b/gi,'').replace(/[\/,.\s]/g,'');
  const un=[];for(const i in src.main){const c=by[i];if(known(c)||c.t=='Unit'&&plain(c))continue;un.push(c.id);if(c.t!='Unit')E.EVT[c.id]=()=>0}
  const L=by[src.leader],b=by[src.base];if(!known(L))un.unshift(L.id);if(b?.x&&!engine.includes(`'${b.s}'`))un.unshift(b.id);
  const D=E.deck(src),r=[];
  for(const[k,f]of F.entries()){let w=0;for(let j=0;j<N;j++){w+=E.game(D,E.DECKS[f.key],j%2,(j>>1)*15485863+k*977+7).win==0;if(j%25==24)postMessage({p:(k+j/N)/F.length})}r.push(E.est(SCALE,w/N,f.key))}
  postMessage({r:[...r.map(x=>Math.round(x*100)),Math.round(r.reduce((a,x,k)=>a+x*F[k].share/T,0)*100)],n:N,un});
}catch(e){postMessage({e:String(e.message||e)})}};
