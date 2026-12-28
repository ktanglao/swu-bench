// Turns a photo into a list of cards. Loaded by index.html the first time someone scans.
// Scan.read(file, cards, onProgress) resolves to {hits, blank}, with positions as shares of the photo:
//   hits   one entry per physical card: {ids, x, y, w, h, s}. More than one id means cards share that name and
//          the subtitle couldn't be read, so the person picks.
//   blank  cards whose UNIT, EVENT... label was read but whose name wasn't: {x, y, w, h}
// scan-worker.js reads the text; this file works out which lines are card names.
(()=>{
const norm=s=>s.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g,'');
// letters a reader often confuses count as nearly equal
const CLASS={0:'O',Q:'O',D:'O',1:'I',L:'I',T:'I',J:'I',5:'S',8:'B',2:'Z',6:'G',V:'U',Y:'U'},near=(a,b)=>a==b?0:(CLASS[a]||a)==(CLASS[b]||b)?.45:1;
// how well name b appears inside text a, 0 to 1; extra text around the name costs a little
function fit(a,b){const n=a.length,m=b.length;if(!n||!m)return 0;let p=new Array(n+1).fill(0);for(let j=1;j<=m;j++){const c=[j];for(let i=1;i<=n;i++)c[i]=Math.min(p[i-1]+near(a[i-1],b[j-1]),p[i]+1,c[i-1]+1);p=c}return 1-Math.min(...p)/m-Math.max(0,n-m-2)*.022}
let index=null;function build(cards){const m=new Map,other=new Set;for(const c of cards){const k=norm(c.n.split(' // ')[0]);if(!m.has(k))m.set(k,{k,c:[],need:k.length<=4?.99:k.length<=6?.86:.76});m.get(k).c.push(c);for(const t of[...(c.tr||[]),c.s||''])other.add(norm(t))}
  // names that are also printed as a trait or subtitle only count next to a type label
  index=[...m.values()];for(const e of index)e.risky=other.has(e.k)||e.k.length<4}
function names(text){const t=norm(text);if(t.length<2)return null;let b=null,bs=0;for(const e of index){if(e.k.length>t.length+3)continue;const s=fit(t,e.k);if(s>=e.need&&(s>bs||s==bs&&e.k.length>b.k.length)){bs=s;b=e}}return b&&{s:bs,e:b}}
// type labels at the top of every card: width, middle, and where the name sits, on a card 565 pixels wide (795 for wide ones)
const LABEL={UNIT:[43,159,311],EVENT:[60,159,311],UPGRADE:[87,159,311],LEADER:[75,128,530],BASE:[50,179,398]},TYPE={UNIT:'Unit',EVENT:'Event',UPGRADE:'Upgrade',LEADER:'Leader',BASE:'Base'};
const sub=(opt,text)=>{const t=norm(text);let b=null,bs=.62;if(t)for(const c of opt){const s=fit(t,norm(c.s||''));if(s>bs){bs=s;b=c}}return b&&{c:b,s:bs}};
function cardsIn(L,W,H){const labs=[];for(const l of L){const n=l.t.replace(/[^A-Za-z0-9]/g,'').replace(/0/g,'O').replace(/1/g,'I');if(LABEL[n]&&l.s>.6)labs.push({n,x:l.x,y:l.y,h:l.h})}
  let hits=[];for(const l of L){const m=names(l.t);if(m)hits.push({...m,x:l.x,y:l.y,w:l.w,h:l.h,a:l.a})}
  // u is the size of a card compared with the reference; the height of the name bar text gives it
  const strong=hits.filter(h=>h.s>.9).map(h=>h.h).sort((a,b)=>a-b),mh=strong[strong.length>>1]||0,ds=labs.map(a=>{const d=hits.filter(h=>h.s>.9&&h.y>a.y&&Math.abs(h.x-a.x)<a.h*14).map(h=>h.y-a.y).sort((p,q)=>p-q)[0];return d<a.h*4?d/34:0}).filter(Boolean).sort((a,b)=>a-b),mu=(ds.length>2?ds[ds.length>>1]:mh/46)||1;
  for(const a of labs){const[,cx,nx]=LABEL[a.n],u=a.u=mu;a.nx=a.x+(nx-cx)*u;a.ny=a.y+34*u;let bd=1e9;for(const h of hits){if(h.lab)continue;const dy=Math.abs(h.y-a.y-34*u),dx=Math.abs(h.x-a.nx);if(h.y>a.y+8*u&&dy<34*u&&dx<190*u&&dy+dx*.3<bd){bd=dy+dx*.3;a.hit=h}}if(a.hit)a.hit.lab=a}
  hits=hits.filter(h=>h.lab||h.s>.88&&!h.e.risky&&h.h>mh*.62&&h.h<mh*1.6);
  // an upgrade prints its name a second time near the bottom, with its trait right under it; the first copy has art there
  const trait=h=>{const T=new Set(h.e.c.flatMap(c=>(c.tr||[]).map(norm)));return L.some(l=>l.y-h.y>24*mu&&l.y-h.y<58*mu&&Math.abs(l.x-h.x)<130*mu&&(t=>[...T].some(k=>t.length>=k.length&&fit(t,k)>.75))(norm(l.t)))};
  hits.sort((a,b)=>a.y-b.y);hits=hits.filter((h,i)=>h.lab||!(h.e.c.some(c=>c.t=='Upgrade')&&(trait(h)||hits.slice(0,i).some(q=>q.e==h.e&&Math.abs(q.x-h.x)<120*mu&&(d=>d>590&&d<640)((h.y-q.y)/mu)))));
  // same name on several cards: use the type label, then the subtitle just under the name
  for(const h of hits){h.opt=h.e.c;if(h.opt.length>1&&h.lab){const f=h.opt.filter(c=>c.t==TYPE[h.lab.n]);if(f.length)h.opt=f}h.u=mu;if(h.opt.length<2)continue;const c=sub(h.opt,L.filter(l=>l.y-h.y>14*mu&&l.y-h.y<56*mu&&Math.abs(l.x-h.x)<150*mu).map(l=>l.t).join(' '));if(c)h.opt=[c.c]}
  const blank=labs.filter(a=>!a.hit&&a.n!='BASE'&&!hits.some(h=>Math.abs(h.y-a.ny)<34*a.u&&Math.abs(h.x-a.nx)<190*a.u)&&a.ny<H);
  return{hits,blank,mu}}
let worker=null;const px=(src,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);const d=g.getImageData(0,0,w,h).data;c.width=c.height=0;return d};
async function read(file,cards,note=()=>{}){if(!index)build(cards);note(0,'Opening the photo');const url=URL.createObjectURL(file),im=new Image;im.src=url;try{await im.decode()}catch{throw Error('photo')}finally{URL.revokeObjectURL(url)}
  const iw=im.naturalWidth,ih=im.naturalHeight,k=Math.min(1,4032/Math.max(iw,ih)),W=Math.round(iw*k),H=Math.round(ih*k),q=(window.SCANSIZE||1600)/Math.max(iw,ih),w=Math.max(1,Math.round(iw*q/32))*32,h=Math.max(1,Math.round(ih*q/32))*32,full=px(im,W,H),small=px(im,w,h);
  worker||=new Worker('scan-worker.js');const ask=(m,t)=>new Promise((ok,no)=>{worker.onerror=()=>{stop();no(Error('worker'))};worker.onmessage=({data:m})=>{if(m.p!=null)return note(m.p,m.t);m.e?no(Error(m.e)):ok(m.lines)};worker.postMessage(m,t)});
  const L=await ask({full,W,H,small,w,h},[full.buffer,small.buffer]),R=cardsIn(L,W,H);if(window.SCANLOG)window.SCANLOG={L,mu:R.mu};
  // subtitles too small to be found on their own: zoom in on where they are printed
  const open=R.hits.filter(h=>h.opt.length>1),A=open.flatMap((h,id)=>[31,27,35].map(d=>({id,x:h.x-Math.sin(h.a)*d*h.u,y:h.y+Math.cos(h.a)*d*h.u,w:330*h.u,h:24*h.u,t:h.a})));
  for(const l of await ask({again:A})){const h=open[l.id],c=sub(h.opt,l.t);if(c&&c.s>(h.bs||0)){h.bs=c.s;h.best=c.c}}for(const h of open)if(h.best)h.opt=[h.best];
  return{hits:R.hits.map(h=>({ids:h.opt.map(c=>c.id),x:h.x/W,y:h.y/H,w:Math.max(h.w,240*h.u)/W,h:Math.max(h.h,44*h.u)/H,s:+h.s.toFixed(2)})),blank:R.blank.map(a=>({x:a.nx/W,y:a.ny/H,w:300*a.u/W,h:46*a.u/H}))}}
const stop=()=>{worker?.terminate();worker=null};
window.Scan={read,stop};
})();
