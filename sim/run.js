// Simulates every recommended deck against the field and prints estimated match win rates.
//   node sim/run.js                 all decks, 2,000 games per matchup
//   node sim/run.js Sidious         only decks whose name contains "Sidious"
//   node sim/run.js --games=500     quicker, noisier
//   node sim/run.js --write         also update SIM in index.html and sim/results.json
const fs=require('fs'),path=require('path'),{fork}=require('child_process'),{deck,DECKS,game,est}=require('./engine.js'),{PRE}=require('./cards.js');
const FIELD=require('./field.json'),SCALE=require('./scale.json'),args=process.argv.slice(2),opt=k=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1];
const N=+(opt('games')||2000),pick=args.find(a=>!a.startsWith('--'))||'',T=FIELD.reduce((a,f)=>a+f.share,0),part=opt('part');
if(part!=null){PRE.forEach((d,i)=>{if(i%2!=part||!d.name.includes(pick))return;const D=deck(d);
  const self=FIELD.find(f=>f.site==d.name)?.key,r=FIELD.map((f,k)=>{if(f.site==d.name)return .5;let w=0;for(let j=0;j<N;j++)w+=game(D,DECKS[f.key],j%2,(j>>1)*15485863+k*977+i*13+7).win==0;return est(SCALE,w/N,f.key,self)});
  process.send([d.name,...r.map(x=>Math.round(x*100)),Math.round(r.reduce((a,x,k)=>a+x*FIELD[k].share/T,0)*100)])});process.exit()}
const R=[];let left=2;for(const i of[0,1]){const c=fork(__filename,[...args,'--part='+i]);c.on('message',m=>R.push(m));c.on('exit',()=>{if(--left)return;
  const Z=FIELD.length+1;R.sort((a,b)=>b[Z]-a[Z]);console.log('Overall  '+FIELD.map(f=>f.key.padStart(8)).join('')+'  deck');
  for(const m of R)console.log(String(m[Z]).padStart(5)+'%   '+m.slice(1,Z).map(x=>String(x).padStart(8)).join('')+'  '+m[0]);
  if(args.includes('--write')){const p=path.join(__dirname,'..','index.html');let s=fs.readFileSync(p,'utf8');const l=s.match(/^const SIM=(.*);$/m),o=JSON.parse(l[1]);
    for(const k in o)if(!PRE.some(d=>d.name==k))delete o[k];for(const[n,...v]of R)o[n]=v;fs.writeFileSync(p,s.replace(l[0],()=>'const SIM='+JSON.stringify(o)+';'));
    fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify({gamesPerMatchup:N,opponents:FIELD.map(f=>f.name),decks:o},null,1)+'\n');console.log('Updated index.html and sim/results.json')}})}
