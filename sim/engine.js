// Two-player Star Wars: Unlimited game simulator. See sim/README.md.
const {by,PRE,C}=require('./cards.js'),HERO=require('./opponents.js');
let seed=1;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// ---- card definitions
const DEF={};
function def(c){if(DEF[c.id])return DEF[c.id];const x=(c.x||'').replace(/\([^)]*\)/g,'');
 const d={id:c.id,n:c.n,full:c.n+(c.s||''),t:c.t,c:c.c||0,w:c.w||0,h:c.h||0,a:c.a,tr:c.tr||[],ar:(c.ar||[])[0]=='Space'?1:0,u:!!c.u,x,plot:/^Plot\b/m.test(x),k:{},raid:0,rest:0};
 for(const l0 of x.split('\n')){const l=l0.trim();const r=l.replace(/\b(Grit|Saboteur|Overwhelm|Sentinel|Hidden|Ambush|Shielded|Support|Raid \d|Restore \d|Plot)\b/gi,'').replace(/[\/,.\s]/g,'');if(r)continue;
  for(const m of l.matchAll(/\b(Grit|Saboteur|Overwhelm|Sentinel|Hidden|Ambush|Shielded|Support)\b/gi))d.k[m[1].toLowerCase()]=1;
  for(const m of l.matchAll(/Raid (\d)/gi))d.raid=+m[1];for(const m of l.matchAll(/Restore (\d)/gi))d.rest=+m[1]}
 return DEF[c.id]=d}
const TOK=(id,n,w,h,k={},raid=0)=>DEF[id]={id,n,full:n,t:'Unit',c:0,w,h,a:[],tr:[],ar:0,u:false,tok:1,x:'',k,raid,rest:0};
const BEAST=TOK('beast','Beast',3,3),MANDO=TOK('mando','Mandalorian',2,2,{shielded:1}),SPY=TOK('spy','Spy',0,2,{},2);
function deck(src){const L=def(by[src.leader]),b=by[src.base],B={n:b.n,s:b.s||'',h:b.h||30,a:b.a||[]};const main=[];
 const cost={};const fortFree=src.leader=='HMW_004';for(const[i,q]of Object.entries(src.main)){const d=def(by[i]);const ic=[...L.a,...B.a];let m=0;for(const a of d.a){const k=ic.indexOf(a);k<0?m++:ic.splice(k,1)}cost[d.id]=d.c+(fortFree&&/Fortify/i.test(d.x)?0:2*m);for(let j=0;j<q;j++)main.push(d)}
 const asp={};for(const d of main)for(const a of new Set(d.a))asp[a]=(asp[a]||0)+1;
 return{name:src.name,L,B,main,cost,mx:Math.max(...main.map(d=>cost[d.id])),best:Math.max(...Object.values(asp))/main.length}}
// ---- state
const NOU=[];const mk=(d)=>({d,dmg:0,ex:1,sh:0,xp:0,wk:0,adv:0,bw:0,bh:0,tw:0,th:0,ups:0,cond:0,fresh:1,lead:0,sent:0,lock:0,debt:0,own:-1,atkB:0,pilot:0,upg:NOU,rd:0,rs:0,gr:0,sb:0,bf:0,once:0,gv:0,ax:0,np:0,amb:0});
const cloneP=p=>({D:p.D,hp:p.hp,hand:p.hand.slice(),deck:p.deck.slice(),disc:p.disc.slice(),res:p.res,rd:p.rd,cr:p.cr,us:p.us.map(u=>({...u})),dep:p.dep,ep:p.ep,pl:p.pl,lex:p.lex,fort:p.fort,F:{...p.F},gun:p.gun,done:p.done,disc1:p.disc1,vindi:p.vindi,tg:p.tg});
const clone=g=>({P:[cloneP(g.P[0]),cloneP(g.P[1])],cur:g.cur,init:g.init,taken:g.taken,rn:g.rn,win:g.win,dep:0,ps:g.ps,guard:g.guard});
const nup=u=>u.sh+u.xp+u.wk+u.adv+u.upg.length+u.cond+u.pilot;const nf=(g,s)=>{let n=g.P[s].fort;for(const k in g.P[s].F)n+=g.P[s].F[k];return n};const up=u=>u.sh+u.xp+u.wk+u.adv+u.ups+u.cond+u.pilot>0;
const kbase=(g,s,n)=>g.P[s].D.B.s.includes(n);
const pw=(g,s,u)=>{let w=u.d.w+u.ax+u.xp-u.wk+u.adv+u.bw+u.tw;if(u.d.k.grit||u.gr||(u.d.id=='SEC_029'&&up(u)))w+=u.dmg;if(u.d.id=='LOF_062')w+=nup(u);if(u.d.id=='HMW_066')w+=nf(g,s);if(u.d.id=='HMW_073'&&up(u))w++;if(u.d.id=='JTL_170')for(const q of g.P)for(const v of q.us)if(v.dmg>0)w++;if(!u.lead&&u.d.a.includes('Heroism')&&!u.d.k.grit&&!u.gr&&g.P[s].D.L.id=='HMW_006'&&g.P[s].dep&&g.P[s].us.some(v=>v.lead))w+=u.dmg;if(u.d.ar&&g.P[s].F.HMW_271)w+=g.P[s].F.HMW_271;return w<0?0:w};
const mhp=u=>(u.d.id=='LOF_062'?nup(u):u.d.id=='HMW_073'&&up(u)?1:0)+u.d.h+u.ax+u.xp-u.wk+u.bh+u.th;const rem=u=>mhp(u)-u.dmg;
const kw=(g,s,u,k)=>{if(u.cond&&g.att===u)return 0;const id=u.d.id;
 if(k=='sentinel'){if(u.sent)return 1;if(id=='ASH_030')return!up(u);if(id=='LAW_105')return up(u);if(id=='ASH_243')return!u.ex;if(id=='ASH_049')return!g.P[s].us.some(v=>v!==u&&!v.lead&&!v.d.ar)}
 if(k=='saboteur'&&(u.sb||id=='ASH_030'&&up(u)))return 1;if(k=='overwhelm'&&g.P[s].F.HMW_112)return 1;
 if((k=='ambush'||k=='overwhelm')&&id=='HMW_118'&&g.P[s].res>=6)return 1;
 if(k=='ambush'&&u.amb)return 1;
 if(k=='ambush'&&id!='IC27_067'&&g.P[s].us.some(v=>v.d.id=='IC27_067'))return 1;
 return u.d.k[k]||0};
/* Vader, Might of the Empire: Raid 1 for units that cost 3 or more, deployed or not */
const raid=(g,s,u)=>u.d.raid+u.rd+(!u.lead&&u.d.c>=3&&g.P[s].D.L.id=='HMW_007'?1:0)+(u.d.id=='SEC_171'?g.P[1-s].us.filter(v=>v.dmg>0).length:0)+g.P[s].fort;
function uval(g,s,u){const w=pw(g,s,u),h=rem(u);if(h<=0)return 0;let v=W.one+w*W.pow+HP[Math.min(h,9)]*W.hp+u.sh*1.7+u.d.raid*.7+u.d.rest*.7;
 if(kw(g,s,u,'sentinel'))v+=W.sent;if(u.d.k.overwhelm)v+=.4;if(u.d.k.saboteur)v+=.4;if(u.cond)v*=.45;if(u.lock)v=v*.25-(u.lock==2?4:0);/* Shadow of Stygeon Prime also hurts its controller's base every round */if(u.debt)v*=.25;
 const id=u.d.id;v+=(EV[id]||0)+u.rd*.7+u.rs*.7+u.sb*.4;if(id=='HMW_066')v+=nf(g,s)*.7;if(!u.ex)v+=W.rdy+w*W.rdw;return v}
const EV={SEC_046:2,LAW_178:2,LAW_173:.8,LAW_174:1,LOF_130:.8,HMW_045:1,HMW_062:.8,JTL_237:3.5,JTL_240:1.5,ASH_146:1,HMW_115:.6,LAW_037:1.6,IC27_026:2,JTL_151:1,JTL_250:1.5,SEC_148:1,IC27_151:.7,JTL_162:1.5,ASH_153:1,HMW_044:.6,IC27_124:3,LAW_101:2,LAW_224:1.5,HMW_111:0,SEC_133:.8,IC27_102:.5,ASH_179:1,IC27_035:1,HMW_056:1,LOF_200:1.5,SEC_051:1.5};
// ---- effects
/* Disclose: the hand must show the listed aspect icons */
const shows=(g,s,need)=>{const n={};for(const a of need)n[a]=(n[a]||0)+1;for(const c of g.P[s].hand)for(const a of c.a)if(n[a])n[a]--;return Object.values(n).every(x=>!x)};
const E=s=>1-s;
function draw(g,s,n){const p=g.P[s];while(n--){if(p.deck.length)p.hand.push(p.deck.pop());else base(g,s,3,-1)}}
function heal(g,s,n){const p=g.P[s];if(g.P.some(q=>q.us.some(u=>u.d.id=='HMW_159')))return;const k=Math.min(n,p.D.B.h-p.hp);if(k<=0)return;p.hp+=k;for(const u of p.us)if(u.d.id=='IC27_026'){hit(g,s,k,{});break}}
function trig4(g,s,ex){const p=g.P[s];if(p.D.L.id!='HMW_011'||g.dep>6)return;const l=p.us.find(u=>u.lead);if(l||(!p.dep&&!p.lex)){if(!l)p.lex=1;g.dep++;ping(g,s,1,ex);g.dep--}}
function ncd(g,s){const p=g.P[s];if(p.D.L.id=='JTL_009'&&!p.dep&&!p.lex&&!g.boba){p.lex=1;g.boba=1;indirect(g,s,1);g.boba=0}}
function base(g,s,n,src,nc){if(n<=0)return;if(n>=5&&g.P[s].F.HMW_081){g.P[s].F.HMW_081--;draw(g,s,1);return}g.P[s].hp-=n;if(g.P[s].hp<=0&&g.win<0)g.win=E(s);if(src>=0){if(n>=4)trig4(g,src,'base');if(nc)ncd(g,src)}}
function dmg(g,s,u,n,src,nc){if(n<=0||rem(u)<=0)return 0;if(u.sh){u.sh--;return 0}if(n>2||n>=rem(u)){const v=g.P[s].us.find(v=>v.d.id=='ASH_062'&&v!==u&&v.sh&&rem(v)>0);if(v){v.sh--;return 0}}u.dmg+=n;const dead=rem(u)<=0;if(!dead&&u.d.id=='HMW_156')base(g,E(s),2,s,1);
 if(!dead&&u.d.id=='HMW_166'&&u.ex&&g.P[s].hand.length>2){const p=g.P[s];const i=p.hand.reduce((b,x,i)=>p.D.cost[x.id]>p.D.cost[p.hand[b].id]?i:b,0);p.disc.push(p.hand.splice(i,1)[0]);u.ex=0}
 if(u.d.c<=3&&!u.lead&&g.dep<5){for(const v of g.P[s].us)if(v.d.id=='HMW_045'&&v!==u&&rem(v)>0){g.dep++;hit(g,s,1,{});g.dep--}}
 if(src>=0){if(n>=4)trig4(g,src,u);if(nc)ncd(g,src)}return n}
function pick(g,s,f,sc){let b=null,bv=-1e9;for(const u of g.P[s].us)if(rem(u)>0&&(!f||f(u))){const v=sc(u);if(v>bv){bv=v;b=u}}return b}
function best(g,s,n,f){return pick(g,E(s),f,u=>u.sh?1.5:n>=rem(u)?uval(g,E(s),u)+1:Math.min(n,rem(u))*.9+uval(g,E(s),u)*.02)}
/* Best target for -n/-n, which Shields don't stop */
function bestMinus(g,s,n,f){return pick(g,E(s),f,u=>n>=rem(u)?uval(g,E(s),u)+1:Math.min(n,rem(u))*.9+uval(g,E(s),u)*.02)}
function hit(g,s,n,o){const f=o.f,t=best(g,s,n,f);if(t){dmg(g,E(s),t,n,s,1);return t}return null}
function ping(g,s,n,ex){const t=pick(g,E(s),u=>u!==ex&&!u.sh&&rem(u)<=n,u=>uval(g,E(s),u));if(t)dmg(g,E(s),t,n,s,1);else if(ex!='base')base(g,E(s),n,s,1);else hit(g,s,n,{})}
function weak(g,s,n,f){const t=pick(g,E(s),f,u=>rem(u)<=n?uval(g,E(s),u)+2:2+uval(g,E(s),u)*.05);if(t)t.wk+=n;return t}
function kill(g,s,f){const t=pick(g,E(s),f,u=>uval(g,E(s),u));if(t)t.dmg=999;return t}
/* Gallius Rax: +2/+2 for other units with two or more different keywords */
const kws=(g,s,u)=>Object.keys(u.d.k).length+(raid(g,s,u)>0?1:0)+(u.d.rest+u.rs>0?1:0);
function auras(g){for(const s of[0,1]){const U=g.P[s].us,r=U.find(v=>v.d.id=='ASH_100'&&rem(v)>0);for(const u of U)u.ax=r&&u!==r&&kws(g,s,u)>1?2:0}}
function settle(g){for(let it=0;it<12;it++){let any=0;auras(g);for(const s of[g.cur,E(g.cur)]){const p=g.P[s];for(let i=0;i<p.us.length;i++){const u=p.us[i];if(rem(u)>0)continue;any=1;p.us.splice(i--,1);
  if(u.lead){p.dep=0;p.ep=1;p.lex=1;if(u.pilot)p.disc.push(u.d);}else if(!u.d.tok)g.P[u.own>=0?u.own:s].disc.push(u.d);
  for(const x of u.upg){p.disc.push(x);if(x.id=='SEC_039')kill(g,s,v=>nl(v)&&rem(v)<=3)}
  p.lost=1;const e=E(s),q=g.P[e];
  for(const v of q.us){if(v.d.id=='LOF_130')base(g,s,1,e,1);if(v.d.id=='SEC_051'){const t=q.us.reduce((a,b)=>uval(g,e,b)>uval(g,e,a)?b:a);t.xp++}if(v.d.id=='HMW_062'&&u.wk&&!q.vindi){q.vindi=1;weak(g,e,1)}}
  if(!hush(g,s,u.d.id))DIE[u.d.id]?.(g,s,u)}}if(!any)return}}
/* Resources are a count, plus the Plot cards among them */
const rput=(p,c)=>{p.res++;if(c.plot)p.pl=[...p.pl,c]},rtop=p=>{if(p.deck.length)rput(p,p.deck.pop())};
function mill(g,s){const p=g.P[s];if(!p.deck.length)return null;const c=p.deck.pop();p.disc.push(c);return c}
function discard(g,s,rand){const p=g.P[s];if(!p.hand.length)return null;let i=0;if(rand)i=Math.min(p.hand.length-1,rnd()*p.hand.length|0);else for(let k=1;k<p.hand.length;k++)if(hv(p,p.hand[k])<hv(p,p.hand[i]))i=k;const c=p.hand.splice(i,1)[0];p.disc.push(c);return c}
const hv=(p,c)=>-Math.abs(p.D.cost[c.id]-p.res-1);
function enter(g,s,d,o={}){const u=mk(d);if(o.amb)u.amb=1;if(o.rdy||d.id=='HMW_203')u.ex=0;if(d.k.shielded){u.sh++;g.P[s].tg=1}g.P[s].us.push(u);return u}
function tok(g,s,d){return enter(g,s,d)}
/* Persecutor: 3 damage to each unit in the arena where it helps most */
const law178=(g,s)=>{let b=-1,bv=0;for(const a of[0,1]){let v=0;for(const q of[0,1])for(const u of g.P[q].us)if(u.d.ar==a&&rem(u)>0&&!u.sh){const x=3>=rem(u)?uval(g,q,u)+1:2.4;v+=q==s?-x:x}if(v>bv){bv=v;b=a}}if(b>=0)for(const q of[0,1])for(const u of[...g.P[q].us])if(u.d.ar==b)dmg(g,q,u,3,q==s?-1:s,q!=s)};
const DIE={IC27_116:(g,s)=>draw(g,s,1),LAW_189:(g,s)=>base(g,E(s),2,s,1),HMW_202:(g,s)=>inf(g,s),IC27_099:(g,s)=>{const t=pick(g,s,u=>u.ex&&u.d.tr.includes('IMPERIAL'),u=>pw(g,s,u));if(t)t.ex=0},LAW_097:(g,s)=>heal(g,s,2),IC27_015:(g,s)=>heal(g,s,2),LOF_057:(g,s)=>{const p=g.P[s];const k=p.deck.slice(-5).findIndex(c=>c.tr.includes('FORCE')&&c.t=='Unit');if(k>=0){const i=Math.max(0,p.deck.length-5)+k;p.hand.push(p.deck.splice(i,1)[0])}},
 ASH_097:(g,s)=>{const p=g.P[s];let b=-1;p.disc.forEach((c,i)=>{if(!c.u&&c.t=='Unit'&&c.tr.includes('IMPERIAL')&&(b<0||c.c>p.disc[b].c))b=i});if(b>=0)p.hand.push(p.disc.splice(b,1)[0])},
 JTL_162:(g,s)=>indirect(g,s,3),SEC_148:(g,s)=>{if(shows(g,s,['Aggression','Heroism']))tok(g,s,SPY).ex=0},ASH_153:(g,s)=>hit(g,s,2,{}),SEC_094:(g,s)=>{if(shows(g,s,['Command','Command','Heroism']))draw(g,s,1)},HMW_044:(g,s)=>{const p=g.P[s];if(p.res<g.P[E(s)].res&&p.hand.length>1){discard(g,s);rput(p,p.disc.pop());rtop(p)}},
 IC27_124:(g,s)=>{for(const u of g.P[E(s)].us)dmg(g,E(s),u,5,s,1);base(g,E(s),5,s,1)},LOF_200:(g,s)=>{const t=pick(g,E(s),u=>!u.lead&&!u.d.ar,u=>uval(g,E(s),u));if(t){const q=g.P[E(s)];q.us.splice(q.us.indexOf(t),1);if(!t.d.tok)q.deck.unshift(t.d)}},
 HMW_056:(g,s)=>{const p=g.P[s],i=p.disc.lastIndexOf(DEF.HMW_056);if(i>=0){p.disc.splice(i,1);p.deck.push(DEF.HMW_056);heal(g,s,2)}},JTL_041:(g,s)=>kill(g,s,u=>!u.lead)};
const bounce=(g,s,mx)=>{const e=E(s),t=pick(g,e,u=>!u.lead&&u.d.c<=mx,u=>uval(g,e,u));if(t){const q=g.P[e];q.us.splice(q.us.indexOf(t),1);if(!t.d.tok)q.hand.push(t.d)}return t};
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
const PLAY={LAW_237:sort3,LAW_078:(g,s)=>PLAY.SEC_163(g,s),IC27_116:cards2,HMW_230:(g,s)=>{if(kbase(g,s,'Tatooine')||g.P[s].us.filter(u=>u.d.tr.includes('TUSKEN')).length>1)exh(g,s,u=>!u.d.ar)},LAW_083:(g,s)=>{const p=g.P[s],q=g.P[E(s)];if(p.hand.length<q.hand.length)draw(g,s,1);if(p.res<q.res)rtop(p)},HMW_221:(g,s)=>{const t=pick(g,s,u=>!u.d.k.sentinel,rem);if(t)t.sent=1},HMW_222:(g,s)=>{if(!kbase(g,s,'Tatooine'))return;const e=E(s);for(const u of g.P[e].us){const i=u.upg.findIndex(x=>x.c<=3);if(i>=0){const d=u.upg[i];u.upg=u.upg.filter((_,k)=>k!=i);u.bw-=d.w;u.bh-=d.h;u.ups--;g.P[e].hand.push(d);return}}},JTL_170:(g,s)=>{for(const u of[...g.P[E(s)].us])dmg(g,E(s),u,1,s,1)},IC27_143:(g,s,u)=>xatk(g,s,{},v=>v!==u),SEC_171:(g,s)=>hit(g,s,1,{}),HMW_202:inf,IC27_082:(g,s)=>hit(g,s,3,{f:u=>!u.d.ar}),HMW_035:(g,s)=>{const m=myBest(g,s);if(m){m.sh++;g.P[s].tg=1}xatk(g,s,{evenEx:1,noBase:1})},HMW_186:(g,s)=>{base(g,E(s),2,s,1);hit(g,s,2,{})},ASH_176:(g,s,u)=>{const t=hit(g,s,3,{f:v=>!v.d.ar});if(t&&rem(t)<=0)u.adv+=3},IC27_092:(g,s)=>{const p=g.P[s];if(p.deck.length){p.deck.pop();p.res++}},HMW_158:(g,s,u)=>{const t=pick(g,s,v=>v.d.id=='HMW_156'&&rem(v)>4&&!v.sh,rem)||u;dmg(g,s,t,4,s,1)},LAW_178:law178,IC27_108:(g,s,u)=>{if(g.P[s].us.length<g.P[E(s)].us.length)u.ex=0},LOF_070:(g,s)=>{const p=g.P[s];let n=0;if(p.disc.some(c=>c.a.includes('Villainy')))n++;if(p.disc.some(c=>c.a.includes('Heroism')))n++;while(n--){const t=bestMinus(g,s,3);if(t)t.th-=3,t.tw-=3,settle(g)}},
 LAW_039:(g,s,u)=>{u.xp++;hit(g,s,pw(g,s,u),{f:v=>!v.d.ar})},HMW_062:(g,s)=>weak(g,s,1),ASH_053:(g,s)=>{let l=6;for(;;){const t=pick(g,E(s),u=>!u.lead&&rem(u)<=l,u=>uval(g,E(s),u)-rem(u)*.9);if(!t)break;l-=rem(t);t.dmg=999;tok(g,s,MANDO)}},
 JTL_041:(g,s)=>kill(g,s),SEC_037:(g,s)=>{const t=shows(g,s,['Vigilance','Vigilance','Villainy'])&&pick(g,E(s),u=>1,u=>uval(g,E(s),u));if(t){t.ex=1;t.lock=1}},HMW_036:(g,s,u)=>{const p=g.P[s];while(p.rd>=3){p.rd-=3;hit(g,s,pw(g,s,u),{})}},LAW_101:law101,
 HMW_110:(g,s)=>{const e=E(s),t=pick(g,e,u=>!u.lead&&u.d.c<=3&&rem(u)>2&&!(u.d.u&&g.P[s].us.some(v=>v.d.full==u.d.full)),u=>uval(g,e,u));if(t){const q=g.P[e];q.us.splice(q.us.indexOf(t),1);t.own=t.own>=0?t.own:e;t.wk+=2;g.P[s].us.push(t)}},
 ASH_133:trask,ASH_148:(g,s)=>{const c=discard(g,E(s));if(c){let n=c.c;while(n>0){const t=pick(g,E(s),u=>!u.sh&&rem(u)<=n,u=>uval(g,E(s),u)/rem(u));if(!t){hit(g,s,n,{});break}const r=rem(t);n-=r;dmg(g,E(s),t,r,s,1)}}},
 LAW_191:skeen,JTL_143:(g,s)=>indirect(g,s,4),
 HMW_042:(g,s,u)=>{const t=pick(g,s,v=>v!==u&&v.ex&&!v.lock,v=>pw(g,s,v));if(t){t.ex=0;heal(g,s,t.d.c)}},IC27_109:(g,s,u)=>{for(const q of[0,1])for(const v of[...g.P[q].us])if(v!==u){dmg(g,q,v,4,q==s?-1:s,q!=s);if(q==s&&rem(v)<=0)draw(g,s,1)}},
 SEC_163:(g,s)=>{const t=pick(g,E(s),u=>u.sh||u.xp||u.adv,u=>u.sh*2+u.xp);if(t){t.sh?t.sh--:t.xp?t.xp--:t.adv--}else{const m=pick(g,s,u=>u.wk||u.cond,u=>uval(g,s,u));if(m)m.cond?m.cond=0:m.wk--}},
 HMW_177:(g,s,u)=>{if(kbase(g,s,'Endor')||g.P[s].us.some(v=>v!==u&&v.d.tr.includes('EWOK'))){base(g,E(s),1,s,1);hit(g,s,1,{})}},SEC_172:(g,s)=>xatk(g,s),
 JTL_240:fire,HMW_159:(g,s)=>base(g,E(s),4,s,1),JTL_140:(g,s)=>{const h=new Set;for(let i=0;i<3;i++){const t=best(g,s,1,u=>!h.has(u));if(t){h.add(t);dmg(g,E(s),t,1,s,1)}}},ASH_146:just,
 LAW_075:(g,s)=>{const t=exh(g,s);if(t&&t.d.c<=3)discard(g,E(s))},ASH_194:(g,s)=>hit(g,s,1,{f:u=>u.d.ar}),
 HMW_046:(g,s)=>hit(g,s,g.P[s].res-3,{f:u=>!u.d.ar}),HMW_043:(g,s)=>{const p=g.P[s];const top=p.deck.splice(-8);const l=top.filter(c=>c.t=='Unit'&&c.c<=4).sort((a,b)=>b.c-a.c).slice(0,2);for(const c of l)top.splice(top.indexOf(c),1);p.deck.unshift(...top);for(const c of l){const v=playUnit(g,s,c);dmg(g,s,v,2,-1);settle(g)}},
 IC27_110:(g,s)=>base(g,E(s),g.P[E(s)].hp>>1,s,1),HMW_204:(g,s)=>{const p=g.P[s];let b=-1;p.disc.forEach((c,i)=>{if(c.t=='Unit'&&(p.D.cost[c.id]||c.c)-3<=p.rd&&(b<0||c.c>p.disc[b].c))b=i});if(b>=0){const c=p.disc.splice(b,1)[0];p.rd-=Math.max(0,(p.D.cost[c.id]||c.c)-3);playUnit(g,s,c,{rdy:1}).debt=1}},
 HMW_152:(g,s)=>tok(g,E(s),BEAST),ASH_179:(g,s)=>{base(g,s,5,-1);const t=best(g,s,10,u=>!u.d.ar);if(t){dmg(g,E(s),t,5,s,1);dmg(g,E(s),t,5,s,1)}},
 JTL_096:(g,s,u)=>{const p=g.P[s];if(p.rd>=2){p.rd-=2;u.xp+=2;u.gnd=1}},HMW_165:(g,s,u)=>{const t=pick(g,s,v=>v!==u&&v.ex&&!v.lock&&pw(g,s,v)<=3,v=>pw(g,s,v)+raid(g,s,v));if(t)t.ex=0},HMW_130:(g,s)=>hit(g,s,1,{f:u=>!u.d.ar}),
 JTL_153:(g,s)=>hit(g,s,g.P[s].hand.length,{}),LOF_100:(g,s)=>{const p=g.P[s];const top=p.deck.splice(-7);const l=top.filter(c=>c.t=='Unit'&&p.D.cost[c.id]-3<=p.rd).sort((a,b)=>b.c-a.c)[0];if(l){top.splice(top.indexOf(l),1);p.rd-=Math.max(0,p.D.cost[l.id]-3)}p.deck.unshift(...top);if(l)playUnit(g,s,l)},
 IC27_077:(g,s,u)=>xatk(g,s,{evenEx:1,noBase:1,over:1},v=>v!==u),IC27_119:(g,s)=>{const a=mill(g,E(s)),b=mill(g,E(s));if(a&&b)hit(g,s,Math.abs(a.c-b.c),{})},
 SEC_051:(g,s)=>{for(const u of g.P[E(s)].us)u.th-=3,u.tw-=3},LAW_089:(g,s)=>bounce(g,s,2),LAW_224:lib,IC27_039:(g,s)=>kill(g,s,u=>u.d.c<=3&&!u.lead),IC27_163:(g,s)=>{for(const u of g.P[E(s)].us)u.tw-=7},HMW_078:(g,s,u)=>{kill(g,s,v=>v.atkB&&!v.lead)}};
function law101(g,s){let b=null,bv=0;for(const a of['Vigilance','Command','Aggression','Cunning','Villainy','Heroism']){let v=0;for(const u of g.P[E(s)].us)if(u.d.a.includes(a))v+=rem(u)<=2?uval(g,E(s),u):2;if(v>bv){bv=v;b=a}}if(b)for(const u of g.P[E(s)].us)if(u.d.a.includes(b))u.th-=2,u.tw-=2}
function indirect(g,s,n){ // s deals n; the defender assigns it between base and sturdy units
 const e=E(s),q=g.P[e];let toBase=0;const m=new Map;
 if(g.P[s].us.some(u=>u.d.id=='JTL_143'&&rem(u)>0)){while(n>0&&q.hp>n){const t=pick(g,e,u=>!m.has(u)&&rem(u)<=n,u=>uval(g,e,u)/rem(u));if(!t||uval(g,e,t)<rem(t)*1.25)break;m.set(t,rem(t));n-=rem(t)}toBase=n}
 else for(let i=0;i<n;i++){let b=null,bv=1.25+(q.hp-toBase<15?.9:0);for(const u of q.us){const r=rem(u)-(m.get(u)||0);const v=r<=1?uval(g,e,u):r<=2?1.8:r<=3?1.15:.8;if(v<bv){bv=v;b=u}}if(b)m.set(b,(m.get(b)||0)+1);else toBase++}
 for(const[u,k]of m){u.dmg+=k;if(k>=4)trig4(g,s,u)}if(toBase)base(g,e,toBase,s,0);ncd(g,s)}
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
const EVT={HMW_192:(g,s)=>fight(g,s,{rv:1}),IC27_176:(g,s)=>{if(!g.P[s].us.some(u=>!u.ex))return 0;xatk(g,s,{tw:2,sab:1});return 1},ASH_185:(g,s)=>{if(!g.P[s].us.some(u=>rem(u)>0&&pw(g,s,u)>3))return 0;draw(g,s,2);return 1},LAW_133:(g,s)=>{if(!kill(g,s,nl))return 0;heal(g,s,3);return 1},JTL_043:(g,s)=>!!kill(g,s,nl),JTL_078:(g,s)=>!!kill(g,s,u=>nl(u)&&u.d.tr.includes('VEHICLE')),SEC_078:(g,s)=>{for(const p of g.P)for(const u of p.us)if(u.d.ar)u.dmg=999;return 1},
 LAW_044:(g,s)=>{const n=g.P[E(s)].us.length;for(const p of g.P)for(const u of p.us)u.dmg=999;settle(g);base(g,E(s),n,s,1);return 1},JTL_144:(g,s)=>{const t=pick(g,E(s),u=>nl(u)&&!u.sh&&rem(u)>2,u=>rem(u)*1.1);if(!t)return 0;dmg(g,E(s),t,rem(t)-1,s,1);return 1},
 IC27_136:(g,s)=>!!hit(g,s,4,{}),HMW_100:(g,s)=>!!weak(g,s,kbase(g,s,'Naboo')?2:1),HMW_193:(g,s)=>{const t=hit(g,s,1,{});settle(g);if(kbase(g,s,'Endor')){xatk(g,s,{tw:2});return 1}return!!t},SEC_183:(g,s)=>{let n=0;for(const q of[0,1])for(const u of g.P[q].us)if(u.dmg>0){dmg(g,q,u,3,q==s?-1:s,q!=s);n=1}return n},
 LAW_217:(g,s)=>{const t=exh(g,s);if(!t)return 0;const q=g.P[E(s)],i=q.hand.findIndex(c=>c.a.some(a=>t.d.a.includes(a)));if(i>=0)q.disc.push(q.hand.splice(i,1)[0]);return 1},IC27_168:(g,s)=>{const t=exh(g,s);xatk(g,s,{tw:3});return 1},HMW_207:(g,s)=>{const t=pick(g,E(s),u=>1,u=>(u.sh?1:rem(u)<=1?uval(g,E(s),u):1)+(u.ex?0:pw(g,E(s),u)*.5));if(!t)return 0;dmg(g,E(s),t,1,s,1);t.ex=1;return 1},
 HMW_151:(g,s)=>{if(kbase(g,s,'Kashyyyk'))fight(g,s);g.P[s].res++;g.keep=1;return 1},HMW_114:(g,s)=>fight(g,s,{ar:1,breach:1}),LAW_168:(g,s)=>fight(g,s,{ar:1,xp:1}),LOF_128:(g,s)=>fight(g,s,{hp:1,f:u=>!u.d.tr.includes('VEHICLE')}),
 IC27_030:(g,s)=>{const t=pick(g,E(s),nl,u=>uval(g,E(s),u));if(!t)return 0;const w=pw(g,E(s),t);t.dmg=999;base(g,s,w,-1);return 1},HMW_102:(g,s)=>!!kill(g,s,u=>nl(u)&&pw(g,E(s),u)<=4),
 IC27_044:(g,s)=>{const t=bestMinus(g,s,4,u=>u.fresh);if(!t)return 0;t.th-=4;t.tw-=4;return 1},IC27_166:(g,s)=>{const t=bounce(g,s,99);const m=myBest(g,s);if(m)m.sh++;return!!t},HMW_218:(g,s)=>{const e=E(s),t=pick(g,e,nl,u=>uval(g,e,u));if(!t)return 0;const q=g.P[e];q.us.splice(q.us.indexOf(t),1);if(!t.d.tok)q.deck.unshift(t.d);return 1}};
const okAt=(d,u)=>!(/non-Vehicle/.test(d.x)&&u.d.tr.includes('VEHICLE'))&&!(/unique non-Vehicle/.test(d.x)&&!u.d.u)&&!(/3 or less power/.test(d.x)&&u.d.w+u.xp+u.bw>3);
const ucost=(g,s,d,u)=>Math.max(0,g.P[s].D.cost[d.id]-(d.id=='LAW_129'&&u.d.u?1:0)-(u.d.id=='LOF_058'&&!(u.once&2)?1:0));
const ATT=new Set(['IC27_111','LOF_040','LAW_129','ASH_087','ASH_086','LOF_238','ASH_182','IC27_052','IC27_133','HMW_252','ASH_135','IC27_093','ASH_055','SEC_039','HMW_190','HMW_191','HMW_096','HMW_097','ASH_199','HMW_235']);
const FT=new Set(['HMW_070','HMW_112','HMW_271','HMW_206','HMW_172','HMW_081']);
function attach(g,s,d,u){u.upg=[...u.upg,d];u.bw+=d.w;u.bh+=d.h;u.ups++;const id=d.id,p=g.P[s];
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
const UPG={/* Frozen in Carbonite: 3 marks a lock that never lifts and does nothing else */IC27_150:(g,s)=>{const t=pick(g,E(s),u=>nl(u)&&!u.lock,u=>uval(g,E(s),u));if(!t)return 0;t.lock=3;t.ex=1;return 1},SEC_038:(g,s)=>{const t=pick(g,E(s),u=>!u.cond&&!u.lead,u=>uval(g,E(s),u));if(!t)return 0;t.cond=1;return 1},LOF_091:(g,s)=>{const m=pick(g,s,u=>1,u=>pw(g,s,u));if(!m)return 0;m.bw+=2;m.bh+=2;m.ups++;hit(g,s,pw(g,s,m),{});return 1},LAW_077:(g,s)=>{const t=pick(g,E(s),u=>nl(u)&&!u.lock,u=>uval(g,E(s),u));if(!t)return 0;t.lock=2;t.ex=1;return 1},HMW_126:(g,s)=>{g.P[s].fort++;g.keep=1;return 1}};
function targets(g,s,u,noBase){const e=E(s),a=ar(u),q=g.P[e].us.filter(t=>rem(t)>0&&ar(t)==a);const sab=kw(g,s,u,'saboteur');const sen=q.filter(t=>kw(g,e,t,'sentinel'));if(sen.length&&!sab)return sen;
 const l=q.filter(t=>!(t.fresh&&t.d.k.hidden));if(!noBase&&u.d.id!='ASH_034')l.push(null);return l}
function attack(g,s,u,t,o={}){const e=E(s),P=g.P[s];u.ex=1;g.att=u;if(!t)u.atkB=1;const r=(u.cond?0:u.d.rest+u.rs+(u.d.id=='HMW_066'?nf(g,s):0)+(u.d.id=='IC27_037'&&up(u)?2:0))+(o.rest||0);if(u.bf&&!u.cond)discard(g,s);if(r)heal(g,s,r);if(!u.cond&&!hush(g,s,u.d.id))ATK[u.d.id]?.(g,s,u);if(t?.d.id=='SEC_098'&&shows(g,e,['Command','Heroism']))heal(g,e,1);
 if(o.sup=='ASH_072'&&rem(u)>=3)draw(g,s,1);if(o.sup=='ASH_168')t&&dmg(g,e,t,1,s,1);if(u.d.id=='ASH_168'&&t)dmg(g,e,t,up(u)?2:1,s,1);
 if(t&&t.d.c>u.d.c&&P.D.L.id=='HMW_014'&&!P.dep&&!P.lex){P.lex=1;draw(g,s,1)}
 if(rem(u)>0){let w=pw(g,s,u)+(u.cond?0:raid(g,s,u))+(o.tw||0)+(u.d.id=='ASH_241'&&t&&t.dmg>0?2:0);if(u.cond)w=Math.max(0,w-(shows(g,e,['Vigilance','Villainy'])?6:0));
  if(!t)base(g,e,w,s,0);else if(rem(t)<=0){if(kw(g,s,u,'overwhelm')||o.over)base(g,e,w,s,0)}else if(!u.np&&!t.np){if(kw(g,s,u,'saboteur'))t.sh=0;let dw=pw(g,e,t);if(u.d.id=='IC27_157'&&t.ex)dw=Math.max(0,dw-4);const hr=rem(t),sh=t.sh;/* Greedo deals combat damage second */const g1=u.d.id=='IC27_142',g2=t.d.id=='IC27_142';if(g1&&!g2){if(dw)dmg(g,s,u,dw,e,0);if(rem(u)>0)dmg(g,e,t,w,s,0);else w=0}else if(g2&&!g1){dmg(g,e,t,w,s,0);if(dw&&rem(t)>0)dmg(g,s,u,dw,e,0)}else{dmg(g,e,t,w,s,0);if(dw)dmg(g,s,u,dw,e,0)}if(!sh&&w>hr&&(kw(g,s,u,'overwhelm')||o.over)&&g.win<0)base(g,e,w-hr,s,0);t.adv=0}}
 if(P.D.L.id=='ASH_005'){const L=P.us.some(v=>v.lead&&rem(v)>0),o=rem(u)>0&&u.dmg>0;if(L){if(P.D.B.h-P.hp>=2&&!(o&&u.dmg>1&&P.hp>12))heal(g,s,2);else if(o)u.dmg=Math.max(0,u.dmg-2);else heal(g,s,2)}else if(!P.dep&&!P.lex&&o){P.lex=1;u.dmg--}}
 u.adv=0;g.att=null;if(u.d.id=='ASH_036'&&t&&rem(t)<=0){const m=myBest(g,s,v=>v!==u&&!v.ex)||u;m.adv+=3}settle(g);if(u.lead&&u.d.id=='SEC_003'&&rem(u)>0&&!g.lama){const c=bestUp(g,s,P.disc);if(c){g.lama=1;P.disc.splice(P.disc.indexOf(c[0]),1);P.rd-=c[2];attach(g,s,c[0],c[1]);g.lama=0}}}
function bestUp(g,s,from){let b=null,bv=0;for(const d of from){if(!ATT.has(d.id))continue;for(const u of g.P[s].us){if(u.d.tr.includes('VEHICLE')||!okAt(d,u))continue;const c=Math.max(0,ucost(g,s,d,u)-1);if(c>g.P[s].rd)continue;const v=d.w+d.h+uval(g,s,u)*.05-c*.3;if(v>bv){bv=v;b=[d,u,c]}}}return b}
/* Only one copy of a unique unit can stay: its controller keeps the more valuable one */
function playUnit(g,s,d,o){const old=d.u&&g.P[s].us.find(u=>u.d.full==d.full&&rem(u)>0&&(!u.lead||u.pilot)),u=enter(g,s,d,o);if(old)(old.pilot||uval(g,s,old)>uval(g,s,u)?u:old).dmg=999;if(!hush(g,s,d.id))PLAY[d.id]?.(g,s,u);settle(g);if(!g.P[s].us.includes(u))return u;
 if(d.c<=3&&g.P[s].us.some(v=>v!==u&&v.d.id=='HMW_115'))heal(g,s,1);if(g.P[s].us.some(v=>v.d.id=='HMW_124'))xatk(g,s,{tw:2});if(d.tr.includes('FORCE'))for(const v of g.P[s].us)if(v.d.id=='LOF_096')v.sent=1;
 if(d.k.support)xatk(g,s,{sup:d.id,over:d.k.overwhelm,sab:d.k.saboteur,tw:d.raid},v=>v!==u);
 ambush(g,s,u);return u}
/* Fett's Firespray, Settling the Score, lets Ambush attacks hit the base */
function ambush(g,s,u,stay){if(!g.P[s].us.includes(u)||!kw(g,s,u,'ambush'))return;u.ex=0;let b,bv=.3;for(const t of targets(g,s,u,!g.P[s].us.some(v=>v.d.id=='HMW_053'))){const v=avalue(g,s,u,t);if(v>bv){bv=v;b=t}}if(b!==undefined)attack(g,s,u,b);else if(!stay)u.ex=1}
function pay(p,c){const k=Math.min(p.rd,c);p.rd-=k;p.cr-=c-k}
const tax=(g,s)=>g.P[E(s)].us.some(u=>u.d.id=='IC27_043'&&u.ex)?3:0;
function apply(g,a){const s=g.cur,p=g.P[s];g.att=null;g.dep=0;
 if(a.k=='play'){const d=p.hand[a.i];p.hand.splice(a.i,1);pay(p,p.D.cost[d.id]+tax(g,s));if(d.t=='Unit'){playUnit(g,s,d);const rv=p.us.find(u=>u.d.id=='ASH_102'),nu=p.us[p.us.length-1];if(rv&&nu&&nu.d===d){hit(g,s,pw(g,s,nu),{f:v=>ar(v)==ar(nu)});settle(g)}}else if(FT.has(d.id)){fortify(g,s,d);settle(g)}else if(a.v!=null){const u=p.us[a.v];p.rd+=p.D.cost[d.id]-ucost(g,s,d,u);attach(g,s,d,u)}else{g.keep=0;const ok=(EVT[d.id]||UPG[d.id])(g,s);if(!ok)g.bad=1;if(!g.keep)p.disc.push(d);settle(g)}}
 else if(a.k=='atk'){const u=p.us[a.u],t=a.t<0?null:g.P[E(s)].us[a.t];attack(g,s,u,t,{})}
 else if(a.k=='dep'){p.dep=1;const L=p.D.L;if(a.v>=0){const u=p.us[a.v];u.bw+=4;u.bh+=4;u.pilot=1;u.lead=1;let n=4;while(n>0){const t=pick(g,E(s),x=>!x.sh&&rem(x)<=n,x=>uval(g,E(s),x)/rem(x));if(!t){hit(g,s,n,{});break}const r=rem(t);n-=r;dmg(g,E(s),t,r,s,1)}}
  else{const u=mk(L);u.lead=1;u.ex=0;if(L.k.shielded){u.sh++;p.tg=1}p.us.push(u);if(L.id=='HMW_018')ambush(g,s,u,1);if(L.id=='IC27_004')rtop(p);if(L.id=='LAW_018'&&p.cr>0)p.cr+=2;if(L.id=='LOF_001')for(let k=0;k<6;k++){const l=p.disc.filter(c=>ATT.has(c.id)&&ucost(g,s,c,u)<=p.rd).sort((a,b)=>b.w+b.h-a.w-a.h)[0];if(!l||!p.us.includes(u))break;p.disc.splice(p.disc.indexOf(l),1);p.rd-=ucost(g,s,l,u);attach(g,s,l,u)}}settle(g);
  if(a.q>=0){const d=p.pl[a.q];p.pl=p.pl.filter((_,i)=>i!=a.q);p.res--;rtop(p);pay(p,p.D.cost[d.id]+tax(g,s));if(d.t=='Unit')playUnit(g,s,d);else{if(!EVT[d.id]?.(g,s))g.bad=1;p.disc.push(d);settle(g)}}}
 else if(a.k=='lead'){p.lex=1;const id=p.D.L.id;if(id=='HMW_003'){p.rd--;weak(g,s,1,u=>!u.wk)}else if(id=='LOF_001'){const i=p.hand.findIndex(c=>ATT.has(c.id));if(i>=0){p.disc.push(p.hand.splice(i,1)[0]);draw(g,s,1)}}else if(id=='ASH_003'){p.rd--;const t=lone(g,s);if(t){t.tw+=2;t.th+=2}}else if(id=='SEC_003'){const b=bestUp(g,s,p.hand);if(b){p.hand.splice(p.hand.indexOf(b[0]),1);p.rd-=b[2];attach(g,s,b[0],b[1]);if(p.us.includes(b[1]))dmg(g,s,b[1],1,-1)}}else if(id=='HMW_015'){const t=pick(g,E(s),u=>u.dmg>0&&u.dmg<900,u=>rem(u)<=0?0:uval(g,E(s),u)*.1+(rem(u)<=1?-1:1));if(t){t.dmg--;t.wk++}}else if(id=='LAW_018'){p.rd--;if(rnd()<p.D.best)p.cr++;mill(g,s)}else if(id=='HMW_018'){const d=p.hand.splice(a.i,1)[0];pay(p,p.D.cost[d.id]+1+tax(g,s));playUnit(g,s,d,{amb:1})}else if(id=='LAW_006'){if(xpBest(g,s))g.P[E(s)].cr++}else if(id=='IC27_002'){p.rd--;xpBest(g,s,u=>u.dmg>0)}else if(id=='HMW_005'){p.rd--;jar(g,s)}else if(id=='HMW_006'){p.rd--;const u=p.us[a.u],q=u.gr;u.gr=1;attack(g,s,u,a.t<0?null:g.P[E(s)].us[a.t],{});u.gr=q}else if(id=='IC27_004'){p.rd--;attack(g,s,p.us[a.u],a.t<0?null:g.P[E(s)].us[a.t],{rest:2})}settle(g)}
 else if(a.k=='t6'){const T=p.us[a.u];T.ex=1;let b=null,bv=0;for(const u of p.us)if(u!==T&&!u.ex&&rem(u)>0)for(const t of targets(g,s,u)){const v=avalue(g,s,u,t,{tw:2});if(v>bv){bv=v;b=[u,t]}}if(b){b[0].tw+=2;b[0].th+=2;attack(g,s,b[0],b[1])}else g.bad=1}
 else if(a.k=='gun'){p.gun=1;discard(g,s);hit(g,s,2,{});settle(g)}
 else if(a.k=='init'){g.init=s;g.taken=1;p.done=1}
 else p.pass=1;
 return g}
function acts(g){const s=g.cur,p=g.P[s],e=E(s),L=[];const m=p.rd+p.cr,tx=tax(g,s),seen={};
 p.hand.forEach((d,i)=>{if(seen[d.id])return;seen[d.id]=1;if(d.t!='Unit'&&hush(g,s,d.id))return;if(ATT.has(d.id)){p.us.map((u,v)=>[u,v]).filter(([u])=>okAt(d,u)&&!u.cond&&ucost(g,s,d,u)+tx<=p.rd).sort((a,b)=>uval(g,s,b[0])-uval(g,s,a[0])).slice(0,4).forEach(([u,v])=>L.push({k:'play',i,v}));return}if(p.D.cost[d.id]+tx<=m)L.push({k:'play',i})});if(p.F.HMW_172&&!p.gun&&p.hand.length)L.push({k:'gun'});
 const at=(k)=>p.us.forEach((u,i)=>{if(u.ex)return;for(const t of targets(g,s,u))L.push({k,u:i,t:t?g.P[e].us.indexOf(t):-1})});at('atk');
 const id=p.D.L.id;if(!p.dep&&!p.ep&&p.res>=p.D.L.c){const pl=[-1];p.pl.forEach((d,i)=>{if(p.D.cost[d.id]+tx<=m&&p.pl.findIndex(x=>x.id==d.id)==i)pl.push(i)});
  for(const q of pl){L.push({k:'dep',v:-1,q});if(id=='JTL_009')p.us.forEach((u,i)=>{if(u.d.tr.includes('VEHICLE'))L.push({k:'dep',v:i,q})})}}
 if(!p.dep&&!p.lex){if(id=='HMW_015'||id=='SEC_003'&&bestUp(g,s,p.hand)||id=='LOF_001'&&p.hand.some(c=>ATT.has(c.id))||id=='ASH_003'&&p.rd>0&&lone(g,s))L.push({k:'lead'});if((id=='HMW_003'||id=='LAW_018')&&p.rd>0)L.push({k:'lead'});if(id=='IC27_004'&&p.rd>0)at('lead');if(id=='HMW_018')p.hand.forEach((d,i)=>{if(d.t=='Unit'&&d.w<=3&&p.D.cost[d.id]+1+tx<=m&&p.hand.findIndex(x=>x.id==d.id)==i)L.push({k:'lead',i})});if(id=='HMW_006'&&p.rd>0)p.us.forEach((u,i)=>{if(!u.ex&&u.d.a.includes('Heroism'))for(const t of targets(g,s,u))L.push({k:'lead',u:i,t:t?g.P[e].us.indexOf(t):-1})});if(id=='LAW_006'&&p.us.length||id=='IC27_002'&&p.rd>0&&p.us.some(u=>u.dmg>0)||id=='HMW_005'&&p.rd>0&&p.tg)L.push({k:'lead'})}
 p.us.forEach((u,i)=>{if(u.d.id=='ASH_109'&&!u.ex&&p.us.some(v=>v!==u&&!v.ex))L.push({k:'t6',u:i})});
 if(!g.taken)L.push({k:'init'});L.push({k:'pass'});return L}
function side(g,s){const p=g.P[s];let v=p.hp*W.base;if(p.hp<15)v-=(15-p.hp)*W.low;let atk=0;for(const u of p.us){v+=uval(g,s,u);atk+=u.lock||u.np?0:pw(g,s,u)}v+=p.hand.length*W.hand+p.res*W.res+p.rd*.08+p.cr*W.cr+p.fort*4+(p.F.HMW_070||0)*4+(p.F.HMW_112||0)*2.5+(p.F.HMW_271||0)*3+(p.F.HMW_206||0)*2.6+(p.F.HMW_172||0)*4+(p.F.HMW_081||0)*4.5;if(!p.dep)v+=p.lex?0:.35;return[v,atk]}
const BASEW={hand:3,low:.9,race:.9,one:1,pow:1.15,hp:.8,sent:.8,base:1.25,res:1.6,cr:1.3,init:.25,atk:.5,reply:0,wide:4,slope:1.1,floor:-9,plot:2,rdy:.4,rdw:.12,hx:1};
/* Worth of remaining HP, curved by hx: below 1, the first points matter most */
let HP=[0,1,2,3,4,5,6,7,8,9];const hpt={},hpOf=w=>hpt[w.hx]||=HP.map((_,h)=>h?9*(h/9)**w.hx:0);
/* Weights of whoever is deciding; a deck can carry its own in D.w */
let W=BASEW;
function score(g,s){if(g.win>=0)return g.win==s?1e4:-1e4;const[a,aa]=side(g,s),[b,ba]=side(g,E(s));let v=a-b;const oh=g.P[E(s)].hp,mh=g.P[s].hp;v+=W.race*5*Math.min(1.5,aa/Math.max(1,oh))-W.race*7*Math.min(1.5,ba/Math.max(1,mh));return v}
/* Looks one action ahead, then checks the best few against the opponent's strongest reply */
function choose(g){const s=g.cur;W=g.P[s].D.w||BASEW;HP=hpOf(W);const L=acts(g);if(L.length==1)return L[0];const b0=score(g,s),R=[];for(const a of L){if(a.k=='pass'){R.push([b0,a,null]);continue}if(a.k=='init'){R.push([b0+W.init,a,null]);continue}
  const c=clone(g);const sd=seed;apply(c,a);seed=sd;if(c.bad)continue;let v=score(c,s);if(a.k=='atk'||a.k=='lead')v+=W.atk;R.push([v,a,c])}
 R.sort((x,y)=>y[0]-x[0]);if(!W.reply||R.length<2)return R[0][1];let b=null,bv=-1e9;const e=E(s);for(const[v,a,c0]of R.slice(0,W.wide)){if(v>=9e3)return a;let u=v;if(!g.P[e].done){const c=c0||clone(g);if(!c0)apply(c,a);c.cur=e;c.bad=0;let rv=score(c,e);for(const x of acts(c)){if(x.k=='pass'||x.k=='init')continue;const d=clone(c);const sd=seed;apply(d,x);seed=sd;if(d.bad)continue;const w=score(d,e);if(w>rv)rv=w}u=v*(1-W.reply)-(rv)*W.reply}if(u>bv){bv=u;b=a}}return b}
function resource(g,s,n){const p=g.P[s],W=p.D.w||BASEW;while(n--&&p.hand.length){const cap=Math.max(7,p.D.mx);if(p.res>=cap||(p.res>=6&&p.hand.length<=1))return;const cnt={};p.hand.forEach(c=>cnt[c.id]=(cnt[c.id]||0)+1);let b=0,bv=1e9;p.hand.forEach((c,i)=>{const k=p.D.cost[c.id],r=p.res+1;let v=k<=r+1?5+k*.25:Math.max(W.floor,5-(k-r-1)*W.slope);if(c.plot)v-=W.plot;if(cnt[c.id]>1&&c.u)v-=2;if(c.t!='Unit'&&r<=2)v-=.8;if(k<=2&&r<=2)v+=2;if(k<=2&&r>=6)v-=1.5;if(v<bv){bv=v;b=i}});rput(p,p.hand.splice(b,1)[0])}}
function game(A,B,first,sd,log,think=choose){seed=sd;const P=[A,B].map(D=>{const dk=[...D.main];const sh=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}};sh(dk);const p={D,hp:D.B.h,hand:dk.splice(-6),deck:dk,disc:[],res:0,rd:0,cr:0,us:[],dep:0,ep:0,pl:NOU,lex:0,fort:0,F:{},gun:0,done:0,vindi:0};
  if(!p.hand.some(c=>c.t=='Unit'&&D.cost[c.id]<=3)||p.hand.filter(c=>D.cost[c.id]<=3).length<2){p.deck.push(...p.hand);sh(p.deck);p.hand=p.deck.splice(-6)}return p});
 const g={P,cur:first,init:first,taken:0,rn:1,win:-1,dep:0};resource(g,0,2);resource(g,1,2);begin(g);return play(g,think,log)}
function begin(g){for(const p of g.P){p.rd=p.res;p.done=0;p.vindi=0;p.gun=0;p.tg=0}g.taken=0;g.cur=g.init;g.ps=0;g.guard=0}
/* Plays on from any point in a game */
/* One action, then the turn passes. True when both players are finished for the round */
function step(g,a){const s=g.cur;if(a.k=='pass'){g.ps++;if(g.ps>=2||g.P[E(s)].done)return 1}else g.ps=0;apply(g,a);g.bad=0;g.cur=E(s);return 0}
function play(g,think,log){for(;g.rn<=25&&g.win<0;){
  while(g.win<0&&g.guard++<200){const s=g.cur;if(g.P[s].done){if(g.P[E(s)].done)break;g.cur=E(s);continue}const a=think(g);if(log)log(g,a);if(step(g,a))break}
  if(g.win>=0)break;
  for(const s of[0,1]){const p=g.P[s];if(p.us.some(u=>u.lead&&u.d.id=='HMW_004')){if(g.P[E(s)].hp<=10)g.win=s}for(let k=p.F.HMW_070||0;k--;){draw(g,s,1);base(g,s,2,-1)}for(const u of p.us){u.once=0;u.gv=0;if(u.lock==2)base(g,s,2,E(s),1);u.fresh=0;u.sent=0;u.amb=0;u.np=0;u.tw=0;u.th=0;u.atkB=0;if(u.debt)u.dmg=999}}settle(g);if(g.win>=0)break;
  for(const s of[g.init,E(g.init)]){draw(g,s,2);resource(g,s,1)}
  for(const p of g.P){for(const u of p.us)if(!u.lock)u.ex=0;p.lex=0}
  for(const s of[0,1])if(!g.P[E(s)].us.some(u=>u.d.id=='SEC_037'))for(const u of g.P[s].us)if(u.lock==1){u.lock=0;u.ex=0}
  g.rn++;begin(g)}
 return{win:g.win>=0?g.win:g.P[0].hp>=g.P[1].hp?0:1,rn:g.rn,timeout:g.win<0}}
/* Turns a share of single simulated games into an estimated share of real best-of-three matches.
   S is scale.json, fitted to real records by fit.js; opp and self are deck keys */
const est=(S,p,opp,self)=>{const c=Math.min(.98,Math.max(.02,p)),q=c*c*(3-2*c),z=S.slope*Math.log(q/(1-q))+(S.deck[self]||0)-(S.deck[opp]||0);return 1/(1+Math.exp(-z))};
const find=n=>PRE.find(d=>d.name==n);
const DECKS={SidNew:find('Sidious without Pyre or BT-1'),SidTour:find('Sidious, no mercy'),HemB:find('Hemlock red, B rotation'),HemRed:find('Hemlock red, Cookeville winner'),HemDV:find('Hemlock, Data Vault'),Boba:find('Boba’s bombers'),Bossk:find('Bossk’s hunt'),Wicket:{...HERO.wicket,name:'Wicket'},Mace:{...HERO.mace,name:'Mace'},Lando:{...HERO.lando,name:'Lando'}};
for(const k in DECKS)DECKS[k]=deck(DECKS[k]);
module.exports={ATT,FT,deck,find,DECKS,game,est,play,step,acts,apply,score,clone,choose,W:BASEW,DEF,EVT,UPG,PLAY,ATK,rem,pw};
if(require.main===module){// node sim/engine.js lists cards whose effects aren't modeled
 const miss=[];for(const k in DECKS)for(const d of new Set(DECKS[k].main)){if(d.t!='Unit'&&!EVT[d.id]&&!UPG[d.id])miss.push(d.id+d.n);if(d.t=='Unit'&&/When Played|On Attack|When Defeated/.test(d.x)&&!PLAY[d.id]&&!ATK[d.id]&&!DIE[d.id])miss.push('~'+d.id+' '+d.n)}console.log('no effect coded:',miss);
 }
