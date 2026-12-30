// Fails when the docs and the code disagree. Run before every push: node check-docs.js
const fs=require('fs'),read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),h=read('index.html')+read('scan.js')+read('strategy.js'),a=read('AGENTS.md'),bad=[];
const {PRE,by}=require('./sim/cards.js'),need=(ok,msg)=>ok||bad.push(msg),uniq=(s,re)=>[...new Set([...s.matchAll(re)].map(m=>m[1]))];
// storage keys, both ways
const keys=uniq(h,/['"](swu-[a-z-]+)['"]/g).filter(k=>k!='swu-tanglao'),table=a.slice(a.indexOf('## Browser storage'),a.indexOf('## Testing')),doc=uniq(table,/`(swu-[a-z-]+)`/g);
for(const k of keys)need(doc.includes(k),`storage key ${k} is missing from AGENTS.md`);
for(const k of doc)need(keys.includes(k),`AGENTS.md lists storage key ${k}, which the site no longer uses`);
// views, both ways
const views=uniq(h,/data-view="([a-z]+)"/g),vt=a.slice(a.indexOf('## Views'),a.indexOf('## Main state')),vdoc=uniq(vt,/^\| `([a-z]+)`/gm);
for(const v of views)need(vdoc.includes(v),`view ${v} is missing from AGENTS.md`);
for(const v of vdoc)need(h.includes(`'${v}'`)||views.includes(v),`AGENTS.md lists view ${v}, which is gone`);
// every function and constant the docs name must exist
for(const f of uniq(a,/`([A-Za-z]\w*)\([\w,]*\)`/g))need(new RegExp(`function ${f}\\(|[ ,;]${f}=`).test(h),`AGENTS.md names ${f}(), which isn't in index.html`);
for(const c of uniq(a,/`([A-Z]{2,})`/g))need(new RegExp(`[ ,;]${c}[=;]`).test(h),`AGENTS.md names ${c}, which isn't in index.html`);
// every card a strategy guide names must exist
for(const i of new Set(read('strategy.js').match(/'[A-Z]+\d*_\d{3}'/g)))need(by[i.slice(1,-1)],`strategy.js names ${i}, which isn't a card`);
// facts that change
need(a.includes(`the ${PRE.length} recommended decks`),`AGENTS.md should say "the ${PRE.length} recommended decks"`);
need(read('sim/README.md').includes(`${PRE.length} decks,`),`sim/README.md should say "${PRE.length} decks,"`);
for(const n of h.match(/const PEOPLE=\[(.*?)\]/)[1].match(/\w+/g))need(a.includes(n),`AGENTS.md doesn't mention ${n}`);
for(const c of uniq(read('firestore.rules'),/match \/(\w+)\//g).filter(c=>c!='databases'))need(a.includes('`'+c+'/'),`AGENTS.md doesn't describe the ${c} collection`);
need(!/[\w.]+@(?!example\.com)[\w-]+\.\w+/.test(read('firestore.rules')),'firestore.rules has a real email address; use placeholders');
try{require('child_process').execFileSync('node',[__dirname+'/guide/make-cards.js','--check'],{stdio:'pipe'})}catch{bad.push('guide/cards.md is out of date; run node guide/make-cards.js')}
for(const f of ['play','meta','history','decks','cards'])need(read('guide/README.md').includes(`(${f}.md)`)&&fs.existsSync(`${__dirname}/guide/${f}.md`),`guide/${f}.md is missing or not linked from guide/README.md`);
if(bad.length){console.error('Docs are out of date:\n- '+bad.join('\n- '));process.exit(1)}console.log('Docs match the code.');
