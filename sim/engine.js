// Two-player Star Wars: Unlimited game simulator. See sim/README.md.
const {by,PRE,C}=require('./cards.js'),HERO=require('./opponents.js');
/* Cards named anywhere in this file have hand-written effects; every other card is read from its text by text.js */
const SRC=module.src||require('fs').readFileSync(__filename,'utf8'),BH=new Map,byHand=c=>{let r=BH.get(c);if(r===undefined)BH.set(c,r=(c.ids||[c.id]).some(i=>SRC.includes(i)));return r};let TX=null;
let seed=1;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// ---- card definitions
const DEF={};
function def(c){if(DEF[c.id])return DEF[c.id];const x=(c.x||'').replace(/\([^)]*\)/g,'');
 const d={id:c.id,n:c.n,full:c.n+(c.s||''),t:c.t,c:c.c||0,w:c.w||0,h:c.h||0,a:c.a,tr:c.tr||[],up:c.up,ar:(c.ar||[])[0]=='Space'?1:0,u:!!c.u,x,plot:/^Plot\b/m.test(x),k:{},raid:0,rest:0};
 for(const l0 of x.split('\n')){const l=l0.trim();const r=l.replace(/\b(Grit|Saboteur|Overwhelm|Sentinel|Hidden|Ambush|Shielded|Support|Raid \d|Restore \d|Plot)\b/gi,'').replace(/[\/,.\s]/g,'');if(r)continue;
  for(const m of l.matchAll(/\b(Grit|Saboteur|Overwhelm|Sentinel|Hidden|Ambush|Shielded|Support)\b/gi))d.k[m[1].toLowerCase()]=1;
  for(const m of l.matchAll(/Raid (\d)/gi))d.raid=+m[1];for(const m of l.matchAll(/Restore (\d)/gi))d.rest=+m[1]}
 d.T=null;d.P=null;DEF[c.id]=d;if(!byHand(c)&&TX){const T=TX.compile(c);if(T.own||T.cs||T.rdy||T.safe||T.firm||T.ev||T.st?.length||T.act?.length||T.ab&&Object.keys(T.ab).length||T.less||T.front||T.noat||T.nob||T.ff||T.need||T.pilot||T.at)d.T=T;d.miss=T.miss;
  if(T.pilot)d.P={...d,t:'Upgrade',w:c.up?.[0]??1,h:c.up?.[1]??1,T:T.pilot,pil:1,k:{},unit:d}}
 return d}
const TOK=(id,n,w,h,k={},raid=0)=>DEF[id]={id,n,full:n,t:'Unit',c:0,w,h,a:[],tr:[],ar:0,u:false,tok:1,x:'',k,raid,rest:0,T:null,P:null};
const BEAST=TOK('beast','Beast',3,3),MANDO=TOK('mando','Mandalorian',2,2,{shielded:1}),SPY=TOK('spy','Spy',0,2,{},2);TOK('xwing','X-Wing',2,2).ar=1;TOK('tie','TIE Fighter',1,1).ar=1;TOK('clone','Clone Trooper',2,2);TOK('droid','Battle Droid',1,1);
/* Tokens have the aspects and traits printed on them */for(const[k,a,tr]of[['beast',[],['CREATURE']],['mando',['Vigilance'],['MANDALORIAN']],['spy',[],['OFFICIAL']],['xwing',['Heroism'],['FIGHTER','VEHICLE']],['tie',['Villainy'],['FIGHTER','VEHICLE']],['clone',['Heroism'],['CLONE','REPUBLIC','TROOPER']],['droid',['Villainy'],['DROID','SEPARATIST','TROOPER']]]){DEF[k].a=a;DEF[k].tr=tr}
function deck(src){const L=def(by[src.leader]),b=by[src.base],B={n:b.n,s:b.s||'',h:b.h||30,a:b.a||[]};const main=[];
 const cost={};const fortFree=src.leader=='HMW_004';for(const[i,q]of Object.entries(src.main)){const d=def(by[i]);const ic=[...L.a,...B.a];let m=0;for(const a of d.a){const k=ic.indexOf(a);k<0?m++:ic.splice(k,1)}cost[d.id]=d.c+(fortFree&&/Fortify/i.test(d.x)?0:2*m);for(let j=0;j<q;j++)main.push(d)}
 const asp={};for(const d of main)for(const a of new Set(d.a))asp[a]=(asp[a]||0)+1;
 let BT=null;if(b.x&&TX&&!byHand(b)&&!SRC.includes(`'${b.s}'`)){const T=TX.compile({...b,t:'Unit'});if(T.act.length||Object.keys(T.ab).length)BT=T}
 return{name:src.name,L,B,main,BT,cost,tx:!!L.T||!!BT||main.some(d=>d.T),costOf:d=>cost[d.id]??d.c+2*d.a.filter(a=>!L.a.includes(a)&&!B.a.includes(a)).length,mx:Math.max(...main.map(d=>cost[d.id])),best:Math.max(...Object.values(asp))/main.length,bestA:Object.keys(asp).reduce((a,b)=>asp[b]>asp[a]?b:a,Object.keys(asp)[0])}}
// ---- state
const NOU=[];const mk=(d)=>({d,dmg:0,ex:1,sh:0,xp:0,wk:0,adv:0,bw:0,bh:0,tw:0,th:0,ups:0,cond:0,fresh:1,lead:0,sent:0,lock:0,debt:0,own:-1,atkB:0,pilot:0,upg:NOU,rd:0,rs:0,gr:0,sb:0,bf:0,once:0,gv:0,ax:0,np:0,amb:0,aw:0,ah:0,sw:0,sx:0,ak:null,tk:null,sk:null,hurt:0,atk1:0,caps:NOU,usd:NOU,mute:0,safe:0,nb:0,bdm:0,prv:0,ret:-1,bye:0,kl:0,ld:0,gt:null,pt:null,gx:null,lt:null,no:null,mk:0,nx:0,nw:0,stz:0,eu:undefined,gnd:undefined,held:undefined,holds:undefined});
const cloneP=p=>({D:p.D,hp:p.hp,hand:p.hand.slice(),deck:p.deck.slice(),disc:p.disc.slice(),res:p.res,rd:p.rd,cr:p.cr,us:p.us.map(u=>({...u})),dep:p.dep,ep:p.ep,pl:p.pl,lex:p.lex,fort:p.fort,F:{...p.F},gun:p.gun,done:p.done,disc1:p.disc1,vindi:p.vindi,tg:p.tg,force:p.force,nd:p.nd,pc:p.pc,hd:p.hd,bd:p.bd,epu:p.epu,nx:p.nx,na:p.na,dl:p.dl,da:p.da,ud:p.ud,ba:p.ba,pb:p.pb,dr:p.dr,lat:p.lat,xd:p.xd,ldd:p.ldd,indir:p.indir,ban:p.ban,tolled:p.tolled,rs:p.rs,w:p.w,dc:p.dc,noh:p.noh});
const clone=g=>({P:[cloneP(g.P[0]),cloneP(g.P[1])],cur:g.cur,init:g.init,taken:g.taken,rn:g.rn,win:g.win,dep:0,ps:g.ps,guard:g.guard,tx:g.tx,sim:g.sim,dp:0,rg:g.rg,noax:g.noax});
/* A unit that changes sides keeps its upgrades, but which of them belong to the other side swaps over */
const flip=u=>{if(u.upg.length){const far=u.eu||NOU;u.eu=u.upg.filter(x=>!far.includes(x))}};const nup=u=>u.sh+u.xp+u.wk+u.adv+u.upg.length+u.pilot;const nf=(g,s)=>{let n=g.P[s].fort;for(const k in g.P[s].F)n+=g.P[s].F[k];return n};const up=u=>u.sh+u.xp+u.wk+u.adv+u.ups+u.cond+u.pilot>0;
const kbase=(g,s,n)=>g.P[s].D.B.s.includes(n);
/* Keywords given by card text: tk for the phase, ak for one attack, sk while something is true */
const xk=(u,k)=>(u.tk?.[k]||0)+(u.ak?.[k]||0)+(u.sk?.[k]||0);
/* Power before the floor at 0: Raid is added to this, so a unit at 0 power with Weakness and Raid 2 hits for 1 */
const pwr=(g,s,u)=>{let w=u.d.w+u.ax+u.xp-u.wk+u.adv+u.bw+u.tw+u.aw+u.sw;if(u.d.k.grit&&!u.mute||u.gr||g.tx&&xk(u,'grit')||(u.d.id=='SEC_029'&&up(u)))w+=u.dmg;if(u.d.id=='LOF_062')w+=nup(u);if(u.d.id=='HMW_066')w+=nf(g,s);if(u.d.id=='HMW_073'&&up(u))w++;if(u.d.id=='JTL_170')for(const q of g.P)for(const v of q.us)if(v.dmg>0)w++;if(!u.lead&&u.d.a.includes('Heroism')&&!u.d.k.grit&&!u.gr&&g.P[s].D.L.id=='HMW_006'&&g.P[s].dep&&g.P[s].us.some(v=>v.lead))w+=u.dmg;if(u.d.ar&&g.P[s].F.HMW_271)w+=g.P[s].F.HMW_271;return w};const pw=(g,s,u)=>{const w=pwr(g,s,u);return w<0?0:w};
const mhp=u=>(u.d.id=='LOF_062'?nup(u):u.d.id=='HMW_073'&&up(u)?1:0)+u.d.h+u.ax+u.xp-u.wk+u.bh+u.th+u.ah+u.sx;const rem=u=>mhp(u)-u.dmg;
const kw=(g,s,u,k)=>{if(u.cond&&g.att===u)return 0;const id=u.d.id;
 if(g.tx){if(u.mute||u.kl||u.no?.[k])return 0;if(xk(u,k))return 1}
 if(k=='sentinel'){if(u.sent)return 1;if(id=='ASH_030')return!up(u);if(id=='LAW_105')return up(u);if(id=='ASH_243')return!u.ex;if(id=='ASH_049')return!g.P[s].us.some(v=>v!==u&&!v.lead&&!v.d.ar)}
 if(k=='saboteur'&&(u.sb||id=='ASH_030'&&up(u)))return 1;if(k=='overwhelm'&&g.P[s].F.HMW_112)return 1;
 if((k=='ambush'||k=='overwhelm')&&id=='HMW_118'&&g.P[s].res>=6)return 1;
 if(k=='ambush'&&u.amb)return 1;
 if(k=='ambush'&&id!='IC27_067'&&g.P[s].us.some(v=>v.d.id=='IC27_067'))return 1;
 return u.d.k[k]||0};
/* Vader, Might of the Empire: Raid 1 for units that cost 3 or more, deployed or not */
const rst=(g,s,u)=>u.mute?0:u.d.rest+u.rs+(u.d.id=='HMW_066'?nf(g,s):0)+(u.d.id=='IC27_037'&&up(u)?2:0)+(g.tx?xk(u,'rest'):0);
const raid=(g,s,u)=>{if(!g.tx)return raid0(g,s,u);if(u.mute||u.kl)return 0;return xk(u,'swap')?rst(g,s,u):raid0(g,s,u)*(xk(u,'rdx')?2:1)};
const raid0=(g,s,u)=>(g.tx?xk(u,'raid'):0)+u.d.raid+u.rd+(!u.lead&&u.d.c>=3&&g.P[s].D.L.id=='HMW_007'?1:0)+(u.d.id=='SEC_171'?g.P[1-s].us.filter(v=>v.dmg>0).length:0)+g.P[s].fort;
function uval(g,s,u,w=pw(g,s,u)){const h=rem(u);if(h<=0)return 0;let v=W.one+w*W.pow+HP[Math.min(h,9)]*W.hp+u.sh*1.7+u.d.raid*.7+u.d.rest*.7;
 if(kw(g,s,u,'sentinel'))v+=W.sent;if(u.d.k.overwhelm)v+=.4;if(u.d.k.saboteur)v+=.4;if(u.cond)v*=.45;if(u.lock)v=v*.25-(u.lock==2?4:0);/* Shadow of Stygeon Prime also hurts its controller's base every round */if(u.debt)v*=.25;
 const id=u.d.id;v+=(EV[id]||0)+(u.d.T&&!u.mute?tval(u.d.T):0)+(g.tx&&(u.tk||u.sk)?.4*(xk(u,'overwhelm')+xk(u,'saboteur'))+.7*(Math.min(6,xk(u,'raid'))+Math.min(6,xk(u,'rest'))):0)+(u.ret>=0?-2:0)+(u.safe?.8:0)+u.rd*.7+u.rs*.7+u.sb*.4;if(id=='HMW_066')v+=nf(g,s)*.7;if(!u.ex)v+=W.rdy+w*W.rdw;return v}
/* What an ability written on a unit is worth while it stays in play */
const tval=T=>T.val??=Math.min(2.5,(T.ab?.atk?.length||0)*.8+(T.ab?.end?.length||0)*.8+(T.act?.length||0)*1+(T.ab?.regroup?.length||0)*1+(T.ab?.start?.length||0)*1+(T.ab?.die?.length||0)*-.3+(T.st?.filter(x=>!x.q.it).length||0)*1+['xatk','xdie','xplay','xenter','xup','xend','xbase'].reduce((a,k)=>a+(T.ab?.[k]?.length||0),0)*.9);
const EV={SEC_046:2,LAW_178:2,LAW_173:.8,LAW_174:1,LOF_130:.8,HMW_045:1,HMW_062:.8,JTL_237:3.5,JTL_240:1.5,ASH_146:1,HMW_115:.6,LAW_037:1.6,IC27_026:2,JTL_151:1,JTL_250:1.5,SEC_148:1,IC27_151:.7,JTL_162:1.5,ASH_153:1,HMW_044:.6,IC27_124:3,LAW_101:2,LAW_224:1.5,HMW_111:0,SEC_133:.8,IC27_102:.5,ASH_179:1,IC27_035:1,HMW_056:1,LOF_200:1.5,SEC_051:1.5};
// ---- effects
/* Disclose: the hand must show the listed aspect icons */
const shows=(g,s,need)=>{const n={};for(const a of need)n[a]=(n[a]||0)+1;for(const c of g.P[s].hand)for(const a of c.a)if(n[a])n[a]--;return Object.values(n).every(x=>!x)};
const E=s=>1-s;
function draw(g,s,n){const p=g.P[s];if(g.tx&&n>0){const k=n;draw0(g,s,n);p.dr+=k;if(!g.rg)for(const c of p.hand.slice(-k))c.T?.drawn?.(g,s);pev(g,'pdraw',s,{n:k});return}draw0(g,s,n)}
function draw0(g,s,n){const p=g.P[s];while(n--){if(p.deck.length)p.hand.push(p.deck.pop());else base(g,s,3,-1)}}
function heal(g,s,n){const p=g.P[s];if(p.noh)return;/* General Grievous stops healing only while he is alive */if(g.P.some(q=>q.us.some(u=>u.d.id=='HMW_159'&&rem(u)>0)))return;const k=Math.min(n,p.D.B.h-p.hp);if(k<=0)return;p.hp+=k;p.hd=1;for(const u of p.us)if(u.d.id=='IC27_026'){hit(g,s,k,{});break}}
function trig4(g,s,ex){const p=g.P[s];if(p.D.L.id!='HMW_011'||g.dep>6)return;const l=p.us.find(u=>u.lead);if(l||(!p.dep&&!p.lex)){if(!l)p.lex=1;g.dep++;ping(g,s,1,ex);g.dep--}}
function ncd(g,s){const p=g.P[s];if(p.D.L.id=='JTL_009'&&!p.dep&&!p.lex&&!g.boba){p.lex=1;g.boba=1;indirect(g,s,1);g.boba=0}}
function base(g,s,n,src,nc){if(n<=0)return;if(n>=5&&g.P[s].F.HMW_081){g.P[s].F.HMW_081--;draw(g,s,1);return}if(g.tx){if(g.P[s].pb){g.P[s].pb=0;return}for(const u of g.P[s].us)if(u.d.T?.cap&&!u.mute)n=Math.min(n,u.d.T.cap)}g.P[s].hp-=n;g.P[s].bd=1;if(g.tx&&g.win<0&&g.P[s].hp>0){pev(g,'pbase',s,{n});if(nc)pev(g,'pnc',s,{n})}if(g.P[s].hp<=0&&g.win<0)g.win=E(s);if(src>=0){if(n>=4)trig4(g,src,'base');if(nc)ncd(g,src)}}
function dmg(g,s,u,n,src,nc){if(n<=0||rem(u)<=0)return 0;if(g.tx){n=cut(g,s,u,n,src,nc);if(n<=0)return 0}if(u.sh){u.sh--;if(g.tx){g.P[s].ud=1;pev(g,'pud',s,{})}return 0}if(n>2||n>=rem(u)){const v=g.P[s].us.find(v=>v.d.id=='ASH_062'&&v!==u&&v.sh&&rem(v)>0);if(v){v.sh--;return 0}}const left=rem(u);u.dmg+=n;if(g.hold)(g.hold.q||(g.hold.q=[])).push(()=>dealt(g,s,u,n,src,nc,left));else dealt(g,s,u,n,src,nc,left);return n}
/* What damage on a unit sets off. Sidious counts the damage a unit actually took, not what was aimed at it */
function dealt(g,s,u,n,src,nc,left){hurt(g,s,u,n);if(g.tx&&nc)pev(g,'pnc',s,{n});if(src>=0){if(Math.min(n,left)>=4)trig4(g,src,u);if(nc)ncd(g,src)}}
/* Damage one effect deals to several units lands on all of them at once: what it sets off waits until every unit has taken its share */
function atOnce(g,f){if(g.hold)return f();const h=g.hold={q:null};let r;try{r=f()}finally{g.hold=null}if(h.q)for(const k of h.q)k();return r}
/* What follows damage landing on a unit, however it was dealt */
function hurt(g,s,u,n){u.hurt=1;const dead=rem(u)<=0;if(g.tx&&!dead){u.ld=u.dmg;emit(g,'hurt',s,u,{n});emit(g,'xhurt',s,u,{n},2)}if(!dead&&u.d.id=='HMW_156')base(g,E(s),2,s,1);
 if(!dead&&u.d.id=='HMW_166'&&u.ex&&g.P[s].hand.length>2){const p=g.P[s];const i=p.hand.reduce((b,x,i)=>p.D.cost[x.id]>p.D.cost[p.hand[b].id]?i:b,0);p.disc.push(p.hand.splice(i,1)[0]);u.ex=0}
 if(u.d.c<=3&&!u.lead&&g.dep<5){for(const v of g.P[s].us)if(v.d.id=='HMW_045'&&v!==u&&rem(v)>0){g.dep++;hit(g,s,1,{});g.dep--}}
 }
function pick(g,s,f,sc){let b=null,bv=-1e9;for(const u of g.P[s].us)if(rem(u)>0&&(!f||f(u))){const v=sc(u);if(v>bv){bv=v;b=u}}return b}
function best(g,s,n,f){return pick(g,E(s),f,u=>u.sh?1.5:n>=rem(u)?uval(g,E(s),u)+1:Math.min(n,rem(u))*.9+uval(g,E(s),u)*.02)}
/* Best target for -n/-n, which Shields don't stop */
function bestMinus(g,s,n,f){return pick(g,E(s),f,u=>n>=rem(u)?uval(g,E(s),u)+1:Math.min(n,rem(u))*.9+uval(g,E(s),u)*.02)}
function hit(g,s,n,o){const f=o.f,t=best(g,s,n,f);if(t){dmg(g,E(s),t,n,s,1);return t}return null}
function ping(g,s,n,ex){const t=pick(g,E(s),u=>u!==ex&&!u.sh&&rem(u)<=n,u=>uval(g,E(s),u));if(t)dmg(g,E(s),t,n,s,1);else if(ex!='base')base(g,E(s),n,s,1);else hit(g,s,n,{})}
function weak(g,s,n,f){const t=pick(g,E(s),f,u=>rem(u)<=n?uval(g,E(s),u)+2:2+uval(g,E(s),u)*.05);if(t)t.wk+=n;return t}
/* Annihilator: defeat an enemy unit, then every card with its name in that player's hand and deck is discarded. The deck keeps its order */
function anni(g,s,f){const t=kill(g,s,f);if(!t)return null;const q=g.P[E(s)];for(const k of['hand','deck']){const out=q[k].filter(d=>d.n==t.d.n);if(out.length){q[k]=q[k].filter(d=>d.n!=t.d.n);q.disc.push(...out)}}return t}
function kill(g,s,f){const t=pick(g,E(s),f,u=>uval(g,E(s),u));if(t)t.dmg=999;return t}
/* Gallius Rax: +2/+2 for other units with two or more different keywords */
const kws=(g,s,u)=>Object.keys(u.d.k).length+(raid(g,s,u)>0?1:0)+(u.d.rest+u.rs>0?1:0);
function auras(g){if(!g.noax)for(const s of[0,1]){const U=g.P[s].us,r=U.find(v=>v.d.id=='ASH_100'&&rem(v)>0);for(const u of U)u.ax=r&&u!==r&&kws(g,s,u)>1?2:0}if(g.tx)stats(g)}
function settle(g){for(let it=0;it<12;it++){let any=0;auras(g);const hk=[0,0];for(const s of[g.cur,E(g.cur)]){const p=g.P[s];for(let i=0;i<p.us.length;i++){const u=p.us[i];if(rem(u)>0)continue;if(g.tx&&saved(g,s,u)){any=1;i=-1;continue}any=1;p.us.splice(i--,1);if(u.d.id=='LOF_130'&&!u.mute)hk[s]++;
  if(u.lead){p.dep=0;p.ep=1;p.lex=1;/* the vehicle a leader was piloting goes to its owner's discard pile, unless it is a token */if(u.pilot&&!u.d.tok)g.P[u.own>=0?u.own:s].disc.push(u.d);}else if(!u.d.tok)g.P[u.own>=0?u.own:s].disc.push(u.d);
  for(const x of u.upg){(u.eu?.includes(x)?g.P[E(s)]:p).disc.push(x.unit||x);if(x.id=='SEC_039')kill(g,s,v=>nl(v)&&rem(v)<=3)}
  p.lost=1;const e=E(s),q=g.P[e];if(g.tx){p.dl=[...p.dl,u.d];if(g.att===u)p.da=1;if(u.lead)g.P[0].ldd=g.P[1].ldd=1;if(nup(u)){p.ud=1;pev(g,'pud',s,{})}}
  for(let k=0;k<hk[e];k++)base(g,s,1,e,1);for(const v of q.us){if(v.d.id=='LOF_130')base(g,s,1,e,1);if(v.d.id=='SEC_051'){const t=q.us.reduce((a,b)=>uval(g,e,b)>uval(g,e,a)?b:a);t.xp++}if(v.d.id=='HMW_062'&&u.wk&&!q.vindi){q.vindi=1;weak(g,e,1)}}
  p.nd=(p.nd||0)+1;const nd=g.tx&&g.P.some(q=>q.us.some(v=>v.d.T?.nodie&&!v.mute));if(!nd&&!hush(g,s,u.d.id)&&!u.mute)DIE[u.d.id]?.(g,s,u);if(g.tx){if(!nd)emit(g,'die',s,u,{cb:!g.mid&&(g.att===u||g.dfn===u)},1);free(g,u)}}}if(!any)return}}
/* Resources are a count (res), plus which cards they are (rs) and the Plot cards among them (pl) */
const rput=(p,c)=>{p.res++;p.rs=[...(p.rs||NOU),c];if(c.plot)p.pl=[...p.pl,c]},rtop=p=>{if(p.deck.length)rput(p,p.deck.pop())};
/* Takes the resource that scores highest out of play and returns the card */
function takeRes(p,f,v){let L=p.rs||NOU;if(L.length>p.res)L=L.slice(L.length-p.res);let b=-1;L.forEach((c,i)=>{if((!f||f(c))&&(b<0||v(c)>v(L[b])))b=i});p.rs=L;if(b<0)return null;const c=L[b];p.rs=L.filter((_,i)=>i!=b);p.res--;if(p.rd>p.res)p.rd=p.res;if(c.plot){const i=p.pl.indexOf(c);if(i>=0)p.pl=p.pl.filter((_,j)=>j!=i)}return c}
function mill(g,s){const p=g.P[s];if(!p.deck.length)return null;const c=p.deck.pop();p.disc.push(c);p.dc=1;if(g.tx){offd(g,s,c);pev(g,'pmill',s,{card:c})}return c}
function discard(g,s,rand){const p=g.P[s];if(!p.hand.length)return null;let i=0;if(rand)i=Math.min(p.hand.length-1,rnd()*p.hand.length|0);else for(let k=1;k<p.hand.length;k++)if(hv(p,p.hand[k])<hv(p,p.hand[i]))i=k;const c=p.hand.splice(i,1)[0];p.disc.push(c);p.dc=1;if(g.tx){offd(g,s,c,1);pev(g,'pdisc',s,{card:c})}return c}
const hv=(p,c)=>-Math.abs(p.D.cost[c.id]-p.res-1);
function enter(g,s,d,o={}){const u=mk(d);if(o.amb)u.amb=1;if(o.rdy||d.id=='HMW_203')u.ex=0;if(d.k.shielded&&!o.back){u.sh++;g.P[s].tg=1}g.P[s].us.push(u);return u}
function tok(g,s,d){const u=enter(g,s,d);if(g.tx)emit(g,'xmake',s,u,{},2);return u}
/* Persecutor: 3 damage to each unit in the arena where it helps most */
const law178=(g,s)=>{let b=-1,bv=0;for(const a of[0,1]){let v=0;for(const q of[0,1])for(const u of g.P[q].us)if(u.d.ar==a&&rem(u)>0&&!u.sh){const x=3>=rem(u)?uval(g,q,u)+1:2.4;v+=q==s?-x:x}if(v>bv){bv=v;b=a}}if(b>=0)atOnce(g,()=>{for(const q of[0,1])for(const u of[...g.P[q].us])if(u.d.ar==b)dmg(g,q,u,3,q==s?-1:s,q!=s)})};
const DIE={IC27_116:(g,s)=>draw(g,s,1),LAW_189:(g,s)=>base(g,E(s),2,s,1),HMW_202:(g,s)=>inf(g,s),IC27_099:(g,s)=>{const t=pick(g,s,u=>u.ex&&u.d.tr.includes('IMPERIAL'),u=>pw(g,s,u));if(t)t.ex=0},LAW_097:(g,s)=>heal(g,s,2),IC27_015:(g,s)=>heal(g,s,2),LOF_057:(g,s)=>{const p=g.P[s];const k=p.deck.slice(-5).findIndex(c=>c.tr.includes('FORCE')&&c.t=='Unit');if(k>=0){const i=Math.max(0,p.deck.length-5)+k;p.hand.push(p.deck.splice(i,1)[0])}},
 ASH_097:(g,s)=>{const p=g.P[s];let b=-1;p.disc.forEach((c,i)=>{if(!c.u&&c.t=='Unit'&&c.tr.includes('IMPERIAL')&&(b<0||c.c>p.disc[b].c))b=i});if(b>=0)p.hand.push(p.disc.splice(b,1)[0])},
 JTL_162:(g,s)=>indirect(g,s,3),SEC_148:(g,s)=>{if(shows(g,s,['Aggression','Heroism']))tok(g,s,SPY).ex=0},ASH_153:(g,s)=>hit(g,s,2,{}),SEC_094:(g,s)=>{if(shows(g,s,['Command','Command','Heroism']))draw(g,s,1)},HMW_044:(g,s)=>{const p=g.P[s];if(p.res<g.P[E(s)].res&&p.hand.length>1){discard(g,s);rput(p,p.disc.pop());rtop(p)}},
 IC27_124:(g,s)=>{atOnce(g,()=>{for(const u of g.P[E(s)].us)dmg(g,E(s),u,5,s,1)});base(g,E(s),5,s,1)},LOF_200:(g,s)=>{const t=pick(g,E(s),u=>!u.lead&&!u.d.ar,u=>uval(g,E(s),u));if(t){const q=g.P[E(s)];q.us.splice(q.us.indexOf(t),1);drop(g,E(s),t);if(!t.d.tok)g.P[t.own>=0?t.own:E(s)].deck.push(t.d)}},
 HMW_056:(g,s)=>{const p=g.P[s],i=p.disc.lastIndexOf(DEF.HMW_056);if(i>=0){p.disc.splice(i,1);p.deck.push(DEF.HMW_056);heal(g,s,2)}},JTL_041:(g,s)=>anni(g,s,u=>!u.lead)};
const bounce=(g,s,mx)=>{const e=E(s),t=pick(g,e,u=>!u.lead&&u.d.c<=mx,u=>uval(g,e,u));if(t){const q=g.P[e];q.us.splice(q.us.indexOf(t),1);drop(g,e,t);if(!t.d.tok)g.P[t.own>=0?t.own:e].hand.push(t.d)}return t};
const myBest=(g,s,f)=>pick(g,s,f,u=>uval(g,s,u));
const exh=(g,s,f)=>{const t=pick(g,E(s),u=>!u.ex&&(!f||f(u)),u=>pw(g,E(s),u));if(t)t.ex=1;return t};
const xatk=(g,s,o={},f)=>{ // extra attack from an effect
 let b=null,bv=0;for(const u of g.P[s].us){if(u.ex&&!o.evenEx||f&&!f(u)||rem(u)<=0)continue;const sb=u.sb;if(o.sab)u.sb=1;for(const t of targets(g,s,u,o.noBase)){const v=avalue(g,s,u,t,o);if(v>bv){bv=v;b=[u,t]}}u.sb=sb}if(b){const sb=b[0].sb;if(o.sab)b[0].sb=1;attack(g,s,b[0],b[1],o);b[0].sb=sb}};
const avalue=(g,s,u,t,o={})=>{const w=pw(g,s,u)+raid(g,s,u)+(o.tw||0),e=E(s);if(!t)return w*1.3+(w>=g.P[e].hp?500:0);const k=!t.sh&&w>=rem(t),r=!u.sh&&pw(g,e,t)>=rem(u);if(r&&u.d.id=='IC27_142')return-uval(g,s,u);return(k?uval(g,e,t)+.5:Math.min(w,rem(t))*.7)-(r?uval(g,s,u):u.sh?1:pw(g,e,t)*.6)};
/* Experience goes where it adds the most, which counts bonuses for being upgraded */
const inf=(g,s)=>{const t=best(g,s,2);if(t){dmg(g,E(s),t,1,s,1);t.wk++}};
const xpBest=(g,s,f)=>{const t=pick(g,s,f,u=>{const a=uval(g,s,u);u.xp++;const b=uval(g,s,u);u.xp--;return b-a+(u.d.id=='IC27_037'&&!up(u)?1.4:0)+(u.ex?0:.3)});if(t){t.xp++;g.P[s].tg=1}return t};
/* Qui-Gon Jinn, Influencing Chance: put the most useful of the top three cards on top */
const sort3=(g,s)=>{const p=g.P[s],top=p.deck.splice(-3).sort((a,b)=>hv(p,a)-hv(p,b));p.deck.push(...top)};
const cards2=(g,s)=>draw(g,s,1);
const PLAY={LAW_237:sort3,LAW_078:(g,s)=>PLAY.SEC_163(g,s),IC27_116:cards2,HMW_230:(g,s)=>{if(kbase(g,s,'Tatooine')||g.P[s].us.filter(u=>u.d.tr.includes('TUSKEN')).length>1)exh(g,s,u=>!u.d.ar)},LAW_083:(g,s)=>{const p=g.P[s],q=g.P[E(s)];if(p.hand.length<q.hand.length)draw(g,s,1);if(p.res<q.res)rtop(p)},HMW_221:(g,s)=>{const t=pick(g,s,u=>!u.d.k.sentinel,rem);if(t)t.sent=1},HMW_222:(g,s)=>{if(!kbase(g,s,'Tatooine'))return;const e=E(s);for(const u of g.P[e].us){const i=u.upg.findIndex(x=>x.c<=3);if(i>=0){const d=u.upg[i];u.upg=u.upg.filter((_,k)=>k!=i);u.bw-=d.w;u.bh-=d.h;u.ups--;g.P[e].hand.push(d);return}}},JTL_170:(g,s)=>{atOnce(g,()=>{for(const u of[...g.P[E(s)].us])dmg(g,E(s),u,1,s,1)})},IC27_143:(g,s,u)=>xatk(g,s,{},v=>v!==u),SEC_171:(g,s)=>hit(g,s,1,{}),HMW_202:inf,IC27_082:(g,s)=>hit(g,s,3,{f:u=>!u.d.ar}),HMW_035:(g,s)=>{const m=myBest(g,s);if(m){m.sh++;g.P[s].tg=1}xatk(g,s,{evenEx:1,noBase:1})},HMW_186:(g,s)=>{base(g,E(s),2,s,1);hit(g,s,2,{})},ASH_176:(g,s,u)=>{const t=hit(g,s,3,{f:v=>!v.d.ar});if(t&&rem(t)<=0)u.adv+=3},IC27_092:(g,s)=>{const p=g.P[s];if(p.deck.length){p.deck.pop();p.res++}},HMW_158:(g,s,u)=>{const t=pick(g,s,v=>v.d.id=='HMW_156'&&rem(v)>4&&!v.sh,rem)||u;dmg(g,s,t,4,s,1)},LAW_178:law178,IC27_108:(g,s,u)=>{if(g.P[s].us.length<g.P[E(s)].us.length)u.ex=0},LOF_070:(g,s)=>{const p=g.P[s];let n=0;if(p.disc.some(c=>c.a.includes('Villainy')))n++;if(p.disc.some(c=>c.a.includes('Heroism')))n++;while(n--){const t=bestMinus(g,s,3);if(t)t.th-=3,t.tw-=3,settle(g)}},
 LAW_039:(g,s,u)=>{u.xp++;hit(g,s,pw(g,s,u),{f:v=>!v.d.ar})},HMW_062:(g,s)=>weak(g,s,1),ASH_053:(g,s)=>{let l=6;for(;;){const t=pick(g,E(s),u=>!u.lead&&rem(u)<=l,u=>uval(g,E(s),u)-rem(u)*.9);if(!t)break;l-=rem(t);t.dmg=999;tok(g,s,MANDO)}},
 JTL_041:(g,s)=>anni(g,s),SEC_037:(g,s)=>{const t=shows(g,s,['Vigilance','Vigilance','Villainy'])&&pick(g,E(s),u=>1,u=>uval(g,E(s),u));if(t){t.ex=1;t.lock=1}},HMW_036:(g,s,u)=>{const p=g.P[s];while(p.rd>=3&&g.P[E(s)].us.some(v=>rem(v)>0)){p.rd-=3;hit(g,s,pw(g,s,u),{})}},LAW_101:law101,
 HMW_110:(g,s)=>{const e=E(s),t=pick(g,e,u=>!u.lead&&u.d.c<=3&&rem(u)>2&&!(u.d.u&&g.P[s].us.some(v=>v.d.full==u.d.full)),u=>uval(g,e,u));if(t){const q=g.P[e];q.us.splice(q.us.indexOf(t),1);t.own=t.own>=0?t.own:e;t.wk+=2;flip(t);g.P[s].us.push(t)}},
 ASH_133:trask,ASH_148:(g,s)=>{const c=discard(g,E(s));if(c){let n=c.c;while(n>0){const t=pick(g,E(s),u=>!u.sh&&rem(u)<=n,u=>uval(g,E(s),u)/rem(u));if(!t){hit(g,s,n,{});break}const r=rem(t);n-=r;dmg(g,E(s),t,r,s,1)}}},
 LAW_191:skeen,JTL_143:(g,s)=>indirect(g,s,4),
 HMW_042:(g,s,u)=>{const t=pick(g,s,v=>v!==u&&v.ex&&!v.lock,v=>pw(g,s,v));if(t){t.ex=0;heal(g,s,t.d.c)}},/* Supreme Leader Snoke: all the damage first, then a card for each friendly unit it defeated, then whatever the damage set off */IC27_109:(g,s,u)=>{atOnce(g,()=>{let n=0;for(const q of[0,1])for(const v of[...g.P[q].us])if(v!==u){dmg(g,q,v,4,q==s?-1:s,q!=s);if(q==s&&rem(v)<=0)n++}if(n)draw(g,s,n)})},
 SEC_163:(g,s)=>{const e=E(s),mine=d=>d.w+d.h+2,far=u=>(u.eu||NOU).filter(d=>u.upg.includes(d));const r=pick(g,e,u=>u.upg.some(d=>!far(u).includes(d)),u=>Math.max(...u.upg.filter(d=>!far(u).includes(d)).map(mine))),f=pick(g,s,u=>far(u).length>0,u=>uval(g,s,u)+9);if(f){stripUp(g,s,f,{d:far(f)[0]});return}if(r&&!(r.sh&&mine(r.upg[0])<3)){const d=r.upg.filter(d=>!far(r).includes(d)).sort((x,y)=>mine(y)-mine(x))[0];stripUp(g,e,r,{d});return}const t=pick(g,E(s),u=>u.sh||u.xp||u.adv,u=>u.sh*2+u.xp);if(t){t.sh?t.sh--:t.xp?t.xp--:t.adv--}else{const m=pick(g,s,u=>u.wk||u.cond,u=>uval(g,s,u));if(m)m.cond?m.cond=0:m.wk--}},
 HMW_177:(g,s,u)=>{if(kbase(g,s,'Endor')||g.P[s].us.some(v=>v!==u&&v.d.tr.includes('EWOK'))){base(g,E(s),1,s,1);hit(g,s,1,{})}},SEC_172:(g,s)=>xatk(g,s),
 JTL_240:fire,HMW_159:(g,s)=>base(g,E(s),4,s,1),JTL_140:(g,s)=>{const h=new Set;for(let i=0;i<3;i++){const t=best(g,s,1,u=>!h.has(u));if(t){h.add(t);dmg(g,E(s),t,1,s,1)}}},ASH_146:just,
 LAW_075:(g,s)=>{const t=exh(g,s);if(t&&t.d.c<=3)discard(g,E(s))},ASH_194:(g,s)=>{if(!hit(g,s,1,{f:u=>u.d.ar})){const t=pick(g,s,u=>u.d.ar,u=>u.sh?9:rem(u)>1?rem(u):-9);if(t)dmg(g,s,t,1,s,1)}},
 HMW_046:(g,s)=>hit(g,s,g.P[s].res-3,{f:u=>!u.d.ar}),HMW_043:(g,s)=>{const p=g.P[s];const top=p.deck.splice(-8);const l=top.filter(c=>c.t=='Unit'&&c.c<=4).sort((a,b)=>b.c-a.c).slice(0,2);for(const c of l)top.splice(top.indexOf(c),1);p.deck.unshift(...top);for(const c of l){const v=playUnit(g,s,c);dmg(g,s,v,2,-1);settle(g)}},
 IC27_110:(g,s)=>base(g,E(s),g.P[E(s)].hp>>1,s,1),HMW_204:(g,s)=>{const p=g.P[s];let b=-1;p.disc.forEach((c,i)=>{if(c.t=='Unit'&&(p.D.cost[c.id]||c.c)-3<=p.rd&&(b<0||c.c>p.disc[b].c))b=i});if(b>=0){const c=p.disc.splice(b,1)[0];p.rd-=Math.max(0,(p.D.cost[c.id]||c.c)-3);playUnit(g,s,c,{rdy:1}).debt=1}},
 HMW_152:(g,s)=>tok(g,E(s),BEAST),ASH_179:(g,s)=>{base(g,s,5,-1);const t=best(g,s,10,u=>!u.d.ar);if(t){dmg(g,E(s),t,5,s,1);dmg(g,E(s),t,5,s,1)}},
 JTL_096:(g,s,u)=>{const p=g.P[s];if(p.rd>=2){p.rd-=2;u.xp+=2;u.gnd=1}},HMW_165:(g,s,u)=>{const t=pick(g,s,v=>v!==u&&v.ex&&!v.lock&&pw(g,s,v)<=3,v=>pw(g,s,v)+raid(g,s,v));if(t)t.ex=0},HMW_130:(g,s)=>hit(g,s,1,{f:u=>!u.d.ar}),
 JTL_153:(g,s)=>hit(g,s,g.P[s].hand.length,{}),LOF_100:(g,s)=>{const p=g.P[s];const top=p.deck.splice(-7);const l=top.filter(c=>c.t=='Unit'&&p.D.cost[c.id]-3<=p.rd).sort((a,b)=>b.c-a.c)[0];if(l){top.splice(top.indexOf(l),1);p.rd-=Math.max(0,p.D.cost[l.id]-3)}p.deck.unshift(...top);if(l)playUnit(g,s,l)},
 IC27_077:(g,s,u)=>xatk(g,s,{evenEx:1,noBase:1,over:1},v=>v!==u),IC27_119:(g,s)=>{const a=mill(g,E(s)),b=mill(g,E(s));if(a&&b)hit(g,s,Math.abs(a.c-b.c),{})},
 SEC_051:(g,s)=>{for(const u of g.P[E(s)].us)u.th-=3,u.tw-=3},LAW_089:(g,s)=>bounce(g,s,2),LAW_224:lib,IC27_039:(g,s)=>kill(g,s,u=>u.d.c<=3&&!u.lead),IC27_163:(g,s)=>{for(const u of g.P[E(s)].us)u.tw-=7},HMW_078:(g,s,u)=>{kill(g,s,v=>v.atkB&&!v.lead)}};
function law101(g,s){let b=null,bv=0;for(const a of['Vigilance','Command','Aggression','Cunning','Villainy','Heroism']){let v=0;for(const u of g.P[E(s)].us)if(u.d.a.includes(a))v+=rem(u)<=2?uval(g,E(s),u):2;if(v>bv){bv=v;b=a}}if(b)for(const u of g.P[E(s)].us)if(u.d.a.includes(b))u.th-=2,u.tw-=2}
function indirect(g,s,n){ // s deals n; the defender assigns it between base and sturdy units
 if(g.tx){g.P[s].indir=1;for(const u of g.P[s].us)n+=u.d.T?.ind||0}
 const e=E(s),q=g.P[e];let toBase=0;const m=new Map;
 if(g.P[s].us.some(u=>u.d.id=='JTL_143'&&rem(u)>0)){while(n>0&&q.hp>n){const t=pick(g,e,u=>!m.has(u)&&rem(u)<=n,u=>uval(g,e,u)/rem(u));if(!t||uval(g,e,t)<rem(t)*1.25)break;m.set(t,rem(t));n-=rem(t)}toBase=n}
 else for(let i=0;i<n;i++){let b=null,bv=1.25+(q.hp-toBase<15?.9:0);for(const u of q.us){/* a unit already defeated can't soak it up */if(rem(u)<=0)continue;const r=rem(u)-(m.get(u)||0);const v=r<=1?uval(g,e,u):r<=2?1.8:r<=3?1.15:.8;if(v<bv){bv=v;b=u}}if(b)m.set(b,(m.get(b)||0)+1);else toBase++}
 for(const[u,k]of m){const left=rem(u);u.dmg+=k;hurt(g,e,u,k);if(Math.min(k,left)>=4)trig4(g,s,u)}if(toBase)base(g,e,toBase,s,0);ncd(g,s)}
function trask(g,s){const p=g.P[s];let b=-1;p.disc.forEach((c,i)=>{if(c.t=='Unit'&&c.c<=7&&(b<0||c.c>p.disc[b].c))b=i});if(b>=0)p.hand.push(p.disc.splice(b,1)[0])}
function skeen(g,s){const q=g.P[E(s)];if(q.cr){q.cr--;hit(g,s,1,{})}}
function fire(g,s){indirect(g,s,g.P[s].D.L.id=='JTL_009'?2:1)}
function just(g,s,u){const t=hit(g,s,1,{});if(t&&rem(t)<=0)u.adv++}
function lib(g,s){const t=exh(g,s);if(t){t.sh=t.xp=t.adv=0}}
/* Galen Erso: while he's in play, one named card of the opponent's loses its abilities */
const named=D=>{if(D.nm)return D.nm;const n={};let b=null,bv=0;for(const d of D.main){n[d.id]=(n[d.id]||0)+1;const v=n[d.id]*((EVT[d.id]||UPG[d.id])?d.c+2:(PLAY[d.id]||ATK[d.id])?d.c*.7+1:d.k.sentinel?1:0);if(v>bv){bv=v;b=d.id}}return D.nm=b||'none'};
const hush=(g,s,id)=>g.P[1-s].us.some(u=>u.d.id=='SEC_046'&&rem(u)>0)&&named(g.P[s].D)==id;
const jar=(g,s)=>{if(!g.P[s].tg)return;ping(g,s,1);heal(g,s,1)};
const ATK={LAW_237:sort3,HMW_209:(g,s)=>{const p=g.P[s];if(p.rd<p.res)p.rd++},HMW_210:(g,s,u)=>{u.sent=1},SEC_171:(g,s)=>hit(g,s,1,{}),ASH_072:(g,s,u)=>{if(rem(u)>=3)draw(g,s,1)},LAW_006:(g,s)=>{if(xpBest(g,s))g.P[E(s)].cr++},IC27_002:(g,s)=>xpBest(g,s,u=>u.dmg>0),HMW_005:jar,IC27_104:(g,s)=>{for(const q of[0,1])if(g.P[q].hand.length>3)discard(g,q)},LAW_178:law178,IC27_035:(g,s)=>{const t=pick(g,E(s),u=>!u.ex&&!u.np,u=>pw(g,E(s),u));if(t)t.np=1},ASH_099:(g,s,u)=>{u.sent=1},LAW_037:(g,s,u)=>u.xp++,HMW_064:(g,s)=>hit(g,s,1,{f:up}),LAW_101:law101,ASH_133:trask,LAW_191:skeen,LAW_173:(g,s)=>{const c=mill(g,s);if(c?.a.includes('Aggression'))hit(g,s,1,{f:u=>!u.d.ar})},LAW_174:(g,s)=>{const p=g.P[s],i=p.disc.findIndex(c=>c.a.includes('Aggression'));if(i>=0){p.deck.unshift(p.disc.splice(i,1)[0]);base(g,E(s),1,s,1)}},
 JTL_240:fire,ASH_146:just,JTL_237:(g,s)=>indirect(g,s,3),SEC_133:(g,s)=>{if(!shows(g,s,['Aggression','Aggression','Villainy']))return;const q=g.P[E(s)];if(q.hand.length>3)discard(g,E(s));else hit(g,s,2,{})},IC27_102:(g,s,u)=>{const m=pick(g,s,v=>!v.d.ar&&(rem(v)>1||v.sh),v=>rem(v))||u;dmg(g,s,m,1,-1);hit(g,s,1,{f:v=>!v.d.ar})},
 ASH_179:(g,s)=>base(g,E(s),Math.floor((g.P[s].D.B.h-g.P[s].hp)/5),s,1),JTL_151:(g,s)=>hit(g,s,2,{f:u=>u.dmg>0}),JTL_250:(g,s)=>{const U=g.P[s].us;if(U.some(u=>u.d.a.includes('Vigilance')))heal(g,s,2);if(U.some(u=>u.d.a.includes('Command')))myBest(g,s).xp++;if(U.some(u=>u.d.a.includes('Aggression')))ping(g,s,1)},
 IC27_081:(g,s,u)=>{u.xp++;g.P[s].tg=1},LAW_224:lib,IC27_151:(g,s)=>{const p=g.P[s];if(p.rd<p.res)p.rd++;else hit(g,s,1,{f:u=>!u.d.ar})},SEC_204:(g,s)=>{const t=pick(g,E(s),u=>u.ex&&!u.lock,u=>-pw(g,E(s),u));if(t)t.ex=0},
 HMW_003:(g,s)=>weak(g,s,1),HMW_015:(g,s)=>hit(g,s,2,{f:u=>u.sh||u.wk||u.xp||u.adv}),HMW_014:(g,s)=>{if(g.P[s].us.some(u=>u.d.c<=3&&!u.lead))draw(g,s,1)}};
const fight=(g,s,o={})=>{let b=null,bv=-1e9;for(const u of g.P[s].us){if(rem(u)<=0||o.f&&!o.f(u))continue;const w=o.rv?raid(g,s,u):(o.hp?rem(u):pw(g,s,u))+(o.xp||0);if(w<=0)continue;const t=best(g,s,w,v=>!o.ar||ar(v)==ar(u));if(!t)continue;const v=(t.sh?1.5:w>=rem(t)?uval(g,E(s),t):w*.8)+(o.breach&&u.d.k.overwhelm?Math.max(0,w-rem(t)):0);if(v>bv){bv=v;b=[u,t,w]}}
 if(!b)return 0;if(o.xp)b[0].xp++;const r=rem(b[1]),sh=b[1].sh;dmg(g,E(s),b[1],b[2],s,1);if(o.breach&&kw(g,s,b[0],'overwhelm')&&!sh&&b[2]>r)base(g,E(s),b[2]-r,s,1);return 1};
const nl=u=>!u.lead&&!u.upg.some(x=>x.id=='ASH_135');const ar=u=>u.gnd?0:u.d.ar;
const EVT={HMW_192:(g,s)=>fight(g,s,{rv:1}),IC27_176:(g,s)=>{if(!g.P[s].us.some(u=>!u.ex))return 0;xatk(g,s,{tw:2,sab:1});return 1},ASH_185:(g,s)=>{if(!g.P[s].us.some(u=>rem(u)>0&&pw(g,s,u)>3))return 0;draw(g,s,2);return 1},/* Lost and Forgotten: the unit is gone before the heal, so a defeated General Grievous no longer stops it */LAW_133:(g,s)=>{if(!kill(g,s,nl))return 0;settle(g);heal(g,s,3);return 1},/* No Glory, Only Results takes control first, so When Defeated works for the player who played it */JTL_043:(g,s)=>{const e=E(s),q=g.P[e],t=pick(g,e,nl,u=>uval(g,e,u)-(u.d.id=='JTL_221'?6:0));if(!t)return 0;q.us.splice(q.us.indexOf(t),1);if(t.own<0)t.own=e;flip(t);g.P[s].us=[...g.P[s].us,t];t.dmg=999;return 1},JTL_078:(g,s)=>!!kill(g,s,u=>nl(u)&&(u.d.tr.includes('VEHICLE')||u.d.id=='tie'||u.d.id=='xwing')),SEC_078:(g,s)=>{for(const p of g.P)for(const u of p.us)if(u.d.ar)u.dmg=999;return 1},
 /* Single Reactor Ignition: the base takes its damage before any When Defeated ability works */LAW_044:(g,s)=>{const n=g.P[E(s)].us.length;for(const p of g.P)for(const u of p.us)u.dmg=999;base(g,E(s),n,s,1);settle(g);return 1},JTL_144:(g,s)=>{const t=pick(g,E(s),u=>nl(u)&&!u.sh&&rem(u)>2,u=>rem(u)*1.1);if(!t)return 0;dmg(g,E(s),t,rem(t)-1,s,1);return 1},
 IC27_136:(g,s)=>!!hit(g,s,4,{}),HMW_100:(g,s)=>!!weak(g,s,kbase(g,s,'Naboo')?2:1),HMW_193:(g,s)=>{const t=hit(g,s,1,{});settle(g);if(kbase(g,s,'Endor')){xatk(g,s,{tw:2});return 1}return!!t},SEC_183:(g,s)=>atOnce(g,()=>{let n=0;for(const q of[0,1])for(const u of g.P[q].us)if(u.dmg>0){dmg(g,q,u,3,q==s?-1:s,q!=s);n=1}return n}),
 LAW_217:(g,s)=>{const t=exh(g,s);if(!t)return 0;const q=g.P[E(s)],i=q.hand.findIndex(c=>c.a.some(a=>t.d.a.includes(a)));if(i>=0)q.disc.push(q.hand.splice(i,1)[0]);return 1},IC27_168:(g,s)=>{const z=E(s),q=g.P[z];if(q.hand.length){let i=0;for(let k=1;k<q.hand.length;k++)if(hv(q,q.hand[k])>hv(q,q.hand[i]))i=k;const c=q.hand.splice(i,1)[0];q.disc.push(c);q.dc=1;if(g.tx){offd(g,z,c,1);pev(g,'pdisc',z,{card:c})}draw(g,z,1)}const t=exh(g,s);xatk(g,s,{tw:3});return 1},HMW_207:(g,s)=>{const t=pick(g,E(s),u=>1,u=>(u.sh?1:rem(u)<=1?uval(g,E(s),u):1)+(u.ex?0:pw(g,E(s),u)*.5));if(!t)return 0;dmg(g,E(s),t,1,s,1);t.ex=1;return 1},
 HMW_151:(g,s)=>{if(kbase(g,s,'Kashyyyk'))fight(g,s);g.P[s].res++;g.keep=1;return 1},HMW_114:(g,s)=>fight(g,s,{ar:1,breach:1}),LAW_168:(g,s)=>fight(g,s,{ar:1,xp:1}),LOF_128:(g,s)=>fight(g,s,{hp:1,f:u=>!u.d.tr.includes('VEHICLE')}),
 IC27_030:(g,s)=>{const t=pick(g,E(s),nl,u=>uval(g,E(s),u));if(!t)return 0;const w=pw(g,E(s),t);t.dmg=999;base(g,s,w,-1);return 1},HMW_102:(g,s)=>!!kill(g,s,u=>nl(u)&&pw(g,E(s),u)<=4),
 IC27_044:(g,s)=>{const t=bestMinus(g,s,4,u=>u.fresh);if(!t)return 0;t.th-=4;t.tw-=4;return 1},IC27_166:(g,s)=>{const t=bounce(g,s,99);const m=myBest(g,s);if(m)m.sh++;return!!t},HMW_218:(g,s)=>{const e=E(s),t=pick(g,e,nl,u=>uval(g,e,u));if(!t)return 0;const q=g.P[e];q.us.splice(q.us.indexOf(t),1);drop(g,e,t);/* the owner chooses, and takes the top */if(!t.d.tok)g.P[t.own>=0?t.own:e].deck.push(t.d);return 1}};
const isAtt=d=>ATT.has(d.id)||d.t=='Upgrade'&&!UPG[d.id]&&!FT.has(d.id)&&!!TX&&!byHand(by[d.id])&&!(d.fz??=/\bFortify\b/.test(d.x));
/* Cost now: printed cost and penalties, the card's own discount, waiting "next card" effects, and units that change costs */
const cst=(g,s,d)=>{if(!g.tx)return cst0(g,s,d);const p=g.P[s];let c=(p.D.cost[d.id]??p.D.costOf(d))+(d.T?.less?.(g,s)||0);for(const x of p.nx)if(x.less&&x.f(d))c-=x.less;for(const u of p.us)for(const T of Ts(u))if(T?.cs)for(const f of T.cs)c+=f(g,s,d,c);for(const T of srcs(p))if(T.cs)for(const f of T.cs)c+=f(g,s,d,c);return Math.max(0,c)};
/* "The next card you play": uses up what applies and returns what it gives */
const takeNx=(g,s,d)=>{const p=g.P[s],o={do:[]};if(!p.nx.length)return o;p.nx=p.nx.filter(x=>{if(!x.f(d))return 1;if(x.amb)o.amb=1;if(x.rdy)o.rdy=1;if(x.do)o.do.push(x.do);return x.keep});return o};
const cst0=(g,s,d)=>d.T?.less?Math.max(0,g.P[s].D.cost[d.id]+d.T.less(g,s)):g.P[s].D.cost[d.id];
const plc=(p,d)=>d.T.pilot.c+2*d.T.pilot.a.filter(a=>!p.D.L.a.includes(a)&&!p.D.B.a.includes(a)).length;
const okAt=(d,u,g,s,en)=>!(d.T?.at&&g&&!TX.ok(d.T.at,g,s,{},en?E(s):s,u))&&!(/non-Vehicle/.test(d.x)&&u.d.tr.includes('VEHICLE'))&&!(/unique non-Vehicle/.test(d.x)&&!u.d.u)&&!(/3 or less power/.test(d.x)&&u.d.w+u.xp+u.bw>3);
const ucost=(g,s,d,u)=>Math.max(0,cst(g,s,d)-(d.T?.lu?.(g,s,u)||0)-(d.id=='LAW_129'&&u.d.u?1:0)-(u.d.id=='LOF_058'&&!(u.once&2)?1:0));
const ATT=new Set(['IC27_111','LOF_040','LAW_129','ASH_087','ASH_086','LOF_238','ASH_182','IC27_052','IC27_133','HMW_252','ASH_135','IC27_093','ASH_055','SEC_039','HMW_190','HMW_191','HMW_096','HMW_097','ASH_199','HMW_235']);
const FT=new Set(['HMW_070','HMW_112','HMW_271','HMW_206','HMW_172','HMW_081']);
function attach(g,s,d,u){u.upg=[...u.upg,d];u.bw+=d.w;u.bh+=d.h;u.ups++;const id=d.id,p=g.P[s];if(d.T){auras(g);emit(g,'upplay',s,u,{},0,d.T);emit(g,'play',s,u,{},0,d.T)}if(g.tx)emit(g,'xup',s,u,{},2);
 if(id=='IC27_111')u.bf=1;if(id=='IC27_133')u.sb=1;if(id=='HMW_190')u.rd+=2;if(id=='HMW_096')u.rs+=2;if(id=='HMW_191'&&u.d.tr.includes('CREATURE')||id=='LOF_238'&&u.d.tr.includes('SITH'))u.gr=1;
 if(id=='ASH_087')draw(g,s,1);if(id=='ASH_086')u.sh++;if(id=='ASH_182')u.adv+=nup(u)-u.adv;if(id=='HMW_252'&&u.d.a.includes('Villainy'))hit(g,s,2,{});if(id=='HMW_097')weak(g,s,1);
 if(u.d.id=='IC27_021'&&u.gv<3){[()=>draw(g,s,1),()=>u.xp++,()=>heal(g,s,3)][u.gv]();u.gv++}
 if(u.d.id=='ASH_047'&&!(u.once&1)){u.once|=1;tok(g,s,MANDO)}if(u.d.id=='LOF_058')u.once|=2;settle(g)}
function fortify(g,s,d){const p=g.P[s];if(p.F.HMW_206||0)exh(g,s);p.F[d.id]=(p.F[d.id]||0)+1;if(d.id=='HMW_206'&&p.D.L.id=='HMW_004'){const t=pick(g,E(s),u=>1,u=>pw(g,E(s),u));if(t)t.tw-=3}if(d.id=='HMW_172')draw(g,s,1)}
function dig(g,s,n,f){const p=g.P[s],top=p.deck.splice(-n);let b=-1;top.forEach((c,i)=>{if(f(c)&&(b<0||c.w+c.h>top[b].w+top[b].h))b=i});const c=b>=0?top.splice(b,1)[0]:null;p.deck.unshift(...top);if(c)p.hand.push(c);return c}
const isUp=c=>c.t=='Upgrade';
Object.assign(PLAY,{LAW_113:(g,s)=>{const p=g.P[s];if(p.rd>0){p.rd--;myBest(g,s).sh++}},HMW_085:(g,s)=>dig(g,s,8,isUp),HMW_063:(g,s)=>rho(g,s),HMW_068:(g,s)=>kill(g,s,u=>nl(u)&&pw(g,E(s),u)<=4),HMW_091:(g,s)=>{heal(g,s,2);const t=pick(g,s,u=>u.dmg>0,u=>u.dmg);if(t)t.dmg=Math.max(0,t.dmg-2)}});
function rho(g,s){if(g.P[s].hp<g.P[s].D.B.h)heal(g,s,1);else{const t=pick(g,s,u=>u.dmg>0,u=>uval(g,s,u));if(t)t.dmg--}}
Object.assign(ATK,{LOF_068:(g,s)=>dig(g,s,5,c=>isUp(c)&&c.tr.includes('ITEM')),HMW_063:rho,HMW_061:(g,s)=>{if(nf(g,s))draw(g,s,1)},HMW_182:(g,s,u)=>{if(!(u.once&4)&&(rem(u)>3||u.sh)){u.once|=4;dmg(g,s,u,3,-1);u.ex=0}},ASH_003:(g,s)=>{const t=lone(g,s);if(t){t.tw+=2;t.th+=2;t.sent=1}}});
const lone=(g,s)=>{const U=g.P[s].us.filter(u=>!u.lead);return U.filter(u=>U.filter(v=>ar(v)==ar(u)).length==1).sort((a,b)=>uval(g,s,b)-uval(g,s,a))[0]};
Object.assign(EVT,{SEC_072:(g,s)=>!!dig(g,s,8,isUp),IC27_054:(g,s)=>{const m=myBest(g,s);if(!m)return 0;m.sh++;return 1},ASH_089:(g,s)=>{const m=myBest(g,s);if(!m)return 0;m.dmg=Math.max(0,m.dmg-3);m.sh++;return 1},HMW_101:(g,s)=>{const m=myBest(g,s);if(!m)return 0;m.sh++;draw(g,s,1);return 1},HMW_071:(g,s)=>{let n=0;for(let i=0;i<3;i++)if(weak(g,s,1))n=1;return n},
 ASH_090:(g,s)=>{let b=null,x=0;for(const u of g.P[s].us)u.upg.forEach((d,i)=>{const v=d.w+d.h;if(!b||v<b[2])b=[u,i,v]});if(!b)return 0;const[u,i]=b,d=u.upg[i];u.upg=u.upg.filter((_,k)=>k!=i);u.bw-=d.w;u.bh-=d.h;u.ups--;g.P[s].disc.push(d);const c=dig(g,s,8,c=>ATT.has(c.id)&&okAt(c,u)&&g.P[s].D.cost[c.id]-4<=g.P[s].rd);if(c){const p=g.P[s];p.hand.pop();p.rd-=Math.max(0,p.D.cost[c.id]-4);attach(g,s,c,u)}return 1}});
/* Whole cards by hand, where the text reader falls short */
const byU=(g,z,f)=>g.P[z].us.filter(u=>rem(u)>0&&(!f||f(u))).sort((a,b)=>uval(g,z,a)-uval(g,z,b));
Object.assign(PLAY,{
 HMW_263:(g,s)=>{const o=byU(g,E(s))[0],m=byU(g,s,u=>rem(u)>3)[0]||byU(g,s)[0];if(o)dmg(g,E(s),o,3,s,1);if(m)dmg(g,s,m,3,-1)},
 HMW_154:(g,s)=>{if(g.P[s].us.some(u=>u.d.c<=1))discard(g,E(s))},
 ASH_044:(g,s)=>{const t=pick(g,s,u=>u.dmg>0,u=>Math.min(2,u.dmg)*3+(u.ex?0:1));if(t){const n=Math.min(2,t.dmg);t.dmg-=n;t.adv+=n}},
 SEC_186:(g,s)=>{const q=g.P[E(s)],i=q.hand.findIndex(c=>c.id==named(q.D));if(i>=0)q.disc.push(q.hand.splice(i,1)[0])},
 SEC_082:(g,s)=>{if(g.P[s].us.some(u=>u.lead))for(let i=0;i<2;i++)tok(g,s,SPY).sent=1},
 LAW_099:(g,s)=>{const o=byU(g,E(s))[0],m=byU(g,s)[0];if(o)o.dmg=999;if(m)m.dmg=999},
 IC27_123:(g,s,u)=>{let c=7,k=3;for(const v of byU(g,s,v=>v.ex&&v!==u&&!v.lock).reverse())if(k&&v.d.c<=c){c-=v.d.c;k--;v.ex=0;v.sb=1}},
 ASH_178:(g,s,u)=>{u.adv+=g.P[E(s)].us.length},
 HMW_180:(g,s)=>{const p=g.P[s];if([...p.hand,...p.disc].some(c=>c.tr.includes('DISASTER')))draw(g,s,1)},
 HMW_057:(g,s,u)=>moreTok(g,s,u)});
const moreTok=(g,s,u)=>{const t=byU(g,s,v=>v!==u&&(v.xp||v.sh||v.adv)).pop(),e=byU(g,E(s),v=>v.wk>0).pop();if(t)t.sh?t.sh++:t.xp?t.xp++:t.adv++;else if(e)e.wk++};
Object.assign(ATK,{HMW_057:(g,s,u)=>moreTok(g,s,u),IC27_179:(g,s)=>{const p=g.P[s],c=p.deck.pop();if(c)(c.c>=6?p.hand:p.disc).push(c)},IC27_187:(g,s,u)=>{const c=mill(g,s);if(c&&c.c>=6)u.aw+=4},IC27_126:(g,s,u)=>{const t=pick(g,s,v=>v!==u&&!v.ex,v=>pw(g,s,v));if(t)t.tw+=pw(g,s,t)}});
Object.assign(DIE,{JTL_221:(g,s,u)=>{const o=u.own>=0?u.own:s,e=E(s);if(g.P[o].disc.includes(u.d)){g.tx=1;g.P[e].xd=[...g.P[e].xd,{d:u.d,z:o==e?0:1,free:1}]}}});
Object.assign(EVT,{
 LAW_179:(g,s)=>{const L=byU(g,E(s),u=>!ar(u));for(const u of L)dmg(g,E(s),u,4,s,1);return L.length},
 ASH_187:(g,s)=>{const n=g.P[s].us.reduce((a,u)=>a+u.dmg,0);return n>0&&!!hit(g,s,n,{})},
 HMW_058:(g,s)=>{const o=byU(g,E(s),nl)[0];if(!o)return 0;o.dmg=999;settle(g);tok(g,E(s),BEAST);return 1},
 LAW_096:(g,s)=>{for(const z of[s,E(s)]){const u=byU(g,z,nl).pop(),p=g.P[z];if(u){p.us.splice(p.us.indexOf(u),1);if(!u.d.tok)g.P[u.own>=0?u.own:z].hand.push(u.d);drop(g,z,u)}for(const v of p.us)if(nl(v))v.dmg=999}return 1},
 IC27_194:(g,s)=>{const p=g.P[s],d=p.deck[p.deck.length-1];if(!d)return 0;const c=p.hp<=5?0:Math.max(0,(p.D.cost[d.id]??d.c)-5);if(c>p.rd||!canPlay(g,s,d))return 1;p.deck.pop();p.rd-=c;playCard(g,s,d,{});return 1},
 ASH_257:(g,s)=>{const U=g.P[s].us,h=g.P[s].D.B.h-g.P[s].hp;if(U.some(u=>u.d.tr.includes('FORCE'))&&h>=3){heal(g,s,5);return 1}if(U.some(u=>u.d.tr.includes('MANDALORIAN')||u.d.id=='mando')){tok(g,s,MANDO).adv++;return 1}return 0},
 IC27_185:(g,s)=>{const t=best(g,s,7);if(t&&7>=rem(t)&&uval(g,E(s),t)<9)dmg(g,E(s),t,7,s,1);else draw(g,s,3);return 1},
 IC27_125:(g,s)=>{const L=byU(g,s,u=>!u.ex).slice(-3);for(const u of L)u.tw+=2;return L.length},
 HMW_161:(g,s)=>{for(const z of[0,1])while(g.P[z].hand.length>3)discard(g,z);return 1}});
const UPG={/* Frozen in Carbonite: 3 marks a lock that never lifts and does nothing else */IC27_150:(g,s)=>{const t=pick(g,E(s),u=>nl(u)&&!u.lock,u=>uval(g,E(s),u));if(!t)return 0;t.lock=3;t.ex=1;hang(g,s,t,E(s));return 1},SEC_038:(g,s)=>{const t=pick(g,E(s),u=>!u.cond&&!u.lead,u=>uval(g,E(s),u));if(!t)return 0;t.cond=1;hang(g,s,t,E(s));return 1},LOF_091:(g,s)=>{const m=pick(g,s,u=>1,u=>pw(g,s,u));if(!m)return 0;hang(g,s,m,s);hit(g,s,pw(g,s,m),{});return 1},LAW_077:(g,s)=>{const t=pick(g,E(s),u=>nl(u)&&!u.lock,u=>uval(g,E(s),u)*(u.ex?1:.5));if(!t)return 0;t.lock=2;hang(g,s,t,E(s));return 1},HMW_126:(g,s)=>{g.P[s].fort++;g.keep=1;return 1}};
/* Attaches the upgrade being played (g.pd) to t, a unit of side z. eu lists upgrades that belong to the other side */
function hang(g,s,t,z){const d=g.pd;if(!d)return;t.upg=[...t.upg,d];t.bw+=d.w||0;t.bh+=d.h||0;t.ups++;if(z!=s)t.eu=[...(t.eu||NOU),d];g.keep=1}
function targets(g,s,u,noBase){const e=E(s),a=ar(u),both=g.tx&&!u.mute&&u.d.T?.both,q=g.P[e].us.filter(t=>rem(t)>0&&(ar(t)==a||both)&&!(g.tx&&safe(g,e,t)));const sab=kw(g,s,u,'saboteur');const sen=q.filter(t=>kw(g,e,t,'sentinel'));if(sen.length&&!sab)return u.d.T?.noat||u.d.T?.need&&!u.dmg?[]:sen;
 const l=q.filter(t=>!(t.fresh&&(t.d.k.hidden||g.tx&&xk(t,'hidden'))));if(u.d.T?.noat||u.d.T?.need&&!u.dmg)return[];if(!noBase&&!u.nb&&!(g.tx&&xk(u,'nobase'))&&u.d.id!='ASH_034'&&!u.d.T?.nob)l.push(null);return l}
function attack(g,s,u,t,o={}){const e=E(s),P=g.P[s];u.ex=1;g.att=u;g.dfn=t;u.atk1++;P.na++;if(!t){u.atkB=1;g.P[e].ba=1}const hp0=g.P[e].hp;if(g.tx)auras(g);/* Condemn takes away every other ability while attacking, Restore lent by Mace Windu included */const r=u.cond?0:(g.tx&&xk(u,'swap')?raid0(g,s,u):rst(g,s,u))+(o.rest||0);if(u.bf&&!u.cond)discard(g,s);if(r)heal(g,s,r);if(!u.cond&&!u.mute&&!hush(g,s,u.d.id)){ATK[u.d.id]?.(g,s,u);if(g.tx){emit(g,'atk',s,u,{d:t});if(t)emit(g,'def',e,t,{t:u})}}else if(g.tx&&t)emit(g,'def',e,t,{t:u});if(t?.d.id=='SEC_098'&&shows(g,e,['Command','Heroism']))heal(g,e,1);
 if(o.sup=='ASH_072'&&rem(u)>=3)draw(g,s,1);if(o.sup=='ASH_168')t&&dmg(g,e,t,1,s,1);if(u.d.id=='ASH_168'&&t)dmg(g,e,t,up(u)?2:1,s,1);
 if(t&&t.d.c>u.d.c&&P.D.L.id=='HMW_014'&&!P.dep&&!P.lex){P.lex=1;draw(g,s,1)}
 /* Units defeated by what happens on the attack leave, and their When Defeated abilities work, before combat damage */if(g.P[0].us.some(v=>rem(v)<=0)||g.P[1].us.some(v=>rem(v)<=0)){g.mid=1;settle(g);g.mid=0;g.att=u;g.dfn=t}
 if(rem(u)>0){let w=Math.max(0,pwr(g,s,u)+(u.cond?0:raid(g,s,u))+(o.tw||0)+(u.d.id=='ASH_241'&&t&&t.dmg>0?2:0));if(u.cond)w=Math.max(0,w-(shows(g,e,['Vigilance','Villainy'])?6:0));if(g.tx&&xk(u,'nocd'))w=0;if(g.tx&&xk(u,'hpw'))w+=rem(u)-pw(g,s,u);
  if(!t){/* Yoda's chosen unit deals no combat damage to a base either */if(!u.np)base(g,e,w,s,0)}else if(rem(t)<=0){if(kw(g,s,u,'overwhelm')||o.over)base(g,e,w,s,0)}else if(!u.np&&!t.np){if(kw(g,s,u,'saboteur'))t.sh=0;let dw=pw(g,e,t);if(g.tx&&xk(t,'nocd'))dw=0;if(u.d.id=='IC27_157'&&t.ex)dw=Math.max(0,dw-4);const hr=rem(t),sh=t.sh;/* Greedo deals combat damage second */const g1=u.d.id=='IC27_142'||!!u.d.T?.ff&&dw<rem(u)&&w<hr,g2=t.d.id=='IC27_142'||!!g.tx&&xk(u,'first')>0;if(g1&&!g2){if(dw)dmg(g,s,u,dw,e,0);if(rem(u)>0){if(u.d.T?.ff)w+=u.sh||!dw?0:dw;dmg(g,e,t,w,s,0)}else w=0}else if(g2&&!g1){dmg(g,e,t,w,s,0);if(dw&&rem(t)>0)dmg(g,s,u,dw,e,0)}else/* both units deal their combat damage at the same moment, before anything it sets off */{const h=g.hold?null:g.hold={q:null};dmg(g,e,t,w,s,0);if(dw)dmg(g,s,u,dw,e,0);if(h){g.hold=null;if(h.q)for(const k of h.q)k()}}if(!sh&&w>hr&&(kw(g,s,u,'overwhelm')||o.over)&&g.win<0)base(g,e,w-hr,s,0);t.adv=0}}
 if(P.D.L.id=='ASH_005'){const L=P.us.some(v=>v.lead&&rem(v)>0),o=rem(u)>0&&u.dmg>0;if(L){if(P.D.B.h-P.hp>=2&&!(o&&u.dmg>1&&P.hp>12))heal(g,s,2);else if(o)u.dmg=Math.max(0,u.dmg-2);else heal(g,s,2)}else if(!P.dep&&!P.lex&&o){P.lex=1;u.dmg--}}
 u.adv=0;u.aw=0;if(g.tx){const wh=!t&&g.P[e].hp<hp0,dd=t&&rem(t)<=0;if(rem(u)>0){if(wh){u.bdm=1;emit(g,'basehit',s,u,{n:hp0-g.P[e].hp})}if(dd){emit(g,'kill',s,u,{t});emit(g,'xkill',s,u,{},2)}emit(g,'end',s,u,{t,d:t,hb:wh?hp0-g.P[e].hp:0})}if(wh)emit(g,'xbase',s,u,{n:hp0-g.P[e].hp},2);u.gx=null;u.ah=0;u.ak=null;if(t){t.aw=t.ah=0;t.ak=null}}g.att=g.dfn=null;if(u.d.id=='ASH_036'&&t&&rem(t)<=0){const m=myBest(g,s,v=>v!==u&&!v.ex)||u;m.adv+=3}settle(g);if(u.lead&&u.d.id=='SEC_003'&&rem(u)>0&&!g.lama){const c=bestUp(g,s,P.disc);if(c){g.lama=1;P.disc.splice(P.disc.indexOf(c[0]),1);P.rd-=c[2];attach(g,s,c[0],c[1]);g.lama=0}}}
function bestUp(g,s,from){let b=null,bv=0;for(const d of from){if(!ATT.has(d.id))continue;for(const u of g.P[s].us){if(u.d.tr.includes('VEHICLE')||!okAt(d,u))continue;const c=Math.max(0,ucost(g,s,d,u)-1);if(c>g.P[s].rd)continue;const v=d.w+d.h+uval(g,s,u)*.05-c*.3;if(v>bv){bv=v;b=[d,u,c]}}}return b}
/* Only one copy of a unique unit can stay: its controller keeps the more valuable one */
function playUnit(g,s,d,o){const old=d.u&&g.P[s].us.find(u=>u.d.full==d.full&&rem(u)>0&&(!u.lead||u.pilot)),u=enter(g,s,d,o);if(g.tx&&(d.T?.rdy?.(g,s,u)||g.P[s].us.some(v=>v!==u&&!v.mute&&v.d.T?.rdyA?.(g,s,u))))u.ex=0;if(old)(old.pilot||uval(g,s,old)>uval(g,s,u)?u:old).dmg=999;if(!hush(g,s,d.id)&&!u.mute)PLAY[d.id]?.(g,s,u);if(g.tx){auras(g);if(g.P[s].us.includes(u))emit(g,'play',s,u,{});emit(g,'xenter',s,u,{},2);emit(g,'xplay',s,u,{pd:d},2)}settle(g);if(!g.P[s].us.includes(u))return u;
 if(d.c<=3&&g.P[s].us.some(v=>v!==u&&v.d.id=='HMW_115'))heal(g,s,1);if(g.P[s].us.some(v=>v.d.id=='HMW_124'))xatk(g,s,{tw:2});if(d.tr.includes('FORCE'))for(const v of g.P[s].us)if(v.d.id=='LOF_096')v.sent=1;
 if(d.k.support)xatk(g,s,{sup:d.id,over:d.k.overwhelm,sab:d.k.saboteur,tw:d.raid},v=>v!==u);
 ambush(g,s,u);return u}
/* Fett's Firespray, Settling the Score, lets Ambush attacks hit the base */
function ambush(g,s,u,stay){if(!g.P[s].us.includes(u)||!kw(g,s,u,'ambush'))return;/* a unit that came in ready (Nightbrother's) stays ready when it declines its Ambush attack */const was=u.ex;u.ex=0;let b,bv=.3;for(const t of targets(g,s,u,!g.P[s].us.some(v=>v.d.id=='HMW_053'))){const v=avalue(g,s,u,t);if(v>bv){bv=v;b=t}}if(b!==undefined)attack(g,s,u,b);else if(!stay)u.ex=was}
function pay(p,c){const k=Math.min(p.rd,c);p.rd-=k;p.cr-=c-k}
const tax=(g,s)=>g.P[E(s)].us.some(u=>u.d.id=='IC27_043'&&u.ex)?3:0;
function apply(g,a){const s=g.cur,p=g.P[s];g.att=null;g.dep=0;
 if(a.k=='play'){const d=p.hand[a.i];p.hand.splice(a.i,1);p.pc=[...(p.pc||NOU),d];if(a.pl){pay(p,plc(p,d)+tax(g,s));attach(g,s,d.P,p.us[a.v]);settle(g);return g}const c0=cst(g,s,d);pay(p,c0+tax(g,s));const nx=g.tx?takeNx(g,s,d):null;if(d.t=='Unit'){if(nx)d.T?.pay?.(g,s,d);const u0=playUnit(g,s,d,nx?{amb:nx.amb,rdy:nx.rdy}:undefined);if(nx&&p.us.includes(u0)){for(const f of nx.do)f(g,s,u0);settle(g)}const rv=p.us.find(u=>u.d.id=='ASH_102'),nu=p.us[p.us.length-1];if(rv&&nu&&nu.d===d){hit(g,s,pw(g,s,nu),{f:v=>ar(v)==ar(nu)});settle(g)}}else if(FT.has(d.id)){fortify(g,s,d);settle(g)}else if(a.v!=null){const u=(a.e?g.P[E(s)]:p).us[a.v];if(!a.e){p.rd+=c0-ucost(g,s,d,u);if(p.cr<0){p.rd+=p.cr;p.cr=0}}attach(g,a.e?E(s):s,d,u);settle(g)}else if(d.T?.ev&&!EVT[d.id]&&!UPG[d.id]){p.disc.push(d);if(!d.T.ev(g,s,{d}))g.bad=1;emit(g,'xplay',s,null,{pd:d,card:d},2);settle(g)}else if(!EVT[d.id]&&!UPG[d.id]){if(/\bFortify\b/.test(d.x)&&d.T){p.F[d.id]=(p.F[d.id]||0)+1}else g.bad=1;p.disc.push(d);if(g.tx&&p.F[d.id]&&!g.bad)for(const a of d.T.ab.play||NOU)a.run(g,s,{u:null,d,fid:d.id});settle(g)}else{g.keep=0;g.pd=d;const ok=(EVT[d.id]||UPG[d.id])(g,s);g.pd=null;if(!ok)g.bad=1;if(!g.keep)p.disc.push(d);settle(g)}if(g.tx&&d.t=='Event'&&!g.bad)pev(g,'pevt',s,{card:d,pd:d})}
 else if(a.k=='atk'){const u=p.us[a.u],t=a.t<0?null:g.P[E(s)].us[a.t];attack(g,s,u,t,{})}
 else if(a.k=='dep'){p.dep=1;const L=p.D.L;if(a.v>=0){const u=p.us[a.v],own=p.D.L.T?.pl,b=p.D.L.up||[4,4];u.bw+=b[0];u.bh+=b[1];u.pilot=1;u.lead=1;if(own){u.lt=L.T.plT||null;own(g,s,{u})}let n=own?0:4;while(n>0){const t=pick(g,E(s),x=>!x.sh&&rem(x)<=n,x=>uval(g,E(s),x)/rem(x));if(!t){hit(g,s,n,{});break}const r=rem(t);n-=r;dmg(g,E(s),t,r,s,1)}}
  else{const u=mk(L);u.lead=1;u.ex=0;if(L.k.shielded){u.sh++;p.tg=1}p.us.push(u);if(g.tx){auras(g);emit(g,'play',s,u,{})}if(L.id=='HMW_018')ambush(g,s,u,1);if(g.tx)pev(g,'pdep',s,{t:u});if(L.id=='IC27_004')rtop(p);if(L.id=='LAW_018'&&p.cr>0)p.cr+=2;if(L.id=='LOF_001')for(let k=0;k<6;k++){const l=p.disc.filter(c=>ATT.has(c.id)&&ucost(g,s,c,u)<=p.rd).sort((a,b)=>b.w+b.h-a.w-a.h)[0];if(!l||!p.us.includes(u))break;p.disc.splice(p.disc.indexOf(l),1);p.rd-=ucost(g,s,l,u);attach(g,s,l,u)}}settle(g);
  if(a.q>=0){const d=p.pl[a.q];p.pl=p.pl.filter((_,i)=>i!=a.q);p.res--;rtop(p);pay(p,p.D.cost[d.id]+tax(g,s));if(d.t=='Unit')playUnit(g,s,d);else{if(!EVT[d.id]?.(g,s))g.bad=1;p.disc.push(d);settle(g)}}}
 else if(a.k=='lead'){p.lex=1;const id=p.D.L.id;if(id=='HMW_003'){p.rd--;weak(g,s,1,u=>!u.wk)}else if(id=='LOF_001'){const i=p.hand.findIndex(c=>ATT.has(c.id));if(i>=0){p.disc.push(p.hand.splice(i,1)[0]);draw(g,s,1)}}else if(id=='ASH_003'){p.rd--;const t=lone(g,s);if(t){t.tw+=2;t.th+=2}}else if(id=='SEC_003'){const b=bestUp(g,s,p.hand);if(b){p.hand.splice(p.hand.indexOf(b[0]),1);p.rd-=b[2];attach(g,s,b[0],b[1]);if(p.us.includes(b[1]))dmg(g,s,b[1],1,-1)}}else if(id=='HMW_015'){const t=pick(g,E(s),u=>u.dmg>0&&u.dmg<900,u=>rem(u)<=0?0:uval(g,E(s),u)*.1+(rem(u)<=1?-1:1));if(t){t.dmg--;t.wk++}}else if(id=='LAW_018'){/* Lando names the aspect his deck has most of, then the top card decides */p.rd--;const top=p.deck[p.deck.length-1];if(top&&top.a.includes(p.D.bestA))p.cr++;mill(g,s)}else if(id=='HMW_018'){const d=p.hand.splice(a.i,1)[0];pay(p,p.D.cost[d.id]+1+tax(g,s));playUnit(g,s,d,{amb:1})}else if(id=='LAW_006'){if(xpBest(g,s))g.P[E(s)].cr++}else if(id=='IC27_002'){p.rd--;xpBest(g,s,u=>u.dmg>0)}else if(id=='HMW_005'){p.rd--;jar(g,s)}else if(id=='HMW_006'){p.rd--;const u=p.us[a.u],q=u.gr;u.gr=1;attack(g,s,u,a.t<0?null:g.P[E(s)].us[a.t],{});u.gr=q}else if(id=='IC27_004'){p.rd--;attack(g,s,p.us[a.u],a.t<0?null:g.P[E(s)].us[a.t],{rest:2})}settle(g)}
 else if(a.k=='t6'){const T=p.us[a.u];T.ex=1;let b=null,bv=0;for(const u of p.us)if(u!==T&&!u.ex&&rem(u)>0)for(const t of targets(g,s,u)){const v=avalue(g,s,u,t,{tw:2});if(v>bv){bv=v;b=[u,t]}}if(b){b[0].tw+=2;b[0].th+=2;attack(g,s,b[0],b[1])}else g.bad=1}
 else if(a.k=='tact'){const u=a.u>=0?p.us[a.u]:null,x=a.u>=0?uacts(u)[a.j]:(a.u==-2?p.D.BT:p.D.L.T.front).act[a.j];pay(p,x.c);if(x.ex)u?u.ex=1:p.lex=1;const key=(a.u>=0?'':a.u==-2?'B':'L')+a.j;if(x.once||x.epic)u?u.usd=[...u.usd,key]:p.epu=[...(p.epu||NOU),x.epic?key+'e':key];const c={u,d:null};if(x.f.some(f=>!f(g,s,c))||!x.run(g,s,c))g.bad=1;settle(g)}
 else if(a.k=='fact'){const T=DEF[a.id].T,x=T.act[a.j],c={u:null,d:null,fid:a.id};pay(p,x.c);if(x.f.some(f=>!f(g,s,c))||!x.run(g,s,c))g.bad=1;settle(g)}
 else if(a.k=='xd'){const x=p.xd[a.i],o=x.z?g.P[E(s)]:p,i=o.disc.lastIndexOf(x.d);p.xd=p.xd.filter((_,j)=>j!=a.i);if(i<0)g.bad=1;else{pay(p,xcost(g,s,x));const d=o.disc.splice(i,1)[0],u=playCard(g,s,d,{});if(u&&x.z)u.own=E(s);if(u&&p.us.includes(u))x.do?.(g,s,u);settle(g)}}
 else if(a.k=='gun'){p.gun=1;discard(g,s);hit(g,s,2,{});settle(g)}
 else if(a.k=='init'){g.init=s;g.taken=1;p.done=1;if(g.tx)for(const u of[...p.us])emit(g,'init',s,u,{})}
 else p.pass=1;
 return g}
const fval=p=>{let v=0;for(const k in p.F)if(DEF[k]?.T)v+=p.F[k]*2.5;return v};
function acts(g){const s=g.cur,p=g.P[s],e=E(s),L=[];const m=p.rd+p.cr,tx=tax(g,s),seen={};
 p.hand.forEach((d,i)=>{if(seen[d.id])return;seen[d.id]=1;if(g.tx&&(d.T?.noh||p.ban.some(f=>f(d))))return;if(d.t!='Unit'&&hush(g,s,d.id))return;if(isAtt(d)){p.us.map((u,v)=>[u,v]).filter(([u])=>okAt(d,u,g,s)&&!u.cond&&ucost(g,s,d,u)+tx<=p.rd).sort((a,b)=>uval(g,s,b[0])-uval(g,s,a[0])).slice(0,4).forEach(([u,v])=>L.push({k:'play',i,v}));if(d.T&&(d.T.en||d.w+d.h<=0)&&cst(g,s,d)+tx<=m)g.P[e].us.map((u,v)=>[u,v]).filter(([u])=>okAt(d,u,g,s,1)).sort((a,b)=>uval(g,e,b[0])-uval(g,e,a[0])).slice(0,3).forEach(([u,v])=>L.push({k:'play',i,v,e:1}));return}if(d.P&&plc(p,d)+tx<=m)p.us.map((u,v)=>[u,v]).filter(([u])=>u.d.tr.includes('VEHICLE')&&!u.pilot&&!u.upg.some(x=>x.pil)).sort((a,b)=>uval(g,s,b[0])-uval(g,s,a[0])).slice(0,2).forEach(([u,v])=>L.push({k:'play',i,v,pl:1}));if(cst(g,s,d)+tx<=m)L.push({k:'play',i})});if(p.F.HMW_172&&!p.gun&&p.hand.length)L.push({k:'gun'});
 const at=(k)=>p.us.forEach((u,i)=>{if(u.ex)return;for(const t of targets(g,s,u))L.push({k,u:i,t:t?g.P[e].us.indexOf(t):-1})});at('atk');
 const id=p.D.L.id;if(!p.dep&&!p.ep&&p.res>=p.D.L.c){const pl=[-1];p.pl.forEach((d,i)=>{if(p.D.cost[d.id]+tx<=m&&p.pl.findIndex(x=>x.id==d.id)==i)pl.push(i)});
  for(const q of pl){L.push({k:'dep',v:-1,q});if(id=='JTL_009'||p.D.L.T?.pl)p.us.forEach((u,i)=>{if(u.d.tr.includes('VEHICLE'))L.push({k:'dep',v:i,q})})}}
 if(!p.dep&&!p.lex){if(id=='HMW_015'||id=='SEC_003'&&bestUp(g,s,p.hand)||id=='LOF_001'&&p.hand.some(c=>ATT.has(c.id))||id=='ASH_003'&&p.rd>0&&lone(g,s))L.push({k:'lead'});if((id=='HMW_003'||id=='LAW_018')&&p.rd>0)L.push({k:'lead'});if(id=='IC27_004'&&p.rd>0)at('lead');if(id=='HMW_018')p.hand.forEach((d,i)=>{if(d.t=='Unit'&&d.w<=3&&p.D.cost[d.id]+1+tx<=m&&p.hand.findIndex(x=>x.id==d.id)==i)L.push({k:'lead',i})});if(id=='HMW_006'&&p.rd>0)p.us.forEach((u,i)=>{if(!u.ex&&u.d.a.includes('Heroism'))for(const t of targets(g,s,u))L.push({k:'lead',u:i,t:t?g.P[e].us.indexOf(t):-1})});if(id=='LAW_006'&&p.us.length||id=='IC27_002'&&p.rd>0&&p.us.some(u=>u.dmg>0)||id=='HMW_005'&&p.rd>0&&p.tg)L.push({k:'lead'})}
 p.us.forEach((u,i)=>{if(u.d.id=='ASH_109'&&!u.ex&&p.us.some(v=>v!==u&&!v.ex))L.push({k:'t6',u:i})});
 if(g.tx){p.us.forEach((u,i)=>uacts(u).forEach((x,j)=>{if(!(x.ex&&u.ex)&&x.c<=m&&!u.usd.includes(''+j))L.push({k:'tact',u:i,j})}));const F=p.D.L.T?.front;if(F&&!p.dep)F.act.forEach((x,j)=>{if(!(x.ex&&p.lex)&&x.c<=m&&!(p.epu||NOU).some(k=>k=='L'+j||k=='L'+j+'e'))L.push({k:'tact',u:-1,j})});if(p.D.BT)p.D.BT.act.forEach((x,j)=>{if(x.c<=m&&!(p.epu||NOU).some(k=>k=='B'+j||k=='B'+j+'e'))L.push({k:'tact',u:-2,j})});for(const id in p.F)if(p.F[id]>0)DEF[id]?.T?.act?.forEach((x,j)=>{if(x.c<=m)L.push({k:'fact',id,j})});p.xd.forEach((x,i)=>{if((x.z?g.P[e]:p).disc.includes(x.d)&&xcost(g,s,x)<=m&&canPlay(g,s,x.d))L.push({k:'xd',i})})}
 if(!g.taken)L.push({k:'init'});L.push({k:'pass'});return L}
function side(g,s){const p=g.P[s];let v=p.hp*W.base;if(p.hp<15)v-=(15-p.hp)*W.low;let atk=0;for(const u of p.us){const w=pw(g,s,u);v+=uval(g,s,u,w);atk+=u.lock||u.np?0:w}v+=p.hand.length*W.hand+(W.hc?p.hand.reduce((a,c)=>a+c.c-4,0)*W.hc:0)+(W.clock?p.us.reduce((a,u)=>a+(u.ex?0:pw(g,s,u)),0)*W.clock:0)+p.res*W.res+p.rd*.08+p.cr*W.cr+p.fort*4+(g.tx?fval(p)+(p.force?1.2:0)+p.nx.length*.7+p.xd.length*1.2-p.ban.length*1.5+(p.pb?1.5:0):0)+(p.F.HMW_070||0)*4+(p.F.HMW_112||0)*2.5+(p.F.HMW_271||0)*3+(p.F.HMW_206||0)*2.6+(p.F.HMW_172||0)*4+(p.F.HMW_081||0)*4.5;if(!p.dep)v+=p.lex?0:.35;return[v,atk]}
const BASEW={hand:3,low:.9,race:.9,one:1,pow:1.15,hp:.8,sent:.8,base:1.25,res:1.6,cr:1.3,init:.25,atk:.5,reply:0,wide:4,slope:1.1,floor:-9,plot:2,rdy:.4,rdw:.12,hx:1,keepTop:3};
/* Worth of remaining HP, curved by hx: below 1, the first points matter most */
let HP=[0,1,2,3,4,5,6,7,8,9];const hpt={},hpOf=w=>hpt[w.hx]||=HP.map((_,h)=>h?9*(h/9)**w.hx:0);
/* Weights of whoever is deciding; a deck can carry its own in D.w */
let W=BASEW;
function score(g,s){if(g.win>=0)return g.win==s?1e4:-1e4;const[a,aa]=side(g,s),[b,ba]=side(g,E(s));let v=a-b;const oh=g.P[E(s)].hp,mh=g.P[s].hp;v+=W.race*5*Math.min(1.5,aa/Math.max(1,oh))-W.race*7*Math.min(1.5,ba/Math.max(1,mh));return v}
/* Looks one action ahead, then checks the best few against the opponent's strongest reply */
/* Looks deeper at the best few actions: the opponent's best answer, then this side's best follow-up. o.k is how many
   actions to check, o.m how far behind the best one they may be, and o.b how much the deeper result counts */
const LOOK={k:5,m:8,b:.85,d:2};
if(typeof process!='undefined'&&process.env?.LOOK)Object.assign(LOOK,JSON.parse(process.env.LOOK));
function bestOf(g,s,from){let bv=from,b=null;for(const x of acts(g)){if(x.k=='pass'||x.k=='init')continue;const d=clone(g),sd=seed;apply(d,x);seed=sd;if(d.bad)continue;const w=score(d,s);if(w>bv){bv=w;b=d;if(w>=9e3)break}}return b}
/* What a player can't see is dealt again at random: the other hand, and the order of both decks */
function unseen(h,s){const q=h.P[E(s)],n=q.hand.length,A=[...q.hand,...q.deck],sh=(a,k)=>{for(let i=0;i<k&&i<a.length;i++){const j=i+(rnd()*(a.length-i)|0);[a[i],a[j]]=[a[j],a[i]]}return a};sh(A,Math.min(A.length,n+6));q.hand=A.slice(0,n);q.deck=A.slice(n).reverse();const d=h.P[s].deck;for(let k=0;k<4&&d.length>1;k++){const i=d.length-1-k,j=rnd()*(i+1)|0;if(i<0)break;[d[i],d[j]]=[d[j],d[i]]}return h}
function deeper(g,s,R,o){const e=E(s),top=R[0][0],keep=seed,N=o.n||1;let b=R[0][1],bv=-1e9;for(const[v,a,c0]of R.slice(0,o.k)){if(v<top-o.m)break;if(v>=9e3){seed=keep;return a}let u=0;
 for(let q=0;q<N;q++){let h=clone(c0||g);if(!c0&&a.k=='init'){h.init=s;h.taken=1;h.P[s].done=1}/* the same deal for every action, so they're compared fairly */seed=keep+q*7919;unseen(h,s);
  for(let k=0;k<(o.d||1)&&h.win<0;k++){if(!h.P[e].done){h.cur=e;h.bad=0;h=bestOf(h,e,score(h,e))||h}if(h.win>=0)break;if(!h.P[s].done){h.cur=s;h.bad=0;h=bestOf(h,s,score(h,s))||h}}
  u+=score(h,s)/N}
 u=u*o.b+v*(1-o.b);if(u>bv){bv=u;b=a}}seed=keep;return b}
function choose(g,o=LOOK){const s=g.cur;W=o.w||g.P[s].D.w||BASEW;HP=hpOf(W);const L=acts(g);if(L.length==1)return L[0];const b0=score(g,s),R=[];for(const a of L){if(a.k=='pass'){R.push([b0,a,null]);continue}if(a.k=='init'){R.push([b0+W.init,a,null]);continue}
  const c=clone(g);const sd=seed;apply(c,a);seed=sd;if(c.bad)continue;let v=score(c,s);if(a.k=='atk'||a.k=='lead')v+=W.atk;R.push([v,a,c])}
 R.sort((x,y)=>y[0]-x[0]);if(o.k>1&&R.length>1)return deeper(g,s,R,o);if(!W.reply||R.length<2)return R[0][1];let b=null,bv=-1e9;const e=E(s);for(const[v,a,c0]of R.slice(0,W.wide)){if(v>=9e3)return a;let u=v;if(!g.P[e].done){const c=c0||clone(g);if(!c0)apply(c,a);c.cur=e;c.bad=0;let rv=score(c,e);for(const x of acts(c)){if(x.k=='pass'||x.k=='init')continue;const d=clone(c);const sd=seed;apply(d,x);seed=sd;if(d.bad)continue;const w=score(d,e);if(w>rv)rv=w}u=v*(1-W.reply)-(rv)*W.reply}if(u>bv){bv=u;b=a}}return b}
function resource(g,s,n){const p=g.P[s],W=p.w||p.D.w||BASEW;while(n--&&p.hand.length){const cap=Math.max(7,p.D.mx);if(p.res>=cap+(W.cap||0)||(p.res>=6&&p.hand.length<=1))return;const cnt={};p.hand.forEach(c=>cnt[c.id]=(cnt[c.id]||0)+1);let b=0,bv=1e9;p.hand.forEach((c,i)=>{const k=p.D.cost[c.id],r=p.res+1;let v=k<=r+1?5+k*.25:Math.max(W.floor,5-(k-r-1)*W.slope);if(c.plot)v-=W.plot;if(cnt[c.id]>1&&c.u)v-=2;/* keepTop: a card too dear to play soon isn't the first to become a resource, unless a second copy is in hand. Without it, slow decks resourced their sweepers and finishers */if(W.keepTop&&k>r+1)v+=cnt[c.id]>1?0:W.keepTop;if(c.t!='Unit'&&r<=2)v-=.8;if(k<=2&&r<=2)v+=2;if(k<=2&&r>=6)v-=1.5;if(v<bv){bv=v;b=i}});rput(p,p.hand.splice(b,1)[0])}}
function game(A,B,first,sd,log,think=choose){seed=sd;const P=[A,B].map((D,side)=>{const dk=[...D.main];const sh=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}};sh(dk);const p={D,hp:D.B.h,hand:dk.splice(-6),deck:dk,disc:[],res:0,rd:0,cr:0,us:[],dep:0,ep:0,pl:NOU,lex:0,fort:0,F:{},gun:0,done:0,vindi:0,force:0,nd:0,pc:NOU,hd:0,w:null,bd:0,epu:NOU,nx:NOU,na:0,dl:NOU,da:0,ud:0,ba:0,pb:0,dr:0,lat:NOU,xd:NOU,ldd:0,indir:0,ban:NOU};
  p.w=think.ws?.[side]||null;if(!p.hand.some(c=>c.t=='Unit'&&D.cost[c.id]<=3)||p.hand.filter(c=>D.cost[c.id]<=3).length<2){p.deck.push(...p.hand);sh(p.deck);p.hand=p.deck.splice(-6)}return p});
 const g={P,cur:first,init:first,taken:0,rn:1,win:-1,dep:0,tx:A.tx||B.tx?1:0,dp:0,noax:A.main.some(d=>d.id=='ASH_100')||B.main.some(d=>d.id=='ASH_100')?0:1};resource(g,0,2);resource(g,1,2);begin(g);return play(g,think,log)}
function begin(g){for(const p of g.P){p.rd=p.res;p.done=0;p.vindi=0;p.gun=0;p.tg=0;p.nd=p.hd=p.bd=p.na=p.da=p.ud=p.ba=p.pb=p.dr=p.ldd=p.indir=p.dc=p.noh=0;p.pc=p.nx=p.dl=p.xd=p.ban=NOU;if(p.epu?.length)p.epu=p.epu.filter(k=>/e$/.test(k))}g.taken=0;g.rg=0;g.cur=g.init;g.ps=0;g.guard=0}
/* Plays on from any point in a game */
/* One action, then the turn passes. True when both players are finished for the round */
function step(g,a){const s=g.cur;if(a.k=='pass'){g.ps++;if(g.ps>=2||g.P[E(s)].done)return 1}else g.ps=0;apply(g,a);g.bad=0;g.cur=E(s);return 0}
function play(g,think,log){for(;g.rn<=25&&g.win<0;){
  while(g.win<0&&g.guard++<200){const s=g.cur;if(g.P[s].done){if(g.P[E(s)].done)break;g.cur=E(s);continue}const a=think(g);if(log)log(g,a);if(step(g,a))break}
  if(g.win>=0)break;
  g.rg=1;if(g.tx)later(g);if(g.win>=0)break;
  if(g.tx)for(const s of[g.init,E(g.init)]){for(const u of[...g.P[s].us])emit(g,'regroup',s,u,{});for(const F of srcs(g.P[s]))for(const a of F.ab.regroup||NOU)a.run(g,s,{u:null});settle(g)}
  for(const s of[0,1]){const p=g.P[s];if(p.us.some(u=>u.lead&&u.d.id=='HMW_004')){if(g.P[E(s)].hp<=10)g.win=s}for(let k=p.F.HMW_070||0;k--;){draw(g,s,1);base(g,s,2,-1)}for(const u of p.us){u.once=0;u.gv=0;if(u.lock==2)base(g,s,2,E(s),1);u.fresh=0;u.sent=0;u.amb=0;u.np=0;u.tw=0;u.th=0;u.atkB=0;u.atk1=0;u.hurt=0;u.tk=null;u.usd=NOU;u.safe=u.nb=u.bdm=u.prv=0;u.kl=0;if(u.mute==1)u.mute=0;u.pt=null;if(u.debt)u.dmg=999}}settle(g);if(g.win>=0)break;
  for(const s of[g.init,E(g.init)]){draw(g,s,2);if(g.tx)for(const u of g.P[s].us)if(u.d.T?.dmore)draw(g,s,1);resource(g,s,1);if(g.tx){pev(g,'pres',s,{});if(g.P.some(q=>q.us.some(u=>u.d.T?.again))){draw(g,s,2);resource(g,s,1)}}}
  for(const z of[0,1]){const p=g.P[z];const was=g.tx?p.us.filter(u=>u.ex):NOU;for(const u of p.us)if(!u.lock){if(!(g.tx&&stuck(g,z,u)))u.ex=0}else if(u.lock==4)u.lock=0;p.lex=0;for(const u of was)if(!u.ex)emit(g,'ready',z,u,{})}
  for(const s of[0,1])if(!g.P[E(s)].us.some(u=>u.d.id=='SEC_037'))for(const u of g.P[s].us)if(u.lock==1){u.lock=0;u.ex=0}
  g.rn++;begin(g);if(g.tx)for(const p of g.P)if(p.tolled){p.tolled=0;for(const u of[...p.us].sort((a,b)=>b.d.c-a.d.c))if(!u.ex){if(p.rd>1)p.rd--;else u.ex=1}}if(g.tx){for(const s of[g.init,E(g.init)])for(const u of[...g.P[s].us])emit(g,'start',s,u,{});settle(g)}}
 return{win:g.win>=0?g.win:g.P[0].hp>=g.P[1].hp?0:1,rn:g.rn,timeout:g.win<0}}
/* Turns a share of single simulated games into an estimated share of real best-of-three matches.
   S is scale.json, fitted to real records by fit.js; opp and self are deck keys */
const est=(S,p,opp,self)=>{const c=Math.min(.98,Math.max(.02,p)),q=c*c*(3-2*c),z=S.slope*Math.log(q/(1-q))+(S.deck[self]||0)-(S.deck[opp]||0);return 1/(1+Math.exp(-z))};
/* ---- cards read from their text ---- */
/* Every set of abilities a unit has now: printed, from upgrades, and granted for a while */
const Ts=u=>{if(u.mute)return NOU;if(!u.upg.length&&!u.gt&&!u.pt&&!u.gx&&!u.lt)return u.d.T?u.d.T.me||(u.d.T.me=[u.d.T]):NOU;const r=[u.d.T,...u.upg.map(x=>x.T)];if(u.gt)r.push(...u.gt);if(u.pt)r.push(...u.pt);if(u.gx)r.push(...u.gx);if(u.lt)r.push(u.lt);return r.filter(Boolean)};
const uacts=u=>{let r=NOU;for(const T of Ts(u))if(T.act?.length)r=r.length?[...r,...T.act]:T.act;return r};
/* Damage about to be dealt to a unit, after effects that prevent or add to it */
function cut(g,s,u,n,src,nc){if(xk(u,'wall'))return 0;const S=src>=0?src:s;if(nc)for(const v of g.P[S].us)if(v.d.T?.plus&&!v.mute)n+=v.d.T.plus;for(const T of Ts(u))if(T.cut)n=T.cut(g,s,u,n,src,nc);for(const v of g.P[s].us)if(v!==u&&v.d.T?.cutA&&!v.mute&&rem(v)>0)n=v.d.T.cutA(g,s,u,n,src,nc,v);if(u.prv){const k=u.prv;u.prv=0;n-=k}return n}
const safe=(g,z,u)=>u.safe||xk(u,'safe')||Ts(u).some(T=>T.safe?.(g,z,u))||g.P[z].us.some(v=>v.d.T?.safeA&&!v.mute&&v.d.T.safeA(g,z,u))||!!g.P[z].D.L.T?.safeA?.(g,z,u);
const stuck=(g,z,u)=>Ts(u).some(T=>T.stay?.(g,z,u))||g.P[E(z)].us.some(v=>v.d.T?.stayE&&!v.mute)&&g.P[z].us.some(v=>v!==u&&!v.ex&&ar(v)==ar(u));
/* Replacement effects when a unit would be defeated. True when it stays or went elsewhere */
function saved(g,s,u){for(const T of Ts(u)){if(T.firm&&u.dmg>=900&&g.cur!=s){u.dmg=Math.min(u.ld,Math.max(0,mhp(u)-1));return rem(u)>0}if(T.save?.(g,s,u))return 1}return 0}
/* Effects set up earlier that happen when the regroup phase starts */
function later(g){for(const s of[0,1]){const p=g.P[s];for(const u of[...p.us]){if(u.bye&&p.us.includes(u)){if(u.bye==3)u.dmg=999;else{p.us.splice(p.us.indexOf(u),1);drop(g,s,u);if(!u.d.tok){const o=g.P[u.own>=0?u.own:s];u.bye==1?o.hand.push(u.d):o.deck.unshift(u.d)}}}else if(u.ret>=0){p.us.splice(p.us.indexOf(u),1);flip(u);g.P[u.ret].us.push(u);u.ret=-1;u.own=-1}}const L=p.lat;p.lat=NOU;for(const[k,...a]of L)TX.LAT[k]?.(g,s,...a)}settle(g)}
const xcost=(g,s,x)=>x.free?0:Math.max(0,(x.ig?x.d.c:g.P[s].D.costOf(x.d))-(x.less||0));
/* A card's own effect when it's discarded from hand or deck */
function offd(g,s,c,h){const f=c.T?.off;if(f&&(g.dp||0)<5&&(h||!c.T.offH)){g.dp=(g.dp||0)+1;f(g,s,{d:c,card:c});g.dp--}}
/* Runs abilities that watch a player: me is 1 for "you", 2 for "an opponent", 0 for either */
function pev(g,ev,s,c={}){if(!g.tx||(g.dp||0)>5||g.win>=0)return;const list=[];for(const z of[s,E(s)]){for(const v of g.P[z].us)for(const T of Ts(v))for(const a of T.ab?.[ev]||NOU)if(!a.me||(a.me==1)==(z==s))list.push([a,z,v,{...c}]);for(const F of srcs(g.P[z]))for(const a of F.ab[ev]||NOU)if(!a.me||(a.me==1)==(z==s))list.push([a,z,null,{...c,fid:F.id}])}if(list.length)runAll(g,list)}
/* Places besides units that hold abilities: the leader before deploying, the base and the upgrades on it */
const srcs=p=>{const r=[];if(p.D.L.T?.front&&!p.dep)r.push(p.D.L.T.front);if(p.D.BT)r.push(p.D.BT);for(const k in p.F)if(DEF[k]?.T)for(let i=p.F[k];i--;)r.push(DEF[k].T);return r};
/* Runs abilities waiting for something to happen. m: 0 the unit's own, 1 also units watching it leave, 2 only watchers */
function emit(g,ev,s,u,c={},m=0,only){if(!g.tx||(g.dp||0)>5||g.win>=0)return;const list=[];
 if(m<2){for(const T of only?[only]:Ts(u))for(const a of T?.ab?.[ev]||NOU)list.push([a,s,u,{...c}])}
 const x=m==2?ev:ev=='die'?'xdie':ev=='atk'?'xatk':ev=='end'?'xend':0;
 if(x)for(const z of[s,E(s)]){for(const v of g.P[z].us){for(const T of Ts(v))for(const a of T?.ab?.[x]||NOU)if(watch(a,g,z,v,s,u,c))list.push([a,z,v,{...c,t:u,ev:u}])}
  const p=g.P[z];for(const F of srcs(p))for(const a of F.ab[x]||NOU)if(watch(a,g,z,null,s,u,c))list.push([a,z,null,{...c,t:u,ev:u,fid:F.id}])}
 if(list.length)runAll(g,list)}
function runAll(g,list){g.dp=(g.dp||0)+1;const at=g.att,df=g.dfn;for(const[a,z,v,k]of list){k.u=v;if(a.act&&g.rg||a.if&&!a.if(g,z,k))continue;if(a.once&&v){if(v.usd.includes(a.key))continue}const r=a.run(g,z,k);if(a.once&&v&&r)v.usd=[...v.usd,a.key]}g.dp--;g.att=at;g.dfn=df}
function watch(a,g,z,v,s,u,c){if(a.f)return z==s&&!!c.pd&&u!==v&&a.f(c.pd);if(!a.q||!u||a.q.other&&u===v)return 0;if(a.q.who&&(a.q.who==1)!=(z==s))return 0;return a.q.it?u===v:a.q.T.every(f=>f(g,z,s,u,{u:v}))}
/* Always-on bonuses, worked out again whenever the board changes */
function stats(g){const L=[];for(const s of[0,1]){for(const u of g.P[s].us){u.nw=u.nx=0;u.stz=1;u.sk=u.no=u.gt=null;for(const T of Ts(u))if(T.st?.length)for(const x of T.st)L.push([x,s,u])}const p=g.P[s],F=p.D.L.T?.front;if(F&&!p.dep)for(const x of F.st)L.push([x,s,null]);for(const k in p.F)for(const x of DEF[k]?.T?.st||NOU)L.push([x,s,null])}
 for(const[x,s,u]of L){const c={u};if(x.c&&!x.c(g,s,c))continue;const n=x.each?x.each(g,s,c):1;if(!n)continue;for(const[,t]of TX.units(x.q9||(x.q9={...x.q,n:99}),g,s,c)){if(x.gT){t.gt=[...(t.gt||NOU),x.gT];continue}if(x.b.no){t.no={...t.no,...x.b.no};continue}t.nw+=x.b.w*n;t.nx+=x.b.h*n;if(x.b.k){t.sk={...t.sk};for(const k in x.b.k)t.sk[k]=(t.sk[k]||0)+x.b.k[k]*(k=='raid'||k=='rest'?n:1)}}}
 for(const s of[0,1])for(const u of g.P[s].us){u.sw=u.nw;u.sx=u.nx;u.stz=0}
 for(const s of[0,1])for(const u of g.P[s].us){if(!u.mute)for(const T of Ts(u))T.aura?.(g,s,u)}}
/* Cards captured by a unit come back when it leaves */
/* A rescued unit comes back exhausted and was not played, so Shielded gives it nothing */
function free(g,u){for(const[z,d]of u.caps)enter(g,z,d,{back:1});u.caps=NOU}
const drop=(g,z,u)=>{for(const x of u.upg)(u.eu?.includes(x)?g.P[E(z)]:g.P[z]).disc.push(x.unit||x);free(g,u);if(u.lead){const p=g.P[z];p.dep=0;p.ep=1;p.lex=1}};
const upsOf=u=>[...u.upg.map(d=>({c:d.c,d})),...['xp','sh','adv','wk'].filter(k=>u[k]>0).map(tk=>({c:0,tk}))];
function stripUp(g,z,u,o){if(o.tk){u[o.tk]--;return}const i=u.upg.indexOf(o.d);u.upg=u.upg.filter((_,k)=>k!=i);u.bw-=o.d.w;u.bh-=o.d.h;u.ups--;if(o.d.id=='IC27_133')u.sb=0;if(o.d.id=='HMW_190')u.rd-=2;if(o.d.id=='HMW_096')u.rs-=2;if(o.d.id=='SEC_038')u.cond=0;if(o.d.id=='LAW_077'||o.d.id=='IC27_150')u.lock=0;const far=u.eu?.includes(o.d);if(far)u.eu=u.eu.filter(x=>x!==o.d);if(g){g.P[far?E(z):z].disc.push(o.d.unit||o.d);settle(g)}}
const spots=(g,s,d)=>g.P[s].us.filter(u=>rem(u)>0&&okAt(d,u,g,s));
const canPlay=(g,s,d)=>!(g.tx&&g.P[s].ban.some(f=>f(d)))&&canPl(g,s,d);
const canPl=(g,s,d)=>d.t=='Unit'||(isAtt(d)?spots(g,s,d).length>0:!!(EVT[d.id]||UPG[d.id]||d.T?.ev));
function playCard(g,s,d,o){if(g.dp>3){g.P[s].disc.push(d);return null}g.dp=(g.dp||0)+1;const nx=takeNx(g,s,d),r=playC(g,s,d,nx.amb||nx.rdy?{...o,amb:nx.amb||o?.amb,rdy:nx.rdy||o?.rdy}:o);if(r&&g.P[s].us.includes(r))for(const f of nx.do)f(g,s,r);g.P[s].pc=[...(g.P[s].pc||NOU),d];g.dp--;return r}
function playC(g,s,d,o){if(d.t=='Unit'){const u=playUnit(g,s,d,o);d.T?.gratis?.(g,s,u);return u}if(isAtt(d)){const u=spots(g,s,d).sort((a,b)=>uval(g,s,b)-uval(g,s,a))[0];if(u)attach(g,s,d,u);return u}const f=EVT[d.id]||UPG[d.id];g.P[s].disc.push(d);const sv=g.bad;g.keep=0;g.pd=d;f?f(g,s):d.T?.ev?.(g,s,{d});g.pd=null;if(g.keep){const i=g.P[s].disc.lastIndexOf(d);if(i>=0)g.P[s].disc.splice(i,1)}g.bad=sv;settle(g);return null}
TX=require('./text.js')({more:require('./more.js'),C,rem,pw,ar,kw,up:u=>up(u),nup,uval,avalue,targets,attack,base,dmg,heal:(...a)=>heal(...a),draw,discard,mill,rput,rtop,raid,cst:(g,s,d)=>cst(g,s,d),pev,playUnit,attach,enter,free,DEF,isAtt:d=>isAtt(d),okAt:(...a)=>okAt(...a),mk,nl,DIE,PLAY,ATK,EVT,draw0,takeRes,spots:(...a)=>spots(...a),named,pay,shows,hv,tok:(g,s,k)=>tok(g,s,DEF[k]),indirect,kbase:(g,s,n)=>kbase(g,s,n),nf,clone,score,settle,emit,drop,flip,atOnce,upsOf,stripUp,canPlay,playCard,seed:x=>x==null?seed:seed=x});
const find=n=>PRE.find(d=>d.name==n);
const DECKS={SidNew:find('Sidious without Pyre or BT-1'),SidTour:find('Sidious, no mercy'),HemB:find('Hemlock red, B rotation'),HemRed:find('Hemlock red, Cookeville winner'),HemDV:find('Hemlock, Data Vault'),Boba:find('Boba’s bombers'),Bossk:find('Bossk’s hunt'),Wicket:{...HERO.wicket,name:'Wicket'},Mace:{...HERO.mace,name:'Mace'},Lando:{...HERO.lando,name:'Lando'},Maul:{...HERO.maul,name:'Maul'},Talzin:{...HERO.talzin,name:'Talzin'},Vader:{...HERO.vader,name:'Vader'}};
for(const k in DECKS)DECKS[k]=deck(DECKS[k]);
module.exports={seed:x=>x==null?seed:seed=x,LOOK,settle,DIE,ATT,FT,deck,find,DECKS,game,est,play,step,acts,apply,score,clone,choose,W:BASEW,DEF,EVT,UPG,PLAY,ATK,rem,pw};
if(require.main===module){// node sim/engine.js lists cards whose effects aren't modeled
 const miss=[];for(const k in DECKS)for(const d of new Set(DECKS[k].main)){if(d.t!='Unit'&&!EVT[d.id]&&!UPG[d.id])miss.push(d.id+d.n);if(d.t=='Unit'&&/When Played|On Attack|When Defeated/.test(d.x)&&!PLAY[d.id]&&!ATK[d.id]&&!DIE[d.id])miss.push('~'+d.id+' '+d.n)}console.log('no effect coded:',miss);
 }
