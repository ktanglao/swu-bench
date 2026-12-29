// Tests card swaps in one deck against the field.
//   node sim/compare.js "Hemlock red, B rotation" "IC27_015-3,LAW_097+3" "ASH_146-2,IC27_136+2"
// Each quoted swap is one variant. IDs are set_number; -3 removes three, +3 adds three.
const {deck,find,DECKS,game,est}=require('./engine.js'),{by}=require('./cards.js'),FIELD=require('./field.json'),SCALE=require('./scale.json');
const [name,...sw]=process.argv.slice(2),N=1200,base=find(name),T=FIELD.reduce((a,f)=>a+f.share,0);
if(!base){console.log('No deck called',name);process.exit(1)}
const vars=[['as is',base],...sw.map(t=>{const m={...base.main};for(const x of t.split(',')){const[,i,n]=x.trim().match(/^(\w+?)([+-]\d+)$/)||[];if(!by[i]){console.log('Unknown card',x);process.exit(1)}m[i]=(m[i]||0)+ +n;if(m[i]<=0)delete m[i]}return[t.replace(/\w+_\d+/g,i=>by[i].n+' '),{...base,main:m}]})];
for(const[t,d]of vars){const D=deck(d);let f=0,m=0;const r=FIELD.map((o,k)=>{let w=0;for(let j=0;j<N;j++)w+=game(D,DECKS[o.key],j%2,(j>>1)*7907+k*977+99991).win==0;f+=w/N*o.share/T;m+=est(SCALE,w/N,o.key)*o.share/T;return Math.round(w/N*100)});console.log((m*100).toFixed(1)+'% est. matches',(f*100).toFixed(1)+'% games',D.main.length+' cards',r.join(' '),t)}
