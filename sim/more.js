/* Cards the text reader in text.js can't handle alone. Each entry replaces or completes what was read:
   x      reworded card text, in words the reader knows
   ab     abilities by event ({play, atk, die, end, ...}): f(g,s,c) returns something truthy when it did anything
   act    action abilities {ex, c, run}; st always-on bonuses; cs cost changes for other cards
   front  the same, for a leader before deploying; pilot and plT for a unit or leader used as an upgrade
   ev     a whole event
   Other fields are the hooks engine.js looks for (cut, save, safe, rdy, both, firm, ...). See sim/README.md.
   g is the game, s the side, c the context: c.u this unit, c.t the unit last named, c.d or c.card a card. */
module.exports=H=>{const{K,E,rem,units,ok,np,cond,cardf,amt,eff,seq,go,on,gain,trial,removeU,toOwner,playCard,opPick,within,pushNx,lines,fresh,takeHand,pickOne}=H;
const bad=[];
/* Text run from code */
const T=x=>{let R;return(g,s,c)=>{if(!R){const m=[];R=seq(x,m).R;if(m.length)bad.push(x+' :: '+m)}return go(R,g,s,{...c})}};
const uv=(g,z,u)=>K.uval(g,z,u),pw=(g,z,u)=>K.pw(g,z,u),P=(g,s)=>g.P[s],live=(g,z,f)=>g.P[z].us.filter(u=>rem(u)>0&&(!f||f(u)));
const top=(L,v)=>L.length?L.reduce((a,b)=>v(b)>v(a)?b:a):null;
const en=(g,s,f,v)=>top(live(g,E(s),f),v||(u=>uv(g,E(s),u))),my=(g,s,f,v)=>top(live(g,s,f),v||(u=>uv(g,s,u))),low=(g,s,f)=>top(live(g,s,f),u=>-uv(g,s,u));
const sideOf=(g,u)=>g.P[0].us.includes(u)?0:g.P[1].us.includes(u)?1:-1,nl=u=>K.nl(u),is=(u,t)=>u.d.tr.includes(t);
/* n damage from one of s's cards, to the enemy unit where it does the most */
const hit=(g,s,n,f)=>{const t=en(g,s,f,u=>u.sh?1.5:n>=rem(u)?uv(g,E(s),u)+1:n*.9+uv(g,E(s),u)*.02);if(!t||n<=0)return 0;K.dmg(g,E(s),t,n,s,1);return t};
const hitOrBase=(g,s,n,f)=>{if(n<=0)return 0;const t=en(g,s,x=>(!f||f(x))&&!x.sh&&rem(x)<=n);if(t&&n<g.P[E(s)].hp)K.dmg(g,E(s),t,n,s,1);else K.base(g,E(s),n,s,1);return 1};
const kill=u=>{u.dmg=999;return 1},give=(g,s,k,n,f)=>{const u=my(g,s,f,v=>uv(g,s,v)*.1+(v.ex?0:1)+(k=='xp'?1:0));if(!u)return 0;u[k]+=n;g.P[s].tg=1;return u};
const steal=(g,s,u,back)=>{const z=sideOf(g,u);if(z==s||z<0)return 0;const p=g.P[z];p.us.splice(p.us.indexOf(u),1);if(u.own<0)u.own=z;K.flip(u);g.P[s].us.push(u);if(back)u.ret=u.own;return u};
const cap=(g,c,z,u)=>{removeU(g,z,u);if(!u.d.tok)c.caps=[...c.caps,[u.own>=0?u.own:z,u.d]];return 1};
const attack=(g,s,u,o={})=>{let b,bv=o.must?-1e9:.1;for(const t of K.targets(g,s,u,o.noBase)){const v=K.avalue(g,s,u,t);if(v>bv){bv=v;b=t}}if(b===undefined)return 0;const a=g.att,d=g.dfn;K.attack(g,s,u,b);g.att=a;g.dfn=d;return 1};
const topc=p=>p.deck[p.deck.length-1],hv=(p,d)=>K.hv(p,d),odd=d=>d&&d.c%2==1,keep=(p,d)=>hv(p,d);
const bestHand=(g,s,f,o={})=>{const p=g.P[s];let b=null;for(const d of p.hand)if(f(d)&&K.canPlay(g,s,d)&&(o.free||Math.max(0,p.D.costOf(d)-(o.less||0))<=p.rd+p.cr)&&(!b||d.c>b.c))b=d;return b};
const fromHand=(g,s,f,o={})=>{const d=bestHand(g,s,f,o);if(!d)return 0;const c={card:d};return playCard(g,s,c,o)&&(c.t||1)};
const discF=(g,s,f)=>top(g.P[s].disc.filter(f),d=>d.c);
const search=(g,s,n,f,v,max=1)=>{const p=g.P[s],k=n*(p.us.some(u=>u.upg.some(x=>x.T?.s2))?2:1),t=p.deck.splice(-k),L=t.filter(f).sort((a,b)=>v(b)-v(a)).slice(0,max);for(const d of L)t.splice(t.indexOf(d),1);p.deck.unshift(...t);return L};
/* Searches for units with a shared cost limit and plays them for free */
const pull=(g,s,n,f,lim)=>{const L=search(g,s,n,f,d=>d.c,9),p=g.P[s];let left=lim,k=0;for(const d of L)if(d.c<=left){left-=d.c;K.playCard(g,s,d,{});k++}else p.deck.unshift(d);return k};
/* The opponent takes the better of two outcomes for them */
const oppChooses=(...f)=>(g,s,c)=>{let b=0,bv=1e9;if(!g.sim)f.forEach((h,i)=>{const v=trial(g,s,c,(q,k)=>h(q,s,k));if(v<bv){bv=v;b=i}});return f[b](g,s,c)||1};
/* Tries each option on a copy and takes the best; null does nothing */
const pickBest=(g,s,c,O,key)=>{if(!O.length)return null;if(g.sim||O.length==1)return O[0];let b=O[0],bv=-1e9;for(const o of O.slice(0,8)){const v=trial(g,s,c,(h,k)=>key(h,s,k,o));if(v>bv){bv=v;b=o}}return b};
const mostHeld=(g,s)=>{const n={};let b=null,v=0;for(const d of g.P[E(s)].D.main){n[d.n]=(n[d.n]||0)+1;if(n[d.n]>v){v=n[d.n];b=d.n}}return b};
const asUp=(d,w,h)=>({...d,t:'Upgrade',w:w??d.up?.[0]??1,h:h??d.up?.[1]??1,T:d.T?.pilot||null,pil:1,k:{},unit:d});
const ride=(g,s,u,v,w,h)=>{const z=sideOf(g,u);if(z<0||!v)return 0;const p=g.P[z];p.us.splice(p.us.indexOf(u),1);const x=asUp(u.d,w,h);v.upg=[...v.upg,x];v.bw+=x.w;v.bh+=x.h;v.ups++;return v};
const free=(g,s)=>live(g,s,v=>is(v,'VEHICLE')&&!v.pilot&&!v.upg.some(x=>x.pil));
const moveUp=(g,z,u,o,y,v)=>{K.stripUp(null,z,u,o);if(o.tk)v[o.tk]++;else{v.upg=[...v.upg,o.d];v.bw+=o.d.w;v.bh+=o.d.h;v.ups++}return 1};
/* Moves one upgrade to where it helps most. from and ok limit the choice */
const shift=(g,s,from,okU,to)=>{let b=null,bv=.3;for(const z of[0,1])for(const u of live(g,z,from))for(const o of K.upsOf(u)){if(okU&&!okU(o,u))continue;for(const y of[0,1])for(const v of live(g,y,to)){if(v===u||o.d&&!o.d.pil&&!K.okAt(o.d,v,g,y))continue;const a={...u},e={...v};moveUp(g,z,a,o,y,e);const d=(z==s?1:-1)*(uv(g,z,a)-uv(g,z,u))+(y==s?1:-1)*(uv(g,y,e)-uv(g,y,v));if(d>bv){bv=d;b=[z,u,o,y,v]}}}if(!b)return 0;return moveUp(g,...b)};
const kwAll=['ambush','grit','hidden','overwhelm','saboteur','sentinel','shielded'];
const ph=(u,b)=>{u.tw+=b.w||0;u.th+=b.h||0;if(b.k){u.tk={...u.tk};for(const k in b.k)u.tk[k]=(u.tk[k]||0)+b.k[k]}};
const reDie=(g,s,u)=>{const d=u.d;K.DIE?.[d.id]?.(g,s,u);let r=!!K.DIE?.[d.id];for(const a of d.T?.ab?.die||[]){a.run(g,s,{u,again:1});r=1}return r};
const hasDie=u=>!!(K.DIE?.[u.d.id]||u.d.T?.ab?.die),hasPlay=u=>!!(K.PLAY?.[u.d.id]||u.d.T?.ab?.play);
const rePlay=(g,s,u)=>{K.PLAY?.[u.d.id]?.(g,s,u);for(const a of u.d.T?.ab?.play||[])a.run(g,s,{u});return 1};
const reAtk=(g,s,u)=>{K.ATK?.[u.d.id]?.(g,s,u);for(const a of u.d.T?.ab?.atk||[])a.run(g,s,{u,d:g.dfn,again:1});return 1};
const hasAtk=u=>!!(K.ATK?.[u.d.id]||u.d.T?.ab?.atk);
const lexOnce=(g,s,c)=>{if(c.u)return 1;const p=g.P[s];if(p.dep||p.lex)return 0;p.lex=1;return 1};
const ground=(g,s,u)=>{u.gnd=1};
const fdrop=(g,z,id)=>{const F=g.P[z].F;if(id){if(!(F[id]>0))return 0;if(!--F[id])delete F[id];return 1}const k=Object.keys(F).sort((a,b)=>K.DEF[b].c-K.DEF[a].c)[0];if(k){if(!--F[k])delete F[k];return 1}if(g.P[z].fort>0){g.P[z].fort--;return 1}return 0};
const self=(g,s,c)=>fdrop(g,s,c.fid);
/* Draw a card, then put the worst card in hand on the bottom of the deck */
const leia8=(g,s)=>{const p=g.P[s];K.draw(g,s,1);const d=top(p.hand,d=>-hv(p,d));if(!d)return 0;p.hand.splice(p.hand.indexOf(d),1);p.deck.unshift(d);return 1};
/* The best card to play out of the resources */
const resPlay=(g,s,f)=>top((g.P[s].rs||[]).filter(d=>f(d)&&g.P[s].D.costOf(d)<=g.P[s].rd+g.P[s].cr&&K.canPlay(g,s,d)),d=>d.c);
const M={
/* ---- Jump to Lightspeed ---- */
JTL_001:{plT:{st:[{c:null,q:np('this unit'),b:{w:0,h:0,k:{grit:1}}}],ab:{atk:(g,s)=>{const m=my(g,s,u=>rem(u)>1,u=>-uv(g,s,u)+rem(u));if(!m||!en(g,s))return 0;K.dmg(g,s,m,1,-1);return hit(g,s,1,u=>K.ar(u)==K.ar(m))}}}},
JTL_015:{plT:{aura:(g,s,u)=>{if(is(u,'TRANSPORT'))u.sw++}}},
JTL_002:{x:'',front:{ab:{xdie:{q:np('a friendly unit'),run:(g,s,c)=>c.t&&hasDie(c.t)&&!c.again&&lexOnce(g,s,c)&&reDie(g,s,c.t)}}},ab:{xdie:{q:np('a friendly unit'),once:1,run:(g,s,c)=>c.t&&hasDie(c.t)&&reDie(g,s,c.t)}}},
JTL_003:{front:{act:[{ex:1,c:1,run:(g,s,c)=>{if(!fromHand(g,s,()=>1))return 0;if(live(g,s,K.ar).length&&live(g,s,u=>!K.ar(u)).length)give(g,s,'sh',1);return 1}}]},pl:(g,s)=>give(g,s,'sh',1,u=>!K.ar(u))},
JTL_007:{front:{act:[{ex:1,c:1,run:(g,s)=>{const u=my(g,s,v=>is(v,'RESISTANCE')||v.upg.some(x=>x.tr.includes('RESISTANCE')),v=>v.ex?0:1+pw(g,s,v));if(!u)return 0;ph(u,{w:2,h:2});return 1}}]},ab:{atk:(g,s,c)=>{const u=my(g,s,v=>v!==c.u&&is(v,'RESISTANCE'),v=>v.ex?0:1+pw(g,s,v));if(u)ph(u,{w:2,h:2});return!!u}}},
JTL_008:{front:{act:[{ex:1,c:0,run:(g,s)=>{const p=g.P[s],F=free(g,s);if(!F.length)return 0;const d=top(p.hand.filter(d=>d.P&&d.T.pilot.c-1<=p.rd+p.cr),d=>d.c);if(!d)return 0;p.hand.splice(p.hand.indexOf(d),1);K.pay(p,Math.max(0,d.T.pilot.c-1));K.attach(g,s,d.P,top(F,u=>uv(g,s,u)));return 1}}]},plT:{ab:{atk:(g,s)=>pushNx(g,s,{f:d=>d.tr.includes('PILOT'),less:1})}}},
JTL_013:{front:{act:[{ex:1,c:1,run:(g,s)=>{const u=top(free(g,s),u=>uv(g,s,u));if(!u)return 0;const b=g.P[s].D.L.up||[2,1];u.tw+=b[0];u.th+=b[1];return 1}}]}},
JTL_014:{front:{act:[{ex:1,c:0,run:(g,s,c)=>{const p=g.P[s],d=top(p.hand.filter(d=>d.c>=3),d=>-hv(p,d));if(!d)return 0;p.hand.splice(p.hand.indexOf(d),1);p.disc.push(d);K.draw(g,s,1);return 1}}]},ab:{play:(g,s)=>{const p=g.P[s],t=p.deck.splice(-4).sort((a,b)=>hv(p,b)-hv(p,a));p.disc.push(...t.splice(0,2));if(t.length)p.hand.push(t.shift());p.disc.push(...t);return 1}}},
JTL_017:{front:{x:0,act:[{ex:1,c:0,run:(g,s)=>{const o=odd(topc(g.P[s])),u=my(g,s,v=>!v.ex,v=>pw(g,s,v)+(o&&odd(v.d)?1:0));if(!u)return 0;if(o&&odd(u.d))u.aw++;return attack(g,s,u)}}]},pl:(g,s)=>{const p=g.P[s];let n=0;for(const u of p.us)n+=(odd(u.d)?1:0)+u.upg.filter(odd).length;p.rd=Math.min(p.res,p.rd+n);return n}},
JTL_018:{x:'',front:{act:[]}},
JTL_032:{cs:[(g,s,d)=>d.t=='Unit'&&/When Defeated/.test(d.x)&&!(g.P[s].pc||[]).some(x=>x.t=='Unit'&&/When Defeated/.test(x.x))?-1:0]},
JTL_038:{ab:{play:(g,s,c)=>shift(g,s,u=>sideOf(g,u)==s&&u!==c.u,o=>o.d?.pil,v=>v===c.u)}},
JTL_039:{x:'Shielded\nWhen Defeated: Create 2 TIE Fighter tokens.',ab:{play:(g,s,c)=>{const u=my(g,s,v=>v!==c.u&&hasDie(v));return u&&reDie(g,s,u)}}},
JTL_047:{x:'Each friendly Vehicle unit gains Restore 1.'},
JTL_049:{save:(g,s,u)=>{const v=top(free(g,s).filter(v=>v!==u),v=>uv(g,s,v));return v?(ride(g,s,u,v),1):0}},
JTL_050:{act:[{ex:0,c:1,run:(g,s,c)=>{const v=my(g,s,v=>v.d.n=='The Ghost'&&v!==c.u);if(!v||!c.u)return 0;ride(g,s,c.u,v,3,3);v.gr=1;return 1}}]},
JTL_053:{aura:(g,s,u)=>{const k={};for(const x of kwAll)if(u.d.k[x])k[x]=1;if(K.up(u))k.sentinel=1;for(const v of live(g,s,v=>v!==u&&is(v,'SPECTRE')))v.sk={...v.sk,...k}}},
JTL_055:{ev:(g,s)=>{const t=en(g,s,u=>K.ar(u)&&rem(u)<=3);if(!t)return 0;kill(t);if(!live(g,E(s),u=>K.ar(u)).length)give(g,s,'xp',1);return 1}},
JTL_056:{ab:{atk:(g,s)=>shift(g,s,null,o=>o.d&&!o.d.pil)}},
JTL_070:{ab:{end:(g,s,c)=>c.u&&shift(g,s,u=>u===c.u,null,v=>is(v,'VEHICLE')&&sideOf(g,v)==s)}},
JTL_074:{ev:(g,s)=>{g.P[s].pb=1;return 1}},
JTL_077:{ev:(g,s)=>{for(const z of[0,1])for(const u of g.P[z].us)ph(u,{k:{sentinel:1}});return 1}},
JTL_083:{ab:{play:(g,s,c)=>{const p=g.P[s];if(p.rd+p.cr<3)return 0;const t=en(g,s,u=>nl(u)&&(is(u,'FIGHTER')||is(u,'TRANSPORT'))&&!u.upg.some(x=>x.pil));if(!t||!c.u)return 0;K.pay(p,3);ride(g,s,c.u,t);return steal(g,s,t)}}},
JTL_092:{ev:(g,s)=>{for(let i=0;i<8;i++){const u=K.tok(g,s,'tie');u.ex=0;u.nb=1}return 1}},
JTL_094:{pilot:{savesUnit:1}},
JTL_097:{x:'Restore 1',ab:{play:(g,s)=>{const u=my(g,s,v=>!v.ex&&(is(v,'PILOT')||v.pilot||v.upg.some(x=>x.pil)),v=>pw(g,s,v));if(!u)return 0;u.aw++;u.ak={...u.ak,rest:1};return attack(g,s,u)}}},
JTL_100:{ab:{play:(g,s,c)=>{const v=top(free(g,s).filter(v=>v!==c.u&&!v.ex),v=>uv(g,s,v));return v&&c.u&&!g.sim?0:0}}},
JTL_105:{cs:[(g,s,d,c)=>-Math.floor(c/2)]},
JTL_106:{ev:(g,s)=>{const n=new Set(g.P[s].us.map(u=>u.d.n)).size;for(const u of g.P[s].us)ph(u,{w:n,h:n});return n>0}},
JTL_116:{x:'',ab:{play:(g,s)=>{K.indirect(g,s,live(g,s,u=>is(u,'VEHICLE')).length);return 1}}},
JTL_120:{ab:{kill:0,end:(g,s,c)=>{if(c.t&&rem(c.t)>0&&c.t.dmg>0)kill(c.t);return 1}}},
JTL_122:{ev:(g,s)=>{const L=live(g,s,u=>K.ar(u)&&!u.ex).sort((a,b)=>pw(g,s,a)-pw(g,s,b)).slice(0,2);for(const u of L){u.ex=1;K.tok(g,s,'xwing')}return L.length}},
JTL_126:{ev:(g,s)=>{for(const z of[E(s),s])for(const u of live(g,z)){const o=K.upsOf(u).find(o=>o.d?.pil);if(o){K.stripUp(null,z,u,o);const n=K.enter(g,z,o.d.unit||o.d);n.ex=1;K.draw(g,s,1);return 1}}K.draw(g,s,1);return 1}},
JTL_127:{ev:(g,s)=>{const m=top(live(g,s,K.ar),u=>pw(g,s,u)*2-uv(g,s,u)*.6);if(!m)return 0;const n=pw(g,s,m),t=hit(g,s,n,u=>K.ar(u));if(!t)return 0;kill(m);K.indirect(g,s,pw(g,E(s),t));return 1}},
JTL_130:{ev:(g,s)=>{for(let k=g.P[E(s)].res>>1;k-->0;)K.tok(g,s,'xwing').sent=1;return 1}},
JTL_133:{x:'On Attack: If you have the initiative, deal 2 indirect damage to a player.'},
JTL_139:{pilot:{x:0,ab:{atk:(g,s,c)=>{K.indirect(g,s,c.u&&is(c.u,'UNDERWORLD')?1:0);return 1}}}},
JTL_146:{x:'Action [Exhaust]: Attack with a Fighter unit. It gets +2/+0 for this attack.'},
JTL_152:{ab:{atk:(g,s,c)=>{const h=g.P[E(s)].hp;K.indirect(g,s,c.u?pw(g,s,c.u):0);if(g.P[E(s)].hp<h)K.draw(g,s,1);return 1}}},
JTL_154:{x:'Overwhelm',ab:{play:(g,s)=>{const q=g.P[E(s)];K.discard(g,E(s));if(q.hand.length>g.P[s].hand.length)K.discard(g,E(s));return 1},die:(g,s)=>{const q=g.P[E(s)];K.discard(g,E(s));if(q.hand.length>g.P[s].hand.length)K.discard(g,E(s));return 1}}},
JTL_155:{ev:(g,s)=>{if(!bestHand(g,s,d=>d.t=='Unit'&&d.tr.includes('VEHICLE'),{less:3}))return 0;for(let i=0;i<2;i++)K.tok(g,E(s),'tie').ex=0;return fromHand(g,s,d=>d.t=='Unit'&&d.tr.includes('VEHICLE'),{less:3})}},
JTL_156:{ev:(g,s)=>{const u=my(g,s,v=>!v.ex&&is(v,'FIGHTER'),v=>pw(g,s,v));if(!u)return 0;u.aw+=4;const a=K.mill(g,E(s)),b=K.mill(g,E(s));if(a&&b)u.dmg+=Math.abs(a.c-b.c);if(rem(u)<=0)return 1;return attack(g,s,u,{must:1})}},
JTL_165:{ind:1},
JTL_169:{x:'',ab:{xdie:{q:np('a friendly unit'),run:(g,s,c)=>c.t&&c.t!==c.u&&hasDie(c.t)&&reDie(g,s,c.t)}}},
JTL_171:{},
JTL_173:{ev:(g,s)=>{let b=null,bv=0;for(const u of live(g,s))for(const t of live(g,E(s),t=>K.ar(t)==K.ar(u))){const v=(3>=rem(t)?uv(g,E(s),t):2)-(3>=rem(u)?uv(g,s,u):2)-(t.sh?3:0)+(u.sh?1:0);if(v>bv){bv=v;b=[u,t]}}if(!b)return 0;K.dmg(g,s,b[0],3,-1);K.dmg(g,E(s),b[1],3,s,1);return 1}},
JTL_174:{ev:(g,s)=>{const u=my(g,s,v=>!v.ex,v=>pw(g,s,v)+(hasAtk(v)?3:0));if(!u)return 0;const n=(u.d.x.match(/On Attack/g)||[]).length+u.upg.filter(x=>/On Attack/.test(x.x)).length;for(let i=0;i<n;i++)hit(g,s,2);K.settle(g);return attack(g,s,u)||n}},
JTL_177:{ev:(g,s)=>{const u=my(g,s,v=>!v.ex&&is(v,'VEHICLE'),v=>pw(g,s,v));if(!u)return 0;u.aw+=2;const h=g.P[E(s)].hp;if(!attack(g,s,u))return 0;if(g.P[E(s)].hp<h)K.draw(g,s,1);return 1}},
JTL_178:{ev:(g,s)=>{if(g.taken)return 0;let b=null,bv=0;for(const t of live(g,E(s),t=>t.ex))for(const u of live(g,s,u=>u.ex&&!u.lock&&K.ar(u)==K.ar(t))){const v=pw(g,s,u)*1.4-pw(g,E(s),t);if(v>bv){bv=v;b=[t,u]}}if(!b)return 0;b[0].ex=b[1].ex=0;return 1}},
JTL_180:{ev:(g,s)=>{const t=en(g,s,null,u=>3>=rem(u)?uv(g,E(s),u)+1:2.7+u.sh);if(!t)return 0;t.sh=0;K.dmg(g,E(s),t,3,s,1);return 1}},
JTL_181:{ev:(g,s)=>{K.indirect(g,s,live(g,s,u=>is(u,'CAPITAL SHIP')).length?12:8);return 1}},
JTL_182:{stay:(g,z,u)=>pw(g,z,u)<4},
JTL_185:{aura:(g,s,u)=>{if(g.att===u&&g.dfn?.ex&&!g.dfn.fresh)u.sk={...u.sk,first:1}}},
JTL_188:{ab:{basehit:(g,s)=>pushNx(g,E(s),{f:d=>d.t=='Unit',less:-1,keep:1})}},
JTL_189:{pilot:{x:0,ab:{upplay:(g,s,c)=>c.u&&is(c.u,'TRANSPORT')?hit(g,s,1):0}}},
JTL_192:{x:'',en:1,at:np('an enemy unit'),ab:{ready:(g,s,c)=>{const p=g.P[s];if(p.rd>=4){p.rd-=2;return 1}if(c.u)c.u.ex=1;return 1}}},
JTL_193:{ev:(g,s)=>{const u=my(g,s,v=>!v.ex&&is(v,'VEHICLE'),v=>pw(g,s,v));if(!u)return 0;u.ak={...u.ak,wall:1};return attack(g,s,u)}},
JTL_194:{ev:(g,s)=>{const t=en(g,s,null,u=>(u.ex?0:pw(g,E(s),u))+(pw(g,E(s),u)<=2&&!u.lead?uv(g,E(s),u):0));if(!t)return 0;t.ex=1;t.tw-=2;if(!t.lead&&pw(g,E(s),t)<=0)toOwner(g,E(s),t,'hand');return 1}},
JTL_195:{ev:(g,s)=>{let b=null,bv=0;for(const t of live(g,E(s),t=>!t.ex)){const u=my(g,s,u=>u.ex&&!u.lock&&K.ar(u)==K.ar(t)&&pw(g,s,u)<=pw(g,E(s),t),u=>pw(g,s,u));const v=pw(g,E(s),t)+(u?pw(g,s,u):0);if(v>bv){bv=v;b=[t,u]}}if(!b)return 0;b[0].ex=1;if(b[1])b[1].ex=0;return 1}},
JTL_203:{x:'Ambush\nPiloting [C=2 Cunning Heroism]\nWhen played as an upgrade: You may attack with attached unit.'},
JTL_205:{ev:(g,s)=>{for(const z of[E(s),s]){const p=g.P[z];if(p.disc.length>(z==s?1:0)){p.deck.unshift(p.disc.splice(0,1)[0]);K.tok(g,s,'xwing');return 1}}return 0}},
JTL_208:{ev:(g,s)=>{let n=0;for(let i=0;i<3;i++){if(odd(K.mill(g,E(s))))n++;if(odd(K.mill(g,s)))n++}hit(g,s,n);return 1}},
JTL_211:{pilot:{st:[{c:null,q:np('this unit'),b:{w:0,h:0,k:{raid:1}}}]}},
JTL_213:{x:'',ab:{play:(g,s,c)=>{const t=en(g,s,u=>is(u,'VEHICLE')&&!u.upg.some(x=>x.pil),u=>pw(g,E(s),u));if(!t||!c.u||pw(g,E(s),t)<3)return 0;ride(g,s,c.u,t);return 1}}},
JTL_215:{pilot:{x:0,ab:{upplay:(g,s,c)=>{const p=g.P[s];for(const d of p.disc.splice(-2))(odd(d)?p.hand:p.disc).push(d);return 1}}}},
JTL_218:{x:'',ab:{play:(g,s,c)=>{const h=g.P[E(s)].hp;K.indirect(g,s,3);if(g.P[E(s)].hp<h&&c.u)c.u.ex=0;return 1}}},
JTL_222:{x:'',ab:{play:(g,s)=>{const L=g.P[E(s)].us.map(u=>[u,u.dmg]);K.indirect(g,s,3);for(const[u,d]of L)if(u.dmg>d)u.ex=1;return 1}}},
JTL_223:{ab:{xup:{q:np('this unit'),run:(g,s)=>{const t=en(g,s,u=>nl(u)&&(u.d.c<=2||u.ex&&u.d.c<=4));if(!t)return 0;toOwner(g,E(s),t,'hand');return 1}}}},
JTL_227:{ab:{atk:(g,s)=>{const t=en(g,s,u=>nl(u)&&!u.ex,u=>pw(g,E(s),u));if(!t)return 0;t.ex=1;K.indirect(g,s,pw(g,E(s),t));return 1}}},
JTL_232:{ev:(g,s)=>{const u=top(live(g,s,u=>nl(u)&&K.ar(u)&&!u.d.tok),u=>(hasPlay(u)?3:0)+(u.ex&&u.d.k.ambush?4:0)+u.dmg);if(!u||!hasPlay(u)&&!u.d.k.ambush)return 0;const d=u.d;removeU(g,s,u);K.playCard(g,s,d,{});return 1}},
JTL_242:{ab:{play:(g,s)=>shift(g,s,null,o=>o.tk),die:(g,s)=>shift(g,s,null,o=>o.tk)}},
JTL_244:{ev:(g,s)=>{const L=live(g,E(s)).filter(u=>Object.keys(u.d.k).length||/When|On Attack|gets|Action/.test(u.d.x)).sort((a,b)=>uv(g,E(s),b)-uv(g,E(s),a)).slice(0,3);for(const u of L){u.mute=1;u.sent=0}return L.length}},
JTL_245:{},JTL_249:{},JTL_256:{},
JTL_259:{both:1,x:'Ambush',aura:(g,s,u)=>{if(g.att===u&&g.dfn&&K.ar(g.dfn))u.sw--}},
JTL_260:{cs:[(g,s,d)=>d.t=='Unit'&&!(g.P[s].pc||[]).some(x=>x.t=='Unit')?-2:0],ab:{def:(g,s,c)=>{const u=c.u,a=g.att,o=u&&K.upsOf(u).find(o=>o.d?.id=='JTL_260');if(!o||!a)return 0;return moveUp(g,s,u,o,E(s),a)}}},
/* ---- Legends of the Force ---- */
LOF_005:{front:{act:[{ex:1,c:0,run:(g,s)=>{const L=live(g,s,u=>u.atk1);if(!L.length)return 0;const k=new Set(L.flatMap(u=>Object.keys(u.d.k)));return fromHand(g,s,d=>d.t=='Unit'&&Object.keys(d.k).some(x=>k.has(x)),{less:1})}}]},ab:{atk:(g,s)=>pushNx(g,s,{f:d=>d.t=='Unit'&&Object.keys(d.k).length>0,less:1})}},
LOF_016:{front:{act:[{ex:1,c:0,run:(g,s)=>g.P[s].force&&swap16(g,s)&&(g.P[s].force=0,1)}]},ab:{end:(g,s)=>swap16(g,s)}},
LOF_017:{x:'Restore 1',front:{ab:{xkill:{q:np('a friendly unit'),run:(g,s,c)=>lexOnce(g,s,c)&&c.t&&(c.t.xp++,1)}}},ab:{xkill:{q:np('a friendly unit'),run:(g,s,c)=>c.t&&(c.t.xp++,1)}}},
LOF_042:{ev:(g,s)=>{const L=live(g,s,u=>u.d.u&&is(u,'SITH')).sort((a,b)=>uv(g,s,b)-uv(g,s,a)).slice(0,2);if(L.length<2)return 0;for(const u of L){u.sh+=2;u.xp+=2}for(const u of live(g,s))if(!L.includes(u))kill(u);return 1}},
LOF_043:{ev:(g,s)=>{const t=opPick(g,s);if(!t)return 0;kill(t);return 1}},
LOF_052:{},
LOF_056:{x:'If you control a Force unit, this upgrade costs 1 less to play.',ab:{upplay:(g,s,c)=>{const u=c.u;if(!u)return 0;u.bw+=5-u.d.w;u.bh+=5-u.d.h;return 1}}},
LOF_060:{x:'While you control a Force unit, this unit gets +1/+1.'},
LOF_065:{x:'',ab:{atk:oppChooses((g,s)=>give(g,s,'xp',1),(g,s)=>K.draw(g,s,1))}},
LOF_073:{},
LOF_078:{x:0,ev:(g,s)=>{const n=live(g,s,u=>is(u,'FORCE')).length?3:2,t=en(g,s,null,u=>rem(u)<=n?uv(g,E(s),u)+1:n);if(!t)return 0;ph(t,{w:-n,h:-n});return 1}},
LOF_082:{x:'',ab:{play:(g,s)=>shift(g,s,u=>sideOf(g,u)==s,o=>o.tk=='xp',v=>sideOf(g,v)==s),atk:(g,s)=>shift(g,s,u=>sideOf(g,u)==s,o=>o.tk=='xp',v=>sideOf(g,v)==s)}},
LOF_086:{x:'Overwhelm',ab:{kill:(g,s,c)=>{if(c.u&&c.t)c.u.xp+=c.t.d.c;return 1}}},
LOF_090:{x:'Attach to a non-Vehicle unit.',plusVs:'FORCE',ab:{atk:(g,s,c)=>{if(c.d&&is(c.d,'FORCE')&&c.u)c.u.aw+=2;return 1}}},
LOF_097:{x:'When Defeated: You may use the Force. If you do, resource this card.'},
LOF_098:{x:'',stay:(g,z,u)=>K.ar(u)==1,act:[{ex:0,c:0,run:(g,s,c)=>{const p=g.P[s];if(!c.u||!K.ar(c.u)||!p.force)return 0;p.force=0;K.pev(g,'pforce',s,{});c.u.gnd=1;for(const u of live(g,s,u=>u.d.a.includes('Heroism')))ph(u,{w:2,h:2});return 1}}]},
LOF_103:{ev:(g,s)=>{const p=g.P[s],L=search(g,s,8,d=>d.t=='Unit'&&d.tr.includes('FORCE'),d=>hv(p,d),2);p.deck.push(...L.reverse());return L.length}},
LOF_104:{ev:(g,s)=>{const p=g.P[s];let n=0;for(let i=0;i<3;i++){const k=p.disc.findIndex(d=>d.t=='Unit'&&d.tr.includes('FORCE'));if(k<0)break;p.deck.unshift(p.disc.splice(k,1)[0]);n++}const L=live(g,s).sort((a,b)=>(a.ex-b.ex)||uv(g,s,b)-uv(g,s,a)).slice(0,n);for(const u of L)ph(u,{w:4,h:4});return L.length}},
LOF_105:{x:'',aura:(g,s,u)=>{const k={...u.sk};for(const v of live(g,s,v=>v!==u)){for(const x of kwAll)if(v.d.k[x])k[x]=1;if(v.d.raid)k.raid=2;if(v.d.rest)k.rest=2}u.sk=k}},
LOF_108:{},
LOF_117:{x:'',ab:{die:(g,s)=>{const L=search(g,s,8,d=>d.t=='Unit'&&d.tr.includes('CLONE'),d=>d.c,9),p=g.P[s];let left=4;for(const d of L)if(d.c<=left){left-=d.c;p.disc.push(d);p.xd=[...p.xd,{d,free:1}]}else p.deck.unshift(d);return 1}}},
LOF_121:{x:'Restore 4',ab:{play:(g,s)=>{K.draw(g,s,live(g,s,u=>rem(u)>=7).length);return 1}}},
LOF_124:{ev:(g,s)=>{const u=my(g,s,u=>is(u,'FORCE'),u=>pw(g,s,u)+(u.ex?1:0));if(!u)return 0;u.aw++;const e=u.ex;u.ex=0;if(attack(g,s,u,{noBase:1}))return 1;u.ex=e;u.aw--;return 0}},
LOF_147:{x:'Saboteur',ab:{play:(g,s)=>{const t=en(g,s,u=>K.nup(u)-u.wk>0,u=>{const v={...u};for(const o of K.upsOf(u))if(o.tk!='wk')K.stripUp(null,E(s),v,o);return uv(g,E(s),u)-(rem(v)>0?uv(g,E(s),v):0)});if(!t)return 0;for(const o of K.upsOf(t))if(o.tk!='wk'){if(o.tk)t[o.tk]=0;else K.stripUp(g,E(s),t,o)}return 1}}},
LOF_148:{x:'',drawn:(g,s)=>{const D=g.P[s].D;if(!D.L.a.includes('Aggression')&&!D.B.a.includes('Aggression'))return 0;hit(g,s,2);K.base(g,E(s),2,s,1);return 1}},
LOF_150:{ab:{play:(g,s,c)=>{const p=g.P[s],d=top(p.hand.filter(d=>d.t=='Upgrade'&&d.tr.includes('LIGHTSABER')),d=>d.w+d.h);if(!d||!c.u)return 0;p.hand.splice(p.hand.indexOf(d),1);K.attach(g,s,d,c.u);c.u.ex=0;return 1}}},
LOF_156:{x:'When Played: You may use the Force. If you do, give 2 Experience tokens to this unit.',ab:{end:(g,s,c)=>{if(c.u?.xp)c.u.xp--;return 1}}},
LOF_171:{x:'Attach to a non-Vehicle unit.',ab:{play:(g,s)=>{const t=en(g,s,u=>!K.ar(u),u=>3-u.sh>=rem(u)?uv(g,E(s),u)+1:3);if(!t)return 0;for(let i=0;i<3;i++)K.dmg(g,E(s),t,1,s,1);return 1}}},
LOF_177:{ev:(g,s)=>{for(const z of[s,E(s)]){const k=my(g,z,null,u=>3>=rem(u)?uv(g,z,u)+3:1);for(const u of live(g,z))if(u!==k)K.dmg(g,z,u,3,z==s?-1:s,z!=s)}return 1}},
LOF_184:{x:'',ab:{atk:(g,s)=>{const p=g.P[s];let n=0;for(let i=0;i<2;i++)if(K.mill(g,s)?.tr.includes('FORCE'))n++;p.rd=Math.min(p.res,p.rd+n);return 1}}},
LOF_186:{x:'',aura:(g,s)=>{for(const u of live(g,s))u.sk={...u.sk,rdx:1}}},
LOF_191:{x:'Hidden',aura:(g,s,u)=>{const v=my(g,s,v=>v!==u,v=>pw(g,s,v));if(v){v.sw++;v.sk={...v.sk,saboteur:1}}}},
LOF_197:{x:'',ab:{atk:(g,s)=>pushNx(g,s,{f:d=>d.t=='Unit'&&/When Played/.test(d.x),do:(g,s,u)=>rePlay(g,s,u)})}},
LOF_202:{ev:(g,s)=>{const z=E(s),R=within(g,s,live(g,z,u=>!u.ex),4,u=>1+pw(g,z,u),u=>pw(g,z,u)),f=live(g,s,u=>is(u,'FORCE')).length;for(const u of R){u.ex=1;if(f){u.mute=1;u.sent=0}}return R.length}},
LOF_203:{ev:(g,s)=>{if(g.taken)return 0;g.P[s].pod=1;g.init=s;g.taken=1;for(const z of[0,1])for(const u of g.P[z].us)u.ex=1;g.P[s].done=1;return 1}},
LOF_204:{x:'',ab:{atk:(g,s,c)=>{const n=mostHeld(g,s),d=K.mill(g,E(s));if(d&&d.n==n&&c.u)c.u.aw+=4;return 1}}},
LOF_205:{ev:(g,s)=>{let b=null,bv=.1;for(const u of live(g,s,u=>!u.ex))for(const t of K.targets(g,s,u)){const v=K.avalue(g,s,u,t)+(t?t.upg.filter(x=>!x.u).length*2:0);if(v>bv){bv=v;b=[u,t]}}if(!b)return 0;const[u,t]=b;if(t)for(const o of K.upsOf(t))if(o.d&&!o.d.u){K.stripUp(null,E(s),t,o);g.P[E(s)].hand.push(o.d.unit||o.d)}K.attack(g,s,u,t);return 1}},
LOF_206:{x:'',act:[{ex:1,c:0,run:(g,s)=>{const u=my(g,s,u=>!u.ex&&(is(u,'DROID')||u.d.id=='droid'),u=>rem(u));if(!u)return 0;u.ak={...u.ak,hpw:1};return attack(g,s,u)}}]},
LOF_216:{x:'',ev:(g,s)=>{if(!g.P[s].nd)return 0;g.P[s].force=1;give(g,s,'sh',1);return 1}},
LOF_218:{ev:(g,s)=>{const p=g.P[s],t=en(g,s,u=>!u.ex,u=>pw(g,E(s),u));if(!t)return 0;if(p.force){p.force=0;K.pev(g,'pforce',s,{})}else{const u=low(g,s,u=>!u.ex);if(!u)return 0;u.ex=1}t.ex=1;K.draw(g,s,1);return 1}},
LOF_219:{ev:(g,s)=>{const p=g.P[s],t=new Set(p.disc.flatMap(d=>d.tr));const L=search(g,s,5,d=>d.tr.some(x=>t.has(x)),d=>hv(p,d));p.hand.push(...L);return L.length}},
LOF_220:{ev:(g,s)=>{const d=bestHand(g,s,d=>d.t=='Unit'&&d.tr.includes('FORCE'));if(!d)return 0;pushNx(g,s,{f:x=>x===d,do:0,amb:1});const p=g.P[s];p.hand.splice(p.hand.indexOf(d),1);K.pay(p,p.D.costOf(d));K.playCard(g,s,d,{});return 1}},
LOF_221:{ev:(g,s)=>{if(!g.P[s].force)return 0;const u=my(g,s,u=>!u.ex,u=>pw(g,s,u));if(!u)return 0;g.P[s].force=0;K.pev(g,'pforce',s,{});u.aw+=2;u.ak={...u.ak,first:1};return attack(g,s,u)}},
LOF_222:{x:"Return an enemy non-leader unit to its owner's hand."},
LOF_244:{x:'While you control another Jedi unit, this unit gets +1/+0.',aura:(g,s,u)=>{if(live(g,s,v=>v.upg.some(x=>x.tr.includes('LIGHTSABER'))).length)u.sw++}},
LOF_246:{x:'Hidden',act:[{ex:1,c:0,run:(g,s)=>{const u=my(g,s,u=>u.dmg>0,u=>Math.min(2,u.dmg)*5+uv(g,s,u));if(!u)return 0;const n=Math.min(2,u.dmg);u.dmg-=n;hit(g,s,n);return 1}}]},
LOF_248:{x:'',ab:{play:(g,s)=>shift(g,s,u=>sideOf(g,u)==s,o=>o.d,null)}},
LOF_252:{x:'',ab:{pbase:{me:1,run:(g,s)=>{const p=g.P[s];if(!p.force||p.hp<=0)return 0;p.force=0;K.pev(g,'pforce',s,{});K.heal(g,s,2);return 1}}}},
LOF_255:{x:'',ab:{play:(g,s,c)=>{const p=g.P[s],n=Math.min(6,p.rd);if(!c.u)return 0;const ex=p.hand.some(d=>p.D.costOf(d)<=p.rd)?0:n;p.rd-=ex;c.u.xp+=ex;return 1}}},
IBH_001:{x:0,ab:{atk:(g,s,c)=>{let k=0;for(const u of live(g,s,u=>u.dmg>0).sort((a,b)=>uv(g,s,b)-uv(g,s,a)).slice(0,2)){u.dmg--;k=1}return k}}},
IBH_009:{ev:(g,s)=>{const p=g.P[s],t=p.deck.splice(-3),d=top(t.filter(d=>d.t=='Unit'),d=>hv(p,d));if(d){t.splice(t.indexOf(d),1);p.hand.push(d)}p.disc.push(...t);return 1}},
/* ---- Secrets of Power ---- */
SEC_001:{front:{act:[{ex:1,c:1,run:(g,s)=>{const L=search(g,s,5,d=>d.plot,d=>d.c);g.P[s].hand.push(...L);return 1}}]},ab:{play:(g,s)=>pushNx(g,s,{f:d=>d.plot,less:3})}},
SEC_002:{x:'',front:{act:[{ex:1,c:1,run:(g,s)=>{const m=live(g,s,u=>u.dmg>0);return m.length&&hit(g,s,m.some(u=>u.dmg>=3)?2:1)}}]},ab:{xhurt:{q:np('another friendly unit'),once:1,run:(g,s,c)=>hit(g,s,c.n||0)}}},
SEC_004:{front:{act:[{ex:1,c:1,run:(g,s)=>leia4(g,s)}]},ab:{atk:(g,s)=>leia4(g,s)}},
SEC_007:{x:'Overwhelm',front:{act:[{ex:1,c:0,run:(g,s)=>{const p=g.P[s],d=low0(p,d=>d.c>=6),b=d&&bestHand(g,s,x=>x!==d&&x.t=='Unit'&&x.c<=5);if(!b)return 0;p.hand.splice(p.hand.indexOf(d),1);p.disc.push(d);return playCard(g,s,{card:b},{amb:1})}}]},act:[{ex:0,c:0,once:0,run:(g,s)=>{const p=g.P[s],b=bestHand(g,s,x=>x.t=='Unit'),d=b&&low0(p,x=>x!==b);if(!d)return 0;p.hand.splice(p.hand.indexOf(d),1);p.disc.push(d);return playCard(g,s,{card:b},{amb:1})}}]},
SEC_008:{x:0,front:{dep2:1}},
SEC_009:{x:'Each other friendly Official unit gets +0/+1.',front:{x:0,cs:[(g,s,d)=>d.t=='Unit'&&d.tr.includes('OFFICIAL')&&!d.a.includes('Villainy')?d.c-g.P[s].D.costOf(d):0],st:[{c:null,q:np('each friendly Official unit'),b:{w:0,h:1}}]},cs:[(g,s,d)=>d.t=='Unit'&&d.tr.includes('OFFICIAL')&&!d.a.includes('Villainy')?d.c-g.P[s].D.costOf(d):0]},
SEC_010:{x:'While you have more cards in hand than an opponent, this unit gains Raid 2.',front:{act:[{ex:1,c:1,run:(g,s)=>{const t=en(g,s);if(!t)return 0;if(t.sh||rem(t)>4&&t.dmg==0)K.dmg(g,E(s),t,2,s,1);else K.draw(g,s,1);return 1}}]}},
SEC_012:{x:'Overwhelm',front:{x:0,safeA:(g,z,u)=>u.bdm},safeA:(g,z,u)=>u.bdm,cut:(g,s,u,n)=>g.init==s?Math.min(n,Math.max(0,rem(u)-1)):n,firm:1},
SEC_017:{x:'Raid 1',front:{ab:{xbase:{q:np('a friendly unit'),run:(g,s,c)=>{const q=g.P[E(s)];if(!q.deck.length||!lexOnce(g,s,c))return 0;K.mill(g,E(s));return 1}}}},ab:{basehit:(g,s,c)=>peek(g,s,c)}},
SEC_018:{x:'Saboteur',front:{act:[]}},
SEC_033:{x:'Plot',ab:{play:(g,s)=>{const L=live(g,E(s));for(const u of L)u.pt=[...(u.pt||[]),NOBASE2];return L.length}}},
SEC_035:{x:'',ab:{play:(g,s,c)=>{if(c.u)c.u.xp+=(g.P[E(s)].dl||[]).length;return 1},die:(g,s,c)=>{if(!c.u||pw(g,s,c.u)<7)return 0;const p=g.P[c.u.own>=0?c.u.own:s],i=p.disc.lastIndexOf(c.u.d);if(i>=0)p.hand.push(p.disc.splice(i,1)[0]);return 1}}},
SEC_040:{ev:(g,s)=>{const p=g.P[s],u=my(g,s,nl,u=>uv(g,s,u)+(u.ex?0:2)),n=p.rd;if(!u||!n)return 0;p.rd=0;u.xp+=n;return 1}},
SEC_042:{x:0,ab:{def:(g,s)=>{if(g.att)g.att.aw-=2;return 1}},cut:(g,s,u,n,src,nc)=>nc?n-2:n},
SEC_048:{x:'',ab:{play:(g,s,c)=>rex48(g,s,c),end:(g,s,c)=>rex48(g,s,c)}},
SEC_050:{cutA:(g,s,u,n)=>n-1,cut:(g,s,u,n)=>n+1},
SEC_053:{noh:1,ev:(g,s)=>{const n=g.P[s].rd,t=en(g,s,u=>pw(g,E(s),u)==n&&rem(u)==n);return t&&kill(t)}},
SEC_054:{x:'',at:np('an enemy unit'),en:1,ab:{upplay:(g,s,c)=>{if(c.u)c.u.mute=2;return 1}}},
SEC_056:{x:'',ab:{play:(g,s,c)=>{const u=my(g,s,v=>v!==c.u&&nl(v)&&!is(v,'VEHICLE')&&!v.d.tok&&hasPlay(v));return u&&c.u&&v56(g,s)?cap(g,c.u,s,u):0}}},
SEC_061:{},
SEC_067:{cut:(g,s,u,n)=>{if(u.once&8)return n;u.once|=8;return 0}},
SEC_069:{x:'Attach to a friendly unit.',ab:{play:(g,s,c)=>{const t=en(g,s,u=>!u.ex&&(!c.u||K.ar(u)==K.ar(c.u)),u=>pw(g,E(s),u));if(t)t.ex=1;return!!t}}},
SEC_073:{ev:(g,s)=>{g.P[s].lat=[...g.P[s].lat,['aldhani']];return 1}},
SEC_089:{x:'Overwhelm',ab:{play:(g,s,c)=>{if(c.u)c.u.xp+=live(g,s,u=>!K.ar(u)).length;return 1}}},
SEC_090:{x:'Sentinel',ab:{def:(g,s)=>{const p=g.P[s],d=K.mill(g,s);if(d?.t=='Unit'){p.disc.splice(p.disc.lastIndexOf(d),1);p.hand.push(d)}return 1}}},
SEC_101:{x:'When Played: Create 2 Spy tokens.',cut:(g,s,u,n)=>{if(n<rem(u)&&n<2)return n;const v=low(g,s,v=>v!==u&&(v.d.id=='spy'&&0||v.d.tr.some(t=>u.d.tr.includes(t))));if(!v||uv(g,s,v)>uv(g,s,u))return n;kill(v);return 0}},
SEC_103:{x:'Restore 3',ab:{play:(g,s,c)=>{let k=0;for(const u of live(g,s,u=>u!==c.u).sort((a,b)=>pw(g,s,b)-pw(g,s,a))){const e=u.ex;u.ex=0;if(!g.P[s].us.includes(u)||!attack(g,s,u,{noBase:1}))u.ex=e;else k=1}return k}}},
SEC_106:{ev:(g,s)=>{const m=my(g,s,null,u=>rem(u)+(u.lead?3:0)),z=E(s);if(!m)return 0;const R=within(g,s,live(g,z,nl),7,u=>uv(g,z,u),u=>rem(u));for(const u of R)cap(g,m,z,u);return R.length}},
SEC_122:{x:'This unit costs 1 less to play for each friendly Droid unit.',cs:[(g,s,d,c)=>0]},
SEC_126:{ev:(g,s)=>{if(g.P[s].us.length<=g.P[E(s)].us.length)return 0;g.P[E(s)].ban=[...g.P[E(s)].ban,d=>d.t=='Event'];return 1}},
SEC_131:{x:'If a friendly unit left play this phase, this event costs 3 less to play.\nDraw a card.',ev:(g,s)=>{const z=E(s);let k=0;for(const u of live(g,s)){const t=top(live(g,z,t=>nl(t)&&K.ar(t)==K.ar(u)),t=>uv(g,z,t));if(t){cap(g,u,z,t);k=1}}return k}},
SEC_137:{x:'',ab:{atk:(g,s,c)=>{const u=c.u;if(!u||pw(g,s,u)<3&&g.P[E(s)].hp>12)return 0;u.aw+=pw(g,s,u);u.lock=u.lock||4;return 1}}},
SEC_139:{aura:(g,s)=>{const a=g.att;if(a&&g.dfn?.dmg>0&&g.P[s].us.includes(a))a.sk={...a.sk,overwhelm:1}}},
SEC_145:{ev:(g,s)=>{if((g.P[s].pc||[]).length>1||g.P[s].na)return 0;const f=a=>live(g,s,u=>K.ar(u)==a).length*2-live(g,E(s),u=>K.ar(u)==a).length*3;g.P[s].lat=[...g.P[s].lat,['victory',f(1)>f(0)?1:0]];return 1}},
SEC_150:{x:'',ab:{basehit:(g,s,c)=>{if(!c.u||!(g.P[E(s)].hp<=3||c.u.dmg>=c.u.d.h-1||g.P[E(s)].hp<=9))return 0;kill(c.u);K.base(g,E(s),3,s,1);return 1}}},
SEC_153:{x:'',ab:{die:(g,s)=>{if(!K.shows(g,s,['Aggression','Aggression','Heroism']))return 0;K.discard(g,E(s));K.discard(g,E(s));return 1}}},
SEC_157:{ev:(g,s)=>{let b=null,bv=.1;for(const u of live(g,s,u=>!u.ex)){u.aw++;for(const t of K.targets(g,s,u)){const v=K.avalue(g,s,u,t)+(t&&t.d.T?.ab?.die?1:0);if(v>bv){bv=v;b=[u,t]}}u.aw--}if(!b)return 0;const[u,t]=b;u.aw++;u.ak={...u.ak,overwhelm:1};if(t)t.mute=1;K.attack(g,s,u,t);return 1}},
SEC_169:{x:'',ab:{play:(g,s)=>{const L=live(g,E(s),u=>!K.ar(u)).sort((a,b)=>(rem(a)==1&&!a.sh?0:1)-(rem(b)==1&&!b.sh?0:1)).slice(0,4);for(const u of L)K.dmg(g,E(s),u,1,s,1);K.base(g,s,2,-1);return 1}}},
SEC_181:{x:'Create a Spy token.\nYou may disclose Aggression. If you do, create a Spy token.'},
SEC_184:{x:'',ab:{play:(g,s)=>g.P[s].hand.some(d=>d.t=='Event')&&(K.pev(g,'pdisc',s,{rev:1}),hit(g,s,1))}},
SEC_187:{x:'Hidden',ab:{def:(g,s,c)=>{if(c.u&&g.P[s].us.includes(c.u)&&!c.u.d.tok)toOwner(g,s,c.u,'hand');return 1}}},
SEC_188:{x:'',ab:{atk:(g,s)=>{const p=g.P[s];if(p.dep||!p.lex)return 0;p.lex=0;return 1}}},
/* Lando Calrissian, Trust Me: an enemy unit captures one of yours, which comes back when that unit leaves play. The capturer picked is the one closest to leaving */
SEC_068:{x:'Grit',ab:{play:(g,s,c)=>{const run=(h,k)=>{const v=low(h,s,u=>nl(u)&&u!==k.u),t=en(h,s,()=>1,u=>-rem(u));if(!v||!t)return 0;K.heal(h,s,6);return cap(h,t,s,v)};if(!g.sim&&trial(g,s,c,run)<=trial(g,s,c,()=>0)+.05)return 0;return run(g,c)}}},
SEC_192:{x:'',ab:{play:(g,s,c)=>{const t=en(g,s,u=>nl(u)&&is(u,'VEHICLE'));if(!t||!c.u)return 0;steal(g,s,t);t.held=1;c.u.holds=1;return 1},die:(g,s)=>{for(const u of live(g,s,u=>u.held)){u.held=0;steal(g,E(s),u);u.own=-1}return 1}}},
SEC_193:{x:'',ab:{play:(g,s,c)=>{const t=opPick(g,s,nl);if(t&&uv(g,E(s),t)<9&&c.u)return cap(g,c.u,E(s),t);if(c.u)c.u.ex=0;return 1},die:(g,s)=>{let b=null,bv=0;for(const m of live(g,s))for(const t of live(g,E(s),t=>nl(t)&&K.ar(t)==K.ar(m))){const v=uv(g,E(s),t);if(v>bv){bv=v;b=[m,t]}}return b&&cap(g,b[0],E(s),b[1])}}},
SEC_194:{x:'Plot',ev:(g,s)=>{if(!live(g,E(s),u=>u.atkB).length)return 0;return fromHand(g,s,d=>d.t=='Unit',{amb:1})}},
SEC_195:{ev:(g,s)=>{const t=en(g,s,u=>nl(u)&&!u.d.tok||!u.lead&&u.d.tok);if(!t)return 0;const z=E(s),o=t.own>=0?t.own:z,d=t.d;removeU(g,z,t);if(!d.tok)g.P[s].lat=[...g.P[s].lat,['rescue',o,d.id]];return 1}},
SEC_205:{x:'',ab:{basehit:(g,s)=>{const d=K.mill(g,E(s));if(d)g.P[s].xd=[...g.P[s].xd,{d,z:1,ig:1}];return 1}}},
SEC_210:{ab:{atk:(g,s)=>{const n=mostHeld(g,s);for(const d of g.P[E(s)].hand)if(d.n==n)K.tok(g,s,'spy');return 1}}},
SEC_212:{x:'',aura:(g,s,u)=>{u.sw+=u.caps.length},ab:{play:(g,s)=>{const m=low(g,s,u=>nl(u)),t=low(g,E(s));return m&&t&&g.P[s].us.length>1?cap(g,t,s,m):0}}},
SEC_218:{x:'',ab:{atk:(g,s)=>{const q=g.P[E(s)];if(q.rd>0)q.rd--;else K.draw(g,s,1);return 1}}},
SEC_219:{x:'',ab:{atk:(g,s,c)=>{if(K.shows(g,s,['Heroism'])&&c.u)c.u.aw+=2;if(c.d&&K.shows(g,s,['Villainy']))c.d.aw-=4;return 1}}},
SEC_220:{x:'',ab:{atk:(g,s)=>{const t=new Set([...g.P[s].deck.splice(-2),...[]].flatMap(d=>(g.P[s].deck.unshift(d),d.tr)));const u=en(g,s,u=>!u.ex&&u.d.tr.some(x=>t.has(x)),u=>pw(g,E(s),u));if(u)u.ex=1;return 1}}},
SEC_231:{ev:(g,s)=>{const u=my(g,s,null,u=>rem(u));if(!u)return 0;ph(u,{k:{sentinel:1}});u.pt=[...(u.pt||[]),SPYDEF];return 1}},
SEC_232:{ev:(g,s)=>{const p=g.P[s];K.draw(g,s,3);for(const w of['push','unshift']){const d=low0(p,()=>1);if(d)p.deck[w](p.hand.splice(p.hand.indexOf(d),1)[0])}return 1}},
SEC_233:{x:"Return an enemy non-leader unit that costs 6 or less to its owner's hand."},
SEC_185:{x:'',ab:{atk:(g,s)=>{const t=en(g,s,u=>!K.ar(u)&&K.kw(g,E(s),u,'sentinel')||!K.ar(u)&&(u.d.raid||u.d.rest||Object.keys(u.d.k).length),u=>K.kw(g,E(s),u,'sentinel')?9:u.d.raid+u.d.rest+1);if(!t)return 0;t.kl=1;t.sent=0;return 1}}},
SEC_215:{x:'',ab:{die:(g,s)=>{const q=g.P[E(s)];if(q.rd<q.res)q.rd++;return 1}}},
SEC_242:{x:'Raid 1',ab:{play:(g,s)=>{const q=g.P[E(s)];if(!K.takeRes(q,null,d=>d.c))return 0;K.rtop(q);q.rd++;return 1}}},
SEC_244:{x:'',ab:{play:(g,s,c)=>nih(g,s,c),atk:(g,s,c)=>nih(g,s,c)}},
SEC_245:{ev:(g,s)=>{const p=g.P[s],d=top(p.pl.filter(d=>p.D.costOf(d)<=p.rd+p.cr&&K.canPlay(g,s,d)),d=>d.c);if(!d)return 0;p.pl=p.pl.filter((x,i)=>i!=p.pl.indexOf(d));p.res--;K.rtop(p);K.pay(p,p.D.costOf(d));K.playCard(g,s,d,{});return 1}},
SEC_247:{ev:(g,s)=>{const n=live(g,s).reduce((a,u)=>a+u.d.a.filter(x=>x=='Villainy').length,0),t=en(g,s,u=>u.d.c<=n);return t&&kill(t)}},
SEC_256:{x:'Attach to a friendly unique unit.',ab:{play:(g,s,c)=>{const t=c.u&&en(g,s,u=>nl(u)&&rem(u)<rem(c.u));return t&&cap(g,c.u,E(s),t)}}},
SEC_260:{x:'',ab:{play:(g,s,c)=>{const n=mostHeld(g,s);if(c.u)c.u.xp+=g.P[E(s)].hand.filter(d=>d.n==n).length;return 1}}},
/* ---- A Lawless Time ---- */
LAW_002:{front:{act:[{ex:1,c:0,run:(g,s)=>{const u=low(g,s,u=>nl(u));if(!u||uv(g,s,u)>4)return 0;steal(g,E(s),u);g.P[s].cr++;return 1}}]},x:'',ab:{play:(g,s)=>{let k=0;for(const u of live(g,E(s),u=>u.own==s)){kill(u);g.P[s].cr++;K.draw(g,s,1);k=1}return k}}},
LAW_010:{front:{act:[{ex:1,c:2,run:(g,s)=>{const u=my(g,s,u=>!u.ex,u=>new Set(u.d.a).size*3+pw(g,s,u)*.2);if(!u)return 0;const n=new Set(u.d.a).size;ph(u,{w:n,h:n});return n}}]},x:'Overwhelm',ab:{play:(g,s)=>{const n=new Set(g.P[s].us.flatMap(u=>u.d.a)).size,u=my(g,s,null,u=>(u.ex?0:3)+uv(g,s,u)*.2);if(u)u.xp+=n;return!!u}}},
LAW_011:{x:'',ab:{atk:(g,s)=>{const p=g.P[s],h=g.P[E(s)].hp;const n=p.hand.length>=h?h:Math.min(p.hand.length,Math.max(0,p.hand.length-2));if(!n)return 0;for(let i=0;i<n;i++)K.discard(g,s);return hitOrBase(g,s,n)}}},
LAW_014:{x:'',front:{ab:{xatk:{q:np('a friendly unit'),run:(g,s,c)=>{const p=g.P[s];if(!c.t||c.again||!hasAtk(c.t)||p.rd<2||!lexOnce(g,s,c))return 0;p.rd-=2;return reAtk(g,s,c.t)}}}},ab:{xatk:{q:np('a friendly unit'),once:1,run:(g,s,c)=>c.t&&hasAtk(c.t)&&reAtk(g,s,c.t)}}},
LAW_015:{x:'',act:[{ex:0,c:0,once:0,run:(g,s)=>{const p=g.P[s],d=bestHand(g,s,d=>d.t=='Unit'&&d.tr.includes('UNDERWORLD'));if(!d)return 0;const amb=p.cr>0;if(amb&&p.rd>0){p.cr--;p.rd++;}return playCard(g,s,{card:d},{amb})}}]},
LAW_017:{x:'Saboteur',front:{act:[{ex:1,c:0,run:(g,s)=>{const t=tokenFor(g,s);if(!t)return 0;t();return hit(g,s,1)}}]},ab:{atk:(g,s)=>{const p=g.P[s],n=p.cr;if(!n)return 0;const t=en(g,s,u=>rem(u)<=n&&!u.sh);if(!t)return 0;const k=rem(t);p.cr-=k;K.dmg(g,E(s),t,k,s,1);return 1}}},
LAW_032:{x:'Shielded\nOverwhelm',ab:{atk:(g,s,c)=>{const p=g.P[s];if(!c.u||!p.cr)return 0;c.u.xp+=p.cr;p.cr=0;return 1}}},
LAW_036:{x:'Sentinel',aura:(g,s,u)=>{if(g.P[s].us.length>=7)for(const v of live(g,s)){v.sw+=7-v.d.w;v.sx+=7-v.d.h}}},
LAW_040:{x:'',ab:{play:(g,s,c)=>{const q=g.P[E(s)],p=g.P[s];if(q.cr>0)q.cr--;else if(p.cr>0)p.cr--;else return 0;if(c.u)c.u.xp++;give(g,s,'xp',1,u=>u!==c.u);return 1}}},
LAW_041:{ev:(g,s)=>{const u=my(g,s,null,u=>pw(g,s,u)+(u.ex?0:2));if(!u)return 0;ph(u,{w:2,h:2});const n=pw(g,s,u),t=en(g,s,t=>nl(t)&&pw(g,E(s),t)<=n);if(t)kill(t);return 1}},
LAW_048:{x:'On Attack: You may draw a card. If you do, an opponent draws a card.'},
LAW_051:{x:'On Attack: Draw a card.',ab:{atk:(g,s)=>hit(g,s,g.P[s].dr,u=>!K.ar(u))}},
LAW_053:{x:'',ab:{xdie:{q:np('an enemy unit'),once:1,run:(g,s,c)=>{if(!c.t||live(g,E(s),u=>u.d.c>c.t.d.c).length)return 0;g.P[s].cr++;return 1}}}},
LAW_054:{x:'Overwhelm',ab:{end:(g,s,c)=>{if(!c.hb)return 0;const t=en(g,s,nl);if(!t)return 0;steal(g,s,t);t.held=1;return 1},die:(g,s)=>{for(const u of live(g,s,u=>u.held)){u.held=0;steal(g,E(s),u);u.own=-1}return 1}}},
LAW_062:{x:'',ab:{atk:(g,s,c)=>{if(!c.d||!c.u)return 0;const n=pw(g,s,c.u),r=rem(c.d);if(r>n&&r<=n+4&&uv(g,E(s),c.d)>uv(g,s,c.u)){c.u.aw+=4;c.u.bomb=1;return 1}return 0},end:(g,s,c)=>{if(c.u?.bomb){c.u.bomb=0;kill(c.u)}return 1}}},
LAW_063:{x:'Hidden',ab:{play:(g,s)=>pull(g,s,10,d=>d.t=='Unit'&&d.tr.includes('DROID'),5)}},
LAW_065:{x:"When Played: You may attack with a friendly Bounty Hunter unit, even if it's exhausted. It can't attack bases for this attack."},
LAW_066:{ev:(g,s)=>{const q=g.P[E(s)];if(q.res<1)return 0;const d=K.takeRes(q,d=>K.canPlay(g,s,d),d=>d.c);if(!d)return 0;K.rtop(q);const u=K.playCard(g,s,d,{});if(u)u.own=E(s);return 1}},
LAW_072:{x:'',again:1},
LAW_073:{x:'',ab:{regroup:(g,s)=>{const u=my(g,s,u=>nl(u)&&!u.ex)||low(g,s,nl);if(!u)return 0;u.xp++;u.lock=u.lock||4;return 1}}},
LAW_074:{x:'',ab:{end:(g,s)=>{const p=g.P[s],L=search(g,s,5,d=>d.t=='Unit'&&d.tr.includes('UNDERWORLD')&&Math.max(0,p.D.costOf(d)-4)<=p.rd+p.cr,d=>d.c);if(!L[0])return 0;K.pay(p,Math.max(0,p.D.costOf(L[0])-4));const u=K.playCard(g,s,L[0],{rdy:1});if(u)u.bye=2;return 1}}},
LAW_076:{x:'On Attack: You may deal 1 damage to a space unit and exhaust it.',ab:{play:(g,s,c)=>{if(!g.P[s].dc||!c.u)return 0;c.u.sh++;return 1}}},
LAW_080:{x:'',ab:{play:oppChooses((g,s,c)=>{g.P[E(s)].cr++;if(c.u)c.u.ex=0;return 1},(g,s)=>hit(g,s,5))}},
LAW_085:{ev:(g,s)=>{let b=null,bv=0;for(const u of live(g,s,nl))for(const t of live(g,E(s),t=>K.ar(t)==K.ar(u))){const v=(4>=rem(t)&&!t.sh?uv(g,E(s),t)+1:3)-2*uv(g,s,u);if(v>bv||!b&&v>-4){bv=v;b=[u,t]}}if(!b)return 0;steal(g,E(s),b[0]);K.dmg(g,E(s),b[1],4,s,1);return 1}},
LAW_094:{x:'',act:[{ex:0,c:0,run:(g,s)=>{const d=topc(g.P[s]);return d?playCard(g,s,{card:d}):0}}]},
LAW_102:{ev:(g,s)=>{const p=g.P[s],mis=p.D.B.h-p.hp;if(mis<3)return 0;const u=my(g,s,u=>!is(u,'VEHICLE'),u=>Math.min(5,rem(u)-1)*3-uv(g,s,u)*.1);if(!u)return 0;const n=Math.min(5,rem(u)-1,mis);if(n<2)return 0;u.dmg+=n;K.heal(g,s,n);return 1}},
LAW_103:{ev:(g,s)=>{const t=en(g,s,nl);if(!t)return 0;kill(t);g.P[E(s)].res++;return 1}},
LAW_106:{x:'When Played: You may defeat an enemy Credit token.'},
LAW_111:{x:'Attach to a non-Vehicle unit.'},LAW_117:{},
LAW_121:{x:'Sentinel\nWhen this unit is attacked: Create a Credit token.'},
LAW_126:{x:'Attach to a non-Vehicle unit.',act:[{ex:1,c:0,run:(g,s)=>{const t=en(g,s,u=>nl(u)&&!K.ar(u)&&!u.dmg);if(!t)return 0;t.th-=t.d.h-1;return 1}}]},
LAW_140:{x:'',ab:{play:(g,s)=>{const p=g.P[s],n=Math.min(p.res-p.rd,3);let k=0;for(;k<n;k++){const c=K.takeRes(p,null,d=>hv(p,d));if(!c)break;p.hand.push(c)}p.cr+=k;return k}}},
LAW_141:{at:np('an enemy unit'),en:1,x:'',ab:{die:(g,s,c)=>{g.P[E(s)].cr+=c.u?.d.c||0;return 1}}},
LAW_145:{x:'',ab:{play:(g,s)=>{const a=new Set(g.P[s].us.flatMap(u=>u.d.a)),p=g.P[s];p.hand.push(...search(g,s,5,d=>d.t=='Unit'&&d.a.some(x=>a.has(x)),d=>hv(p,d)));return 1}}},
LAW_149:{firm:1},
LAW_156:{x:'',act:[]},
LAW_159:{x:'',ab:{die:(g,s,c)=>{const p=g.P[c.u?.own>=0?c.u.own:s],i=p.disc.lastIndexOf(c.u?.d);if(i<0)return 0;K.rput(g.P[s],p.disc.splice(i,1)[0]);return 1}}},
LAW_169:{ev:(g,s)=>{const L=live(g,s,u=>!u.ex);for(const u of live(g,s))u.pt=[...(u.pt||[]),CREDATK];return L.length>0}},
LAW_170:{ev:(g,s)=>{const m=low(g,s,nl),t=en(g,s,nl);if(!m||!t||uv(g,s,m)+1>uv(g,E(s),t))return 0;steal(g,s,t);steal(g,E(s),m);const d=t.d.c-m.d.c;g.P[d>0?E(s):s].cr+=Math.abs(d);return 1}},
LAW_171:{ev:(g,s)=>{const p=g.P[s],i=p.disc.map(d=>d.id).lastIndexOf('LAW_171');if(i>=0)p.disc.splice(i,1);p.res++;K.rtop(p);return 1}},
LAW_197:{x:'',ab:{atk:g=>{g.P[0].noh=g.P[1].noh=1;return 1}}},
LAW_200:{x:'Attach to a non-Vehicle unit.',off:(g,s,c)=>{g.P[s].xd=[...g.P[s].xd,{d:c.d}];return 1}},
LAW_205:{ev:(g,s)=>{const u=my(g,s,u=>!u.ex,u=>pw(g,s,u));if(!u)return 0;u.aw+=2;u.ak={...u.ak,overwhelm:1};const h=g.P[E(s)].hp;if(!attack(g,s,u))return 0;if(g.P[E(s)].hp<h&&g.P[s].us.includes(u))kill(u);return 1}},
LAW_206:{x:'Deal 1 damage to a unit.',off:(g,s)=>hit(g,s,1)},
LAW_208:{ev:(g,s)=>{const t=hit(g,s,2);if(!t)return 0;const v=en(g,s,u=>u!==t&&K.ar(u)==K.ar(t)&&rem(u)<=2&&!u.sh);if(v)K.dmg(g,E(s),v,2,s,1);else K.base(g,E(s),2,s,1);return 1}},
LAW_212:{},
LAW_215:{x:'',ab:{end:(g,s)=>{const d=topc(g.P[s]);if(!d||d.c<2||!K.canPlay(g,s,d))return 0;g.P[E(s)].cr+=d.c;return playCard(g,s,{card:d},{free:1})}}},
LAW_219:{x:'Ambush',aura:(g,s,u)=>{if(g.att===u&&g.P[0].na+g.P[1].na<=1)u.sk={...u.sk,first:1}}},
LAW_231:{x:'Saboteur',gratis:(g,s,u)=>{u.xp++}},
LAW_243:{ev:(g,s)=>{const n=mostHeld(g,s);g.P[E(s)].ban=[...g.P[E(s)].ban,d=>d.n==n];return 1}},
LAW_256:{ev:(g,s)=>{let k=0;for(const u of live(g,s,u=>is(u,'SPECTRE')&&hasPlay(u)))k=rePlay(g,s,u);return k}},
/* ---- Ashes of the Empire ---- */
ASH_001:{front:{act:[{ex:1,c:0,run:(g,s)=>arm(g,s,u=>u.fresh)}]},ab:{end:(g,s)=>arm(g,s)}},
ASH_004:{front:{act:[{ex:1,c:0,run:(g,s)=>{const u=my(g,s,u=>!u.ex,u=>pw(g,s,u));if(!u)return 0;if(g.P[s].us.length==g.P[E(s)].us.length)u.ak={...u.ak,rest:2};return attack(g,s,u)}}]}},
ASH_006:{front:{act:[{ex:1,c:0,run:(g,s)=>{const t=opPick(g,s);if(!t)return 0;t.adv+=2;return pushNx(g,s,{f:d=>d.t=='Unit',do:(g,s,u)=>{u.sh++}})}}]}},
ASH_007:{x:'Overwhelm\nEach other friendly unit gains Overwhelm and Sentinel.',front:{act:[0,1].map(a=>({ex:1,c:0,run:(g,s)=>{for(const z of[0,1])for(const u of live(g,z,u=>K.ar(u)==a))ph(u,{k:{sentinel:1,overwhelm:1}});return 1}}))}},
ASH_008:{x:'',front:{act:[{ex:1,c:0,run:(g,s)=>(g.P[s].dl||[]).some(d=>d.tr.includes('IMPERIAL'))&&fromHand(g,s,d=>d.t=='Unit',{less:1})}]},aura:(g,s,u)=>{const k={};for(const d of g.P[s].disc)if(d.t=='Unit'&&d.tr.includes('IMPERIAL'))for(const x of kwAll)if(d.k[x])k[x]=1;u.sk={...u.sk,...k}}},
ASH_016:{x:'',front:{ab:{xend:{q:np('a friendly unit'),run:(g,s,c)=>{if(!c.hb||!en(g,s,u=>!u.ex&&u.d.c<c.hb)||!lexOnce(g,s,c))return 0;return shin(g,s,c)}}}},ab:{xend:{q:np('a friendly unit'),once:1,run:(g,s,c)=>shin(g,s,c)}}},
ASH_017:{x:'',front:{ab:{xenter:{q:np('a friendly unit'),run:(g,s,c)=>lexOnce(g,s,c)&&c.t&&(c.t.adv++,1)},xmake:{q:np('a friendly unit'),run:(g,s,c)=>lexOnce(g,s,c)&&c.t&&(c.t.adv++,1)}}},ab:{xenter:{q:np('a friendly unit'),run:(g,s,c)=>c.t&&(c.t.adv++,1)},xmake:{q:np('a friendly unit'),run:(g,s,c)=>c.t&&(c.t.adv++,1)}}},
ASH_018:{x:'',front:{},aura:(g,s,u)=>{const d=g.dfn,a=g.att;if(d&&d!==u&&g.P[s].us.includes(d))d.sw++;if(a&&a!==u&&d&&g.P[s].us.includes(a))d.sw--}},
ASH_027:{x:'',ab:{die:(g,s)=>{const p=g.P[s];if(p.hp<=14||!p.hand.some(d=>d.t=='Unit'))return 0;const n=p.hand.some(d=>d.c>=6)?3:2;K.base(g,s,2*n,-1);return pushNx(g,s,{f:d=>d.t=='Unit',less:n})}}},
ASH_031:{x:'',ab:{end:(g,s,c)=>{if(c.hb)K.heal(g,s,c.hb);return!!c.hb}}},
ASH_032:{x:'',ab:{xhurt:{q:np('a friendly unit'),once:1,run:(g,s)=>{K.base(g,E(s),1,s,1);return 1}}}},
ASH_037:{x:'Support',both:1},
ASH_042:{x:"Restore 2\nWhen Played: You may return an upgrade to its owner's hand."},
ASH_052:{x:'When an enemy unit is defeated: Heal 2 damage from your base.',ab:{play:(g,s,c)=>{const m=low(g,s,u=>u!==c.u),t=en(g,s,nl);if(!m||!t||uv(g,s,m)>=uv(g,E(s),t))return 0;kill(m);return kill(t)}}},
ASH_066:{x:'Attach to a non-Vehicle unit.',aura:0,st:[{c:(g,s,c)=>c.u?.d.n=='Luke Skywalker',q:np('this unit'),b:{w:0,h:0,k:{sentinel:1}}}]},
ASH_070:{x:'',cap:4},
ASH_075:{x:'',cs:[(g,s,d)=>d.t=='Upgrade'&&!(g.P[s].pc||[]).some(x=>x.t=='Upgrade')?-1:0]},
ASH_077:{x:'Restore 1',ab:{play:(g,s)=>{const n=mostHeld(g,s);g.P[E(s)].ban=[...g.P[E(s)].ban,d=>d.n==n];return 1}}},
ASH_084:{s2:1},
ASH_085:{x:'',at:np('an enemy unit'),en:1,ab:{end:(g,s,c)=>{const u=c.u,o=u&&K.upsOf(u).find(o=>o.d?.id=='ASH_085');if(!o)return 0;K.stripUp(null,s,u,o);K.dmg(g,s,u,4,E(s),1);return 1}}},
ASH_094:{x:'',ab:{xmake:{q:np('a friendly unit'),run:(g,s,c)=>{if(!c.u||!c.t||c.t.d.c||rem(c.u)<=0||uv(g,s,c.t)<uv(g,s,c.u))return 0;kill(c.u);K.enter(g,s,c.t.d).ex=c.t.ex;return 1}}}},
ASH_101:{x:'Support',ab:{end:(g,s,c)=>{if(c.t&&nl(c.t)&&rem(c.t)>0&&c.t.dmg>0)kill(c.t);return 1}}},
ASH_104:{x:'If you control a Force unit, this event costs 1 less to play.\nDraw a card.',ev:(g,s)=>{const p=g.P[s],L=p.disc.filter(d=>d.t=='Unit'&&d.c<=2&&!d.tr.includes('VEHICLE')).sort((a,b)=>b.w+b.h-a.w-a.h).slice(0,3);for(const d of L){p.disc.splice(p.disc.lastIndexOf(d),1);K.playCard(g,s,d,{})}return L.length}},
ASH_107:{x:'',ab:{play:(g,s)=>{const p=g.P[s],t=new Set(p.us.flatMap(u=>u.d.tr));p.hand.push(...search(g,s,5,d=>d.tr.some(x=>t.has(x)),d=>hv(p,d)));return 1}}},
ASH_108:{x:'',ab:{play:(g,s)=>{let n=0;for(const a of[0,1])if(live(g,s,u=>K.ar(u)==a).length>live(g,E(s),u=>K.ar(u)==a).length)n+=2;return fromHand(g,s,d=>d.t=='Unit'&&d.a.includes('Heroism'),{less:n})}}},
ASH_110:{x:'',ab:{play:(g,s,c)=>{if(!c.u||g.P[s].res>9)return 0;const n=pull(g,s,10,d=>d.t=='Unit'&&d.ar==1,5);if(n)kill(c.u);return n}}},
ASH_115:{ev:(g,s)=>{const n=u=>live(g,s,v=>v!==u&&pw(g,s,v)<pw(g,s,u)).length,u=my(g,s,u=>!u.ex,u=>n(u)*2+pw(g,s,u)*.1);if(!u||!n(u))return 0;ph(u,{w:n(u)});return 1}},
ASH_220:{x:'',ab:{play:(g,s,c)=>peek(g,s,c)}},
ASH_128:{x:'',ab:{xdie:{q:np('another friendly non-Vehicle unit'),once:1,run:(g,s,c)=>{const p=g.P[s],i=c.t?p.disc.lastIndexOf(c.t.d):-1;if(i<0||!c.u)return 0;c.u.caps=[...c.u.caps,[s,p.disc.splice(i,1)[0]]];return 1}}}},
ASH_132:{x:'',ab:{play:(g,s)=>sor(g,s),atk:(g,s)=>sor(g,s)}},
ASH_137:{ev:(g,s)=>{let b=null,bv=.1;for(const u of live(g,s,u=>!u.ex))for(const t of K.targets(g,s,u)){const x=t?pw(g,s,u)+K.raid(g,s,u)-rem(t):0,v=K.avalue(g,s,u,t)+Math.max(0,x)*.8;if(v>bv){bv=v;b=[u,t,x]}}if(!b)return 0;const[u,t,x]=b,a=K.ar(u);K.attack(g,s,u,t);if(t&&x>0)hit(g,s,x,v=>v!==t&&K.ar(v)==a);return 1}},
ASH_139:{ev:(g,s)=>{const u=my(g,s,null,u=>pw(g,s,u)*Math.min(3,live(g,E(s),t=>K.ar(t)==K.ar(u)).length));if(!u)return 0;let n=pw(g,s,u),k=0;const a=K.ar(u);while(n>0){const t=en(g,s,t=>K.ar(t)==a&&!t.sh&&rem(t)<=n,t=>uv(g,E(s),t)/rem(t))||en(g,s,t=>K.ar(t)==a&&!t.sh);if(!t)break;const x=Math.min(n,rem(t));K.dmg(g,E(s),t,x,s,1);n-=x;k=1}return k}},
ASH_149:{x:'When Played/On Attack: Give 2 Advantage tokens to each other friendly unit.'},
ASH_162:{ev:(g,s)=>{const u=my(g,s,u=>!u.ex,u=>pw(g,s,u));if(!u)return 0;u.aw++;const h=g.P[E(s)].hp;if(!attack(g,s,u))return 0;if(g.P[E(s)].hp<h&&g.P[s].us.includes(u))K.discard(g,E(s));return 1}},
ASH_163:{ev:(g,s)=>{const p=g.P[s],t=en(g,s,null,u=>5>=rem(u)&&!u.sh?uv(g,E(s),u)+1:3);if(!t)return 0;const d=low0(p,d=>d.t=='Unit'&&d.c<t.d.c);if(!d)return 0;p.hand.splice(p.hand.indexOf(d),1);p.disc.push(d);K.dmg(g,E(s),t,5,s,1);return 1}},
ASH_186:{ev:(g,s)=>{const v=a=>live(g,E(s),u=>K.ar(u)==a&&!u.ex).length-live(g,s,u=>K.ar(u)==a&&!u.ex).length,a=v(1)>v(0)?1:0;if(v(a)<1)return 0;for(const z of[0,1])for(const u of live(g,z,u=>K.ar(u)==a))u.pt=[...(u.pt||[]),MINE];return 1}},
ASH_196:{x:'When Played/On Attack: You may deal 2 damage to a unit.'},
ASH_202:{x:'Support',aura:(g,s,u)=>{if(g.att===u)u.sk={...u.sk,first:1}}},
ASH_207:{x:'Ambush',aura:(g,s,u)=>{if(g.att===u&&u.fresh)u.sw+=2}},
ASH_210:{x:'Attach to a non-Vehicle unit.',ab:{def:(g,s,c)=>{const t=en(g,s,t=>!c.u||K.ar(t)==K.ar(c.u),t=>rem(t)<=1?9:t.ex?0:pw(g,E(s),t));if(!t)return 0;K.dmg(g,E(s),t,1,s,1);t.ex=1;return 1}}},
ASH_211:{ev:(g,s)=>{const p=g.P[s];if(!p.nd)return 0;for(let i=p.dl.some(d=>d.t=='Leader')?5:3;i--;)give(g,s,'adv',1,u=>!u.ex)||give(g,s,'adv',1);return p.us.length}},
ASH_212:{x:'Shielded',cs:[(g,s,d)=>d.t!='Unit'&&!(g.P[s].pc||[]).some(x=>x.t!='Unit')?d.c-g.P[s].D.costOf(d):0]},
ASH_224:{x:'While you control a Force leader, this unit enters play ready.',rdy:(g,s)=>g.P[s].D.L.tr.includes('FORCE'),ab:{play:(g,s,c)=>{const L=live(g,s,u=>u!==c.u);if(!L.length)return 0;for(let i=0;i<3;i++)give(g,s,'adv',1,u=>u!==c.u);const q=g.P[E(s)];q.hand.push(...search(g,E(s),6,d=>d.t=='Event',d=>hv(q,d)));return 1}}},
ASH_230:{x:'Attach to a ground unit.',act:[{ex:0,c:0,run:(g,s,c)=>{const u=c.u;if(!u||u.ex)return 0;const L=search(g,s,3,d=>d.t=='Unit'&&!d.ar,d=>(d.T?2:0)+Object.keys(d.k).length+d.raid);if(L[0]){g.P[s].disc.push(L[0]);if(L[0].T)u.gx=[L[0].T];const k={...u.ak};for(const x of kwAll)if(L[0].k[x])k[x]=1;k.raid=(k.raid||0)+L[0].raid;u.ak=k}return attack(g,s,u)}}]},
ASH_231:{ev:(g,s)=>{const m=low(g,s,u=>!u.ex),t=en(g,s,u=>!u.ex,u=>pw(g,E(s),u));if(!m||!t)return 0;m.ex=t.ex=1;give(g,s,'adv',2,u=>!u.ex)||(m.adv+=2);return 1}},
ASH_234:{ev:(g,s)=>{const u=my(g,s,u=>!u.ex,u=>pw(g,s,u)+live(g,E(s),t=>K.ar(t)==K.ar(u)).length);if(!u)return 0;u.aw+=live(g,E(s),t=>K.ar(t)==K.ar(u)).length;return attack(g,s,u)}},
ASH_235:{ev:(g,s)=>{const p=g.P[s],L=search(g,s,5,()=>1,d=>hv(p,d));p.hand.push(...L);if(L[0]&&L[0].c==2)give(g,s,'adv',3,u=>is(u,'FORCE'));return 1}},
/* ---- Homeworlds ---- */
HMW_001:{x:'Restore 2',front:{act:[{ex:1,c:0,run:(g,s)=>swapAtk(g,s)}]},act:[{ex:0,c:0,once:0,run:(g,s)=>swapAtk(g,s)}]},
HMW_008:{x:'While you control more units than an opponent, this unit gets +3/+0.',front:{act:[{ex:1,c:0,run:(g,s)=>{const a=fromHand(g,s,d=>d.t=='Unit');if(!a)return 0;fromHand(g,s,d=>d.t=='Unit');return 1}}]}},
HMW_009:{x:'',front:{act:[{ex:1,c:2,run:(g,s)=>again(g,s)}]},act:[{ex:0,c:0,run:(g,s)=>again(g,s)}]},
HMW_016:{x:'Shielded',front:{act:[{ex:1,c:0,run:(g,s)=>{const d=bestHand(g,s,d=>d.t=='Unit'&&(/When Played|When Defeated/.test(d.x)),{less:1});if(!d)return 0;const c={card:d};playCard(g,s,c,{less:1});if(c.t&&g.P[s].us.includes(c.t))kill(c.t);return 1}}]},ab:{play:(g,s)=>back(g,s,5)}},
HMW_017:{x:'Saboteur',front:{act:[{ex:1,c:0,run:(g,s)=>(g.P[s].dl||[]).some(d=>d.a.includes('Heroism'))&&osha(g,s)}]},act:[{ex:0,c:0,run:(g,s)=>osha(g,s)}]},
HMW_037:{x:'Fortify\nWhen Played: Heal up to 3 damage from a non-Vehicle unit.',act:[{ex:0,c:0,run:(g,s,c)=>{const p=g.P[s],d=discF(g,s,d=>d.t=='Unit'&&!d.tr.includes('VEHICLE')&&d.c>=4);if(!d||!self(g,s,c))return 0;p.disc.splice(p.disc.lastIndexOf(d),1);p.deck.push(d);return 1}}]},
HMW_038:{x:'',ab:{play:(g,s,c)=>c.u&&(is(c.u,'CREATURE')||is(c.u,'FORCE'))&&K.tok(g,s,'beast')}},
HMW_041:{x:'Restore 2',ab:{atk:(g,s,c)=>{const p=g.P[s],L=p.hand.filter(d=>d.id=='HMW_041');if(L.length<2||!c.u)return 0;for(const d of L.slice(0,2)){p.hand.splice(p.hand.indexOf(d),1);p.disc.push(d)}c.u.aw+=15;c.u.ak={...c.u.ak,overwhelm:1};return 1}}},
HMW_048:{x:'Sentinel',ab:{play:(g,s,c)=>{const p=g.P[s],L=p.disc.filter(d=>d.t=='Unit'&&d.c<=5&&(K.PLAY[d.id]||d.T?.ab?.play)).sort((a,b)=>b.c-a.c).slice(0,2);for(const d of L){p.disc.splice(p.disc.lastIndexOf(d),1);p.deck.unshift(d);K.PLAY[d.id]?.(g,s,c.u);for(const a of d.T?.ab?.play||[])a.run(g,s,{u:c.u})}return L.length}}},
HMW_049:{x:'Overwhelm',less:(g,s)=>{const p=g.P[s],c=p.D.cost.HMW_049??9,k=Math.max(0,Math.min(3,Math.ceil((c-p.rd)/2)));return p.rd>=6&&k?-3*k:0},pay:(g,s,d)=>{const p=g.P[s],c=p.D.cost.HMW_049??9,k=Math.max(0,Math.ceil((c-(p.rd+Math.max(0,c-9)+c))/2));const n=Math.min(3,Math.max(0,9-p.res));p.res-=n;p.rd=Math.min(p.rd,p.res)}},
HMW_050:{ev:(g,s)=>{const L=live(g,s,u=>K.ar(u)&&!u.ex);const u=top(L,u=>pw(g,s,u));if(!u)return 0;u.gnd=1;u.aw+=2;return attack(g,s,u)}},
HMW_051:{x:'Overwhelm',ab:{play:(g,s)=>{const t=en(g,s,u=>rem(u)<=2&&!u.sh);if(!t)return 0;K.dmg(g,E(s),t,2,s,1);hit(g,E(s),3);hit(g,s,4);return 1}}},
HMW_054:{ev:(g,s)=>{const n=a=>live(g,E(s),u=>K.ar(u)==a).reduce((v,u)=>v+(rem(u)<=3?uv(g,E(s),u):2),0),a=n(1)>n(0)?1:0;if(n(a)<4)return 0;g.P[s].lat=[...g.P[s].lat,['quake',a]];return 1}},
HMW_060:{},
HMW_067:{x:'',ab:{end:(g,s,c)=>{const u=c.u;if(!u||rem(u)<2)return 0;u.wk++;for(let i=0;i<u.wk;i++)K.tok(g,s,'beast');return 1}}},
HMW_077:{x:'',ab:{play:(g,s)=>nass(g,s),atk:(g,s)=>nass(g,s)}},
HMW_084:{x:'Restore 1',ab:{play:(g,s,c)=>{if(c.u&&(K.kbase(g,s,'Naboo')||live(g,s,u=>u!==c.u&&is(u,'GUNGAN')).length))c.u.sh++;return 1}}},
HMW_088:{x:'Restore 1',cut:(g,s,u,n)=>n-1},
HMW_094:{x:'Grit',ab:{play:(g,s,c)=>{if(!c.u||!K.kbase(g,s,'Naboo'))return 0;const z=E(s),R=within(g,s,live(g,z,u=>!K.ar(u)),pw(g,s,c.u),u=>uv(g,z,u),u=>pw(g,z,u));let n=0;for(const u of R){n+=pw(g,z,u);kill(u)}if(n)K.dmg(g,s,c.u,n,-1);return R.length}}},
HMW_095:{x:'Fortify',act:[{ex:0,c:0,run:(g,s,c)=>{const t=en(g,s,u=>u.ex&&!u.lock&&!is(u,'VEHICLE'),u=>pw(g,E(s),u));if(!t||pw(g,E(s),t)<4||!self(g,s,c))return 0;t.lock=4;return 1}}]},
HMW_098:{ev:(g,s)=>{const t=g.P[s].D.L.tr;if(!live(g,s,u=>nl(u)&&u.d.tr.some(x=>t.includes(x))).length)return 0;const p=g.P[s],u=my(g,s,u=>u.dmg>2);if(u&&p.hp>15)u.dmg=Math.max(0,u.dmg-4);else if(p.hp<p.D.B.h)K.heal(g,s,4);else return 0;return 1}},
HMW_099:{ev:(g,s)=>{const L=live(g,s,u=>is(u,'CREATURE')||u.d.id=='beast');let b=null,bv=0;for(const u of L){const d=top(g.P[s].hand.filter(d=>d.t=='Unit'&&d.tr.includes('CREATURE')&&d.c<=u.d.c+3),d=>d.c);if(d){const v=d.w+d.h+2-uv(g,s,u)*.7;if(v>bv){bv=v;b=[u,d]}}}if(!b)return 0;kill(b[0]);K.settle(g);return playCard(g,s,{card:b[1]},{free:1})}},
HMW_105:{x:'',ab:{play:(g,s)=>{const n=live(g,s).length,L=live(g,E(s)).sort((a,b)=>(rem(a)-b.sh*0)-(rem(b))||uv(g,E(s),b)-uv(g,E(s),a)).slice(0,n);for(const u of L)K.dmg(g,E(s),u,1,s,1);return L.length}}},
HMW_108:{x:''},
HMW_109:{x:'',ab:{die:(g,s,c)=>{if(!c.u||pw(g,s,c.u)<5)return 0;g.P[s].xd=[...g.P[s].xd,{d:c.u.d,free:1,do:(g,s,u)=>{u.wk+=2}}];return 1}}},
HMW_122:{x:'',ab:{play:(g,s)=>boga(g,s),die:(g,s)=>boga(g,s)}},
HMW_123:{x:'',ab:{play:(g,s,c)=>{const p=g.P[s];for(const u of live(g,s,u=>u!==c.u&&is(u,'WOOKIEE')))if(p.deck.length){K.rtop(p);p.rd++}return 1}}},
HMW_125:{x:'',less:(g,s)=>-Math.min(live(g,s,u=>rem(u)>1).length,4),pay:(g,s)=>{for(const u of live(g,s,u=>rem(u)>1).slice(0,4))K.dmg(g,s,u,1,-1)}},
HMW_133:{aura:(g,s,u)=>{u.sw+=g.P[s].res>>1}},
HMW_134:{},
HMW_141:{x:'',aura:(g,s)=>{for(const u of live(g,s,u=>!u.d.x.trim()&&!u.upg.length)){u.sw++;u.sx++}}},
HMW_142:{aura:(g,s,u)=>{if(K.kbase(g,s,'Kashyyyk')||live(g,s,v=>v!==u&&is(v,'WOOKIEE')).length)u.sk={...u.sk,sentinel:1}}},
HMW_145:{x:'Restore 1',cs:[(g,s,d)=>{if(d.t!='Unit'||!K.kbase(g,s,'Kashyyyk'))return 0;const n=(g.P[s].pc||[]).filter(x=>x.t=='Unit').length;return n<3?-(n+1):0}]},
HMW_148:{ab:{play:(g,s)=>{const p=g.P[s],d=topc(p);if(!d||!p.us.some(u=>u.d.tr.some(t=>d.tr.includes(t))))return 0;p.hand.push(p.deck.pop());return 1}}},
HMW_149:{ev:(g,s)=>{const u=my(g,s,u=>!u.ex,u=>pw(g,s,u)*(rem(u)>3?2:1));if(!u||!attack(g,s,u))return 0;if(g.P[s].us.includes(u)&&rem(u)>0){u.ex=0;if(!attack(g,s,u,{noBase:1}))u.ex=1}return 1}},
HMW_171:{x:'Fortify',ab:{xenter:{q:np('an enemy non-leader ground unit'),run:(g,s,c)=>c.t&&!c.t.sh&&(rem(c.t)<=3||rem(c.t)<=4&&c.t.d.c>=4)&&self(g,s,c)&&K.dmg(g,E(s),c.t,3,s,1)}}},
HMW_173:{x:'Draw 2 cards.',less:(g,s)=>-amt('for each friendly Rebel unit and leader')(g,s,{})},
HMW_184:{less:(g,s)=>g.init==s?-1:0},
HMW_185:{x:'On Attack: You may deal 1 damage to a Creature unit.',plus:1},
HMW_188:{x:'Overwhelm',ab:{atk:(g,s)=>gorax(g,s),die:(g,s)=>gorax(g,s)}},
HMW_195:{ev:(g,s)=>{K.tok(g,s,'beast').ex=0;K.tok(g,s,'beast');return 1}},
HMW_196:{x:'',ab:{die:(g,s)=>{const d=K.mill(g,s);if(d&&!d.a.includes('Villainy')){const t=en(g,s,null,u=>rem(u)==1?uv(g,E(s),u)+2:2+uv(g,E(s),u)*.05);if(t)t.wk++}return 1}}},
HMW_205:{x:'Fortify',ab:{play:(g,s,c)=>peek(g,s,c)}},
HMW_212:{x:'This unit gains Raid 1 for each other friendly Tusken unit.',aura:(g,s)=>{const d=g.dfn;if(d&&g.P[s].us.includes(d)&&is(d,'TUSKEN'))d.sw+=d.d.raid}},
HMW_214:{x:'Hidden',ab:{pdep:{me:2,run:(g,s,c)=>{const q=g.P[E(s)];if(q.rd+q.cr>=2)K.pay(q,2);else if(c.t)c.t.ex=1;return 1}}}},
HMW_215:{x:'',ab:{pevt:{me:1,once:1,run:(g,s,c)=>{const d=c.card,p=g.P[s];if(!d||d.c>3||!(K.EVT[d.id]||d.T?.ev))return 0;const i=p.disc.lastIndexOf(d);if(i<0)return 0;p.disc.splice(i,1);K.playCard(g,s,d,{});return 1}}}},
HMW_216:{x:'Fortify',ab:{xenter:{q:np('a friendly unit with 3 or less power'),run:(g,s,c)=>c.t&&c.t.ex&&(c.t.d.raid>=2||pw(g,s,c.t)>=3)&&self(g,s,c)&&(c.t.ex=0,1)}}},
HMW_217:{ev:(g,s)=>{const L=live(g,E(s));if(!L.length)return 0;const t=L[(g.rn*7+g.P[s].deck.length)%L.length];K.dmg(g,E(s),t,3,s,1);return 1}},
HMW_223:{x:'',ab:{start:(g,s,c)=>{let n=0;for(const z of[0,1])if((topc(g.P[z])?.c||0)>=3)n+=2;if(c.u)ph(c.u,{w:-n,h:-n});return 1}}},
HMW_232:{x:'',ab:{play:(g,s,c)=>{const u=my(g,s,u=>!u.ex,u=>pw(g,s,u));if(u){u.aw+=2;return attack(g,s,u)}return peek(g,s,c)}}},
HMW_234:{x:'Saboteur',rdyA:(g,s)=>K.kbase(g,s,'Tatooine')},
HMW_240:{less:(g,s)=>K.kbase(g,s,'Tatooine')?-1:0,ev:(g,s)=>{const f=a=>live(g,E(s),u=>K.ar(u)==a&&u.ex),L=f(1).length>f(0).length?f(1):f(0);for(const u of L)u.wk++;return L.length}},
HMW_244:{x:'',ab:{play:(g,s)=>harb(g,s),atk:(g,s)=>harb(g,s)}},
HMW_247:{x:'',ab:{play:(g,s)=>{if(['Endor','Kashyyyk','Naboo','Tatooine'].some(n=>K.kbase(g,E(s),n)))K.draw(g,s,1);return 1}}},
HMW_253:{ev:(g,s)=>{const t=live(g,E(s),u=>!u.ex).sort((a,b)=>pw(g,E(s),b)-pw(g,E(s),a)),m=live(g,s,u=>nl(u)&&uv(g,s,u)<7).sort((a,b)=>uv(g,s,a)-uv(g,s,b));let k=0;for(const u of m){const x=t.splice(0,2);if(x.length<2&&k||!x.length||x.reduce((a,v)=>a+pw(g,E(s),v),0)<uv(g,s,u)*.9)break;kill(u);for(const v of x)v.ex=1;k=1}return k}},
HMW_265:{x:'',ab:{play:(g,s,c)=>c.u&&is(c.u,"TWI'LEK")&&pull(g,s,8,d=>d.t=='Unit'&&d.tr.includes("TWI'LEK"),5)}},
HMW_266:{ev:(g,s)=>{const sh=u=>live(g,s,v=>v!==u&&v.d.tr.some(t=>u.d.tr.includes(t))).length>0,u=my(g,s,u=>!u.ex,u=>pw(g,s,u)+(sh(u)?2:0));if(!u)return 0;if(sh(u))u.aw+=2;return attack(g,s,u)}},
HMW_267:{ev:(g,s)=>{const p=g.P[s],u=my(g,s,u=>u.cond||u.lock);if(u){u.cond=0;u.lock=0;for(const o of K.upsOf(u))if(o.d&&u.eu?.includes(o.d))K.stripUp(g,s,u,o)}else if(p.hp>=p.D.B.h)return 0;K.heal(g,s,3);return 1}},
HMW_270:{x:'',ab:{play:(g,s)=>fdrop(g,E(s))}},
/* ---- Icons 2027 ---- */
IC27_019:{x:'',ab:{play:(g,s)=>{const t=en(g,s,u=>!K.ar(u),u=>Math.min(3,pw(g,E(s),u)));if(t)t.bw-=3;return!!t}}},
IC27_029:{x:'Shielded',ab:{play:(g,s)=>{let n=0;for(const u of live(g,s)){const k=K.nup(u);u.xp+=k;n+=2*k}K.heal(g,s,n);return 1}}},
IC27_038:{dmore:1},
IC27_042:{x:'',ab:{play:(g,s)=>{const t=en(g,s,u=>u.fresh,u=>rem(u)<=5?uv(g,E(s),u):3);if(t&&rem(t)<=5&&t.d.c>=3){ph(t,{w:-5,h:-5});return 1}return back(g,s,5)}}},
IC27_045:{x:'When Played: Give 2 Experience tokens to this unit.',ab:{die:(g,s,c)=>{const u=my(g,s);if(u&&c.u)u.xp+=c.u.xp;return!!u}}},
IC27_055:{ev:(g,s)=>{const t=en(g,s,null,u=>pw(g,E(s),u)*(u.ex?.5:1));if(!t)return 0;ph(t,{k:{nocd:1}});return 1}},
IC27_060:{x:'',act:[{ex:1,c:0,run:(g,s)=>{const t=en(g,s,null,u=>uv(g,E(s),u));if(!t||!live(g,s,u=>!u.ex).length)return 0;t.pt=[...(t.pt||[]),BOUNTY];return 1}}]},
IC27_063:{x:'Restore 1',offH:1,off:(g,s,c)=>{g.P[s].xd=[...g.P[s].xd,{d:c.d}];return 1}},
IC27_068:{x:'Overwhelm',ab:{play:(g,s)=>{const L=search(g,s,5,d=>d.t=='Unit'&&d.a.includes('Villainy')&&d.c<=12,d=>d.c);if(!L[0])return 0;K.playCard(g,s,L[0],{});return 1}}},
IC27_078:{x:'',ab:{die:(g,s)=>{const p=g.P[s],i=p.deck.findIndex(d=>d.n=='Darth Vader');if(i>=0)p.hand.push(p.deck.splice(i,1)[0]);return 1}}},
IC27_084:{x:'Sentinel\nOn Attack/When Defeated: Resource the top card of your deck.'},
IC27_086:{x:'Ambush',aura:(g,s,u)=>{if(g.att===u&&g.dfn&&g.dfn.d.c<=3){u.sw+=2;u.sk={...u.sk,overwhelm:1}}}},
IC27_089:{x:'Hidden',ab:{pres:{me:1,run:(g,s,c)=>{if(c.u)c.u.xp++;return 1}}}},
IC27_094:{x:"Attack with a unit, even if it's exhausted. It can't attack bases for this attack."},
IC27_008:{x:'',front:{act:[{ex:1,c:1,run:(g,s)=>leia8(g,s)}]},ab:{atk:(g,s)=>leia8(g,s)}},
IC27_095:{ev:(g,s)=>{let k=0;for(const a of[1,0]){if(!a&&!k)break;const u=my(g,s,u=>!u.ex&&K.ar(u)==a,u=>pw(g,s,u));if(u){if(!a)u.aw+=2;if(attack(g,s,u))k=1;else if(!a)u.aw-=2}}return k}},
IC27_106:{x:'Hidden',ab:{atk:(g,s,c)=>{if(c.u&&c.u.atk1<=1)c.u.again=1;return 1},end:(g,s,c)=>{if(c.u?.again){c.u.again=0;c.u.ex=0}return 1}}},
IC27_138:{x:'',ab:{atk:(g,s)=>{const p=g.P[s];p.deck.push(...search(g,s,5,d=>d.t!='Unit',d=>hv(p,d)));return 1}}},
IC27_139:{x:'Shielded',act:[{ex:1,c:0,run:(g,s)=>fromHand(g,s,d=>d.t=='Event',{less:1})}]},
IC27_145:{x:'',ab:{atk:(g,s)=>{const p=g.P[s];if(p.rd<1||p.hand.length<2)return 0;p.rd--;K.discard(g,s);return pushNx(g,s,{f:()=>1,less:3})}}},
IC27_147:{x:''},
IC27_148:{x:'When Played: You may exhaust a unit.',stayE:1},
IC27_155:{x:'Saboteur',ab:{play:(g,s)=>{const p=g.P[s];p.hand.push(...search(g,s,10,()=>1,d=>hv(p,d)));K.discard(g,s,1);return 1}}},
IC27_158:{x:'',ab:{end:(g,s)=>{const p=g.P[s],u=my(g,s,u=>nl(u)&&!u.d.tok&&u.d.c<=3&&(hasPlay(u)||u.dmg>1));if(!u||p.rd<1)return 0;p.rd--;const d=u.d;toOwner(g,s,u,'hand');const i=p.hand.lastIndexOf(d);if(i>=0){p.hand.splice(i,1);K.playCard(g,s,d,{})}return 1}}},
IC27_159:{x:'',ab:{play:(g,s)=>org(g,s),atk:(g,s)=>org(g,s)}},
IC27_162:{x:'Sentinel',aura:(g,s,u)=>{if(u.dmg>0)u.sw+=4}},
IC27_165:{x:'',ab:{play:(g,s)=>{const t=en(g,s,nl);if(!t||uv(g,E(s),t)<7)return 0;toOwner(g,E(s),t,'bottom');K.draw(g,E(s),2);return 1}}},
IC27_167:{x:'',ab:{play:(g,s)=>{const p=g.P[s];let n=0;for(;n<3;n++){const c=K.takeRes(p,null,d=>hv(p,d));if(!c)break;p.hand.push(c)}for(let i=0;i<n&&p.hand.length;i++){const d=low0(p,()=>1);K.rput(p,p.hand.splice(p.hand.indexOf(d),1)[0])}return 1}}},
IC27_172:{x:'',nodie:1},
IC27_175:{ev:(g,s)=>{const u=my(g,s,u=>!u.ex,u=>pw(g,s,u));if(!u)return 0;let b=null,bv=.1;for(const v of live(g,s,u=>!u.ex))for(const t of K.targets(g,s,v)){const w=pw(g,s,v)+1+K.raid(g,s,v),k=t&&!t.sh&&w>=rem(t),x=k?uv(g,E(s),t)+1:K.avalue(g,s,v,t);if(x>bv){bv=x;b=[v,t]}}if(!b)return 0;b[0].aw++;b[0].ak={...b[0].ak,first:1};K.attack(g,s,b[0],b[1]);return 1}},
IC27_184:{ev:(g,s)=>{const t=en(g,s,u=>rem(u)<=0);const u=my(g,s,u=>rem(u)>1||u.sh,u=>(u.ex?0:3)+(u.sh?2:0)+rem(u)*.1);if(!u)return 0;u.xp+=2;K.dmg(g,s,u,2,-1);return 1}},
IC27_188:{x:'',ab:{play:(g,s)=>threep(g,s),atk:(g,s)=>threep(g,s)}},
};
/* ---- pieces several cards above share ---- */
function low0(p,f){return top(p.hand.filter(f),d=>-hv(p,d))}
function swap16(g,s){let b=null,bv=.5;const p=g.P[s];for(const u of live(g,s,u=>nl(u)&&!u.d.tok)){const d=top(p.hand.filter(d=>d.t=='Unit'&&!d.a.includes('Villainy')&&d.c<u.d.c),d=>d.c);if(!d)continue;const v=(d.w+d.h)+(u.dmg>0?2:0)+(hasPlay(u)?2:0)-uv(g,s,u)+3;if(v>bv){bv=v;b=[u,d]}}if(!b)return 0;toOwner(g,s,b[0],'hand');return playCard(g,s,{card:b[1]},{free:1})}
function leia4(g,s){const A=['Vigilance','Command','Aggression','Cunning','Heroism'],h=new Set(g.P[s].hand.flatMap(d=>d.a).filter(a=>A.includes(a)));if(!h.size)return 0;return give(g,s,'xp',1,u=>[...h].some(a=>!u.d.a.includes(a)))}
function peek(g,s,c){const q=g.P[E(s)];if(!q.hand.length)return 0;const r=takeHand(g,s,c||{},()=>1);if(r)K.draw(g,E(s),1);return r}
function rex48(g,s,c){if(c.u)ph(c.u,{k:{sentinel:1}});const t=en(g,s,null,u=>rem(u)<=(c.u?pw(g,s,c.u):0)?5:1);if(t)ph(t,{k:{sentinel:1}});return 1}
function v56(g,s){return g.P[s].D.B.h-g.P[s].hp>10}
function nih(g,s,c){const L=[...live(g,0),...live(g,1)].filter(u=>u!==c.u);if(!L.length)return 0;const m=Math.min(...L.map(rem)),t=top(L.filter(u=>rem(u)==m),u=>sideOf(g,u)==s?-9:uv(g,E(s),u)),z=sideOf(g,t);K.dmg(g,z,t,3,z==s?-1:s,z!=s);if(!is(t,'VEHICLE')&&c.u)c.u.xp++;return 1}
function tokenFor(g,s){const p=g.P[s];if(p.cr>0)return()=>{p.cr--};for(const u of live(g,s))if(u.adv>0&&u.ex)return()=>{u.adv--};const u=live(g,s,u=>u.xp>0)[0];return u?()=>{u.xp--}:null}
function arm(g,s,f){const p=g.P[s],d=resPlay(g,s,d=>K.isAtt(d));if(!d)return 0;const u=top(live(g,s,u=>(!f||f(u))&&K.okAt(d,u,g,s)),u=>uv(g,s,u));if(!u)return 0;K.pay(p,p.D.costOf(d));K.takeRes(p,x=>x===d,()=>1);K.attach(g,s,d,u);K.rtop(p);return 1}
function shin(g,s,c){const t=en(g,s,u=>!u.ex&&u.d.c<(c.hb||0),u=>pw(g,E(s),u));if(!t)return 0;t.ex=1;return 1}
function sor(g,s){let b=null,bv=0;for(const d of g.P[s].hand)if(d.t=='Unit')for(const t of live(g,E(s),t=>t.d.c==d.c&&!t.sh)){const v=3>=rem(t)?uv(g,E(s),t)+1:2.5;if(v>bv){bv=v;b=t}}if(!b)return 0;K.pev(g,'pdisc',s,{rev:1});K.dmg(g,E(s),b,3,s,1);return 1}
function swapAtk(g,s){const u=my(g,s,u=>!u.ex&&(u.d.rest||u.d.raid),u=>u.d.rest*2-u.d.raid+pw(g,s,u)*.2);if(!u)return 0;if(u.d.rest>u.d.raid||g.P[s].hp<10)u.ak={...u.ak,swap:1};return attack(g,s,u)}
function again(g,s){let b=null,bv=.5;for(const u of live(g,s)){const e=u.ex;u.ex=0;for(const t of K.targets(g,s,u,1)){const v=K.avalue(g,s,u,t)+(e?1.5:0);if(v>bv){bv=v;b=[u,t]}}u.ex=e}if(!b)return 0;K.attack(g,s,b[0],b[1]);return 1}
function back(g,s,less){const p=g.P[s],L=(p.dl||[]).filter(d=>d.t=='Unit'&&p.disc.includes(d)&&Math.max(0,p.D.costOf(d)-less)<=p.rd+p.cr),d=top(L,d=>d.c);return d?playCard(g,s,{card:d},{less}):0}
function osha(g,s){const p=g.P[s],pr=d=>d.c+2*d.a.filter(a=>a!='Villainy'&&!p.D.L.a.includes(a)&&!p.D.B.a.includes(a)).length,d=top((p.rs||[]).filter(d=>d.t=='Unit'&&d.a.includes('Villainy')&&pr(d)<=p.rd+p.cr),d=>d.c);if(!d)return 0;K.pay(p,pr(d));K.takeRes(p,x=>x===d,()=>1);K.playCard(g,s,d,{});if(p.hand.length>1){const x=low0(p,()=>1);K.rput(p,p.hand.splice(p.hand.indexOf(x),1)[0])}return 1}
function nass(g,s){const u=my(g,s,u=>u.sh&&is(u,'GUNGAN'),u=>-uv(g,s,u));if(!u)return 0;u.sh--;K.tok(g,s,'beast').sh++;return 1}
function boga(g,s){const p=g.P[s],d=discF(g,s,d=>d.t=='Unit'&&d.n!='Boga'&&!d.tr.includes('VEHICLE'));if(!d)return 0;p.xd=[...p.xd,{d,less:1}];return 1}
function gorax(g,s){if(!K.kbase(g,s,'Endor'))return 0;const q=g.P[E(s)];if(q.hand.length>2&&q.res>7){K.discard(g,E(s));q.res--;q.rd=Math.min(q.rd,q.res);return 1}return hitOrBase(g,s,3)}
function harb(g,s){const t=opPick(g,s);if(t&&rem(t)<=2&&!t.sh&&uv(g,E(s),t)<4)K.dmg(g,E(s),t,2,s,1);else K.base(g,E(s),2,s,1);return 1}
function org(g,s){const z=E(s);let R=[];for(const a of[0,1]){const r=within(g,s,live(g,z,u=>!u.ex&&K.ar(u)==a),4,u=>1+pw(g,z,u),u=>u.d.c).slice(0,2);if(r.reduce((v,u)=>v+pw(g,z,u),0)>R.reduce((v,u)=>v+pw(g,z,u),0))R=r}for(const u of R)u.ex=1;return R.length}
function threep(g,s){const p=g.P[s],n={};for(const d of p.D.main)n[d.c]=(n[d.c]||0)+1;const k=+Object.keys(n).sort((a,b)=>n[b]-n[a])[0],d=topc(p);if(d&&d.c==k){p.hand.push(p.deck.pop());return 1}return 0}
/* Abilities given to units for a while */
const grant=ab=>({id:'g',ab:Object.fromEntries(Object.entries(ab).map(([k,f])=>[k,[{ev:k,key:'g'+k,run:f}]])),act:[],st:[]});
const SPYDEF=grant({def:(g,s)=>K.tok(g,s,'spy')}),CREDATK=grant({atk:(g,s)=>{g.P[s].cr++;return 1}}),MINE=grant({atk:(g,s,c)=>c.u&&K.dmg(g,s,c.u,2,-1)}),NOBASE2=grant({atk:(g,s,c)=>{if(c.u&&!c.d)c.u.aw-=2;return 1}}),BOUNTY=grant({def:g=>{if(g.att)g.att.aw+=4;return 1}});
/* Delayed effects, run as the regroup phase starts */
M.LAT={quake:(g,s,a)=>{for(const u of live(g,E(s),u=>K.ar(u)==a))K.dmg(g,E(s),u,3,s,1)},rescue:(g,s,o,id)=>{K.enter(g,o,K.DEF[id])},victory:(g,s,a)=>{const f=z=>live(g,z,u=>K.ar(u)==a).length;if(f(s)&&!f(E(s)))g.win=s},aldhani:(g,s)=>{const q=g.P[E(s)];q.tolled=1}};
for(const k in M)if(k!='LAT')for(const w of[M[k],M[k].front,M[k].pilot])if(w){if(w.x===0)delete w.x;if(w.aura===0)delete w.aura;if(w.ab)for(const e in w.ab)if(!w.ab[e])delete w.ab[e]}
M.bad=bad;return M};
