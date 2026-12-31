/* Referee: sets up each board from a simulated game in Karabast, takes the same action there, and compares the results.
   Run inside Karabast's test build (jasmine). REPO = swu-bench checkout, PAIRS = "Lando:Vader,..." , GAMES = games per pairing */
const fs = require('fs'), path = require('path');
const REPO = process.env.REPO, OUT = process.env.OUT || '/tmp/referee.json';
const E = require(REPO + '/sim/engine.js'), { by } = require(REPO + '/sim/cards.js');
const Util = require('../../helpers/Util.js'), GameStateBuilder = require('../../helpers/GameStateBuilder.js'), GameFlowWrapper = require('../../helpers/GameFlowWrapper.js');
const { UndoMode } = require('../../../server/game/core/snapshot/SnapshotManager.js');
const NAME = {}; for (const f of fs.readdirSync('test/json/Card')) { const c = JSON.parse(fs.readFileSync('test/json/Card/' + f, 'utf8')); for (const s of c.setCodes || [c.setId]) NAME[s.set + '_' + String(s.number).padStart(3, '0')] = c.internalName; }
const TOKEN = { tie: 'tie-fighter', mando: 'mandalorian', spy: 'spy', xwing: 'xwing', clone: 'clone-trooper', droid: 'battle-droid', beast: 'beast' };
const nm = (d) => TOKEN[d.id] || NAME[d.id] || ('?' + d.id);
const upsOf = (u, L) => [...(u.lead && u.pilot && L ? [nm(L)] : []), ...u.upg.map((x) => nm(x.unit || x)), ...Array(u.sh).fill('shield'), ...Array(u.xp).fill('experience'), ...Array(u.wk).fill('weakness'), ...Array(u.adv).fill('advantage')];
const transient = (g) => { const f = new Set(); for (const p of g.P) { for (const u of p.us) { if (u.tw || u.th || u.np || u.sent || u.tk || u.gr || u.kl) f.add('phase effect'); if (u.lock || u.cond || u.debt) f.add('lock'); if (u.caps.length) f.add('captive'); if (u.lead && u.pilot) f.add('leader pilot'); if (u.mute) f.add('muted'); if (u.bye || u.ret >= 0) f.add('delayed'); } if (Object.keys(p.F).some((k) => p.F[k])) f.add('base upgrade'); if (p.nx.length || p.xd.length || p.ban.length) f.add('pending effect'); } return [...f]; };
// one side of a simulated board as Karabast test options
function side(g, s, who) { const p = g.P[s], L = p.us.find((u) => u.lead && !u.pilot), o = { base: { card: NAME[Object.keys(by).find((i) => by[i].n == p.D.B.n && by[i].t == 'Base')], damage: p.D.B.h - p.hp, upgrades: [...Array(p.fort || 0).fill(NAME.HMW_126), ...Object.keys(p.F).flatMap((k) => Array(p.F[k] || 0).fill(NAME[k]))].filter(Boolean) }, hand: p.hand.map(nm), deck: [...p.deck].reverse().map(nm), discard: p.disc.map(nm), groundArena: [], spaceArena: [], credits: p.cr, hasForceToken: !!p.force };
    o.leader = L ? { card: nm(p.D.L), deployed: true, damage: L.dmg, exhausted: !!L.ex, upgrades: upsOf(L) } : { card: nm(p.D.L), deployed: false, exhausted: !!p.lex };
    for (const u of p.us) { if (u === L) continue; const e = { card: nm(u.d), damage: u.dmg, exhausted: !!u.ex, upgrades: upsOf(u) }; if (u.lead && u.pilot) o._pilot = { card: e.card, damage: u.dmg, exhausted: !!u.ex, ups: e.upgrades.length }; if (u.own >= 0 && u.own != s) e.owner = who(u.own); (u.d.ar ? o.spaceArena : o.groundArena).push(e); }
    const rs = (p.rs || []).slice(-p.res).map(nm); while (rs.length < p.res) rs.push('underworld-thug'); o.resources = rs.map((card, i) => ({ card, exhausted: i < p.res - p.rd })); return o; }
// what both engines must agree on after the action
function simView(g, s, pre) { return [0, 1].map((z) => { const p = g.P[z]; return { base: Math.min(p.D.B.h, p.D.B.h - p.hp), hand: p.hand.map(nm).sort().join(','), discard: p.disc.map(nm).sort().join(','), deck: p.deck.length, res: p.res, ready: p.rd, credits: p.cr, units: p.us.map((u) => `${nm(u.d)} ${E.pw(g, z, u)}/${E.rem(u)}${u.ex ? ' ex' : ''} [${upsOf(u, p.D.L).sort().join(',')}]`).sort().join(' | ') }; }); }
const simRaw = (g) => [0, 1].map((z) => ({ base: Math.min(g.P[z].D.B.h, g.P[z].D.B.h - g.P[z].hp), units: g.P[z].us.map((u) => ({ n: nm(u.d), dmg: u.dmg, sh: u.sh })) }));
/* Splits damage the way the simulator's result shows it went: each target gets the damage it gained, a unit that is gone gets enough to defeat it */
function splitDamage(ctx, who, st) { const q = who.currentPrompt(), D = q.distributeAmongTargets, T = who.currentActionTargets || []; let left = D.amount; const out = new Map(), gone = [];
    [ctx.player1, ctx.player2].forEach((P, z) => { const S = st.raw[z].units.map((u) => ({ ...u }));
        for (const c of P.getArenaCards().filter(inArena).sort((a, b) => b.damage - a.damage)) { const k = S.map((u, i) => [u, i]).filter(([u]) => u.n == c.internalName && u.dmg >= c.damage).sort((a, b) => a[0].dmg - b[0].dmg)[0]; if (!T.includes(c)) { if (k) S.splice(k[1], 1); continue; }
            if (k) { S.splice(k[1], 1); const sh = c.upgrades.filter((x) => x.internalName == 'shield').length; const w = Math.max(k[0].dmg - c.damage, sh > k[0].sh ? 1 : 0); if (w) out.set(c, w); } else { out.set(c, c.getHp() - c.damage); gone.push(c); } } });
    [ctx.player1, ctx.player2].forEach((P, z) => { if (T.includes(P.base)) { const w = Math.max(0, st.raw[z].base - P.base.damage); if (w) out.set(P.base, w); } });
    let sum = 0; for (const [c, w] of out) { const v = Math.min(w, left - sum); if (v <= 0) out.delete(c); else { out.set(c, v); sum += v; } }
    if (sum < D.amount && !D.canDistributeLess) { const c = gone[0] || T.find((t) => t.isBase?.()) || [...out.keys()][0] || T[0]; if (c) out.set(c, (out.get(c) || 0) + D.amount - sum); }
    who.setDistributeAmongTargetsPromptState(out, D.type); }
function kView(ctx) { return [ctx.player1, ctx.player2].map((p, i) => ({ base: p.base.damage, hand: p.hand.map((c) => c.internalName).sort().join(','), discard: p.discard.map((c) => c.internalName).sort().join(','), deck: p.deck.length - ctx.deck0[i] + ctx.simDeck0[i], res: p.readyResourceCount + p.exhaustedResourceCount, ready: p.readyResourceCount, credits: p.credits, units: p.getArenaCards().filter(inArena).map((c) => `${c.internalName} ${c.getPower()}/${c.getHp() - c.damage}${c.exhausted ? ' ex' : ''} [${c.upgrades.map((x) => x.internalName).sort().join(',')}]`).sort().join(' | ') })); }
const diffOf = (a, b, who) => { const d = []; for (const i of [0, 1]) for (const k in a[i]) if (String(a[i][k]) !== String(b[i][k])) d.push(`${who[i]} ${k}: sim ${a[i][k]} | karabast ${b[i][k]}`); return d; };
const gsb = new GameStateBuilder(); const DBG = (st) => process.env.DEBUG && (st.game + '|' + st.round + '|' + st.what).includes(process.env.DEBUG);
async function fresh(opts) { process.env.ENVIRONMENT = 'development'; const router = jasmine.createSpyObj('gameRouter', ['gameWon', 'playerLeft', 'handleError', 'handleGameEnd', 'handleUndoGameEnd']); router.handleError.and.callFake((game, error) => { throw error; });
    const u = (id, n) => ({ id, username: n, settings: { optionSettings: { autoSingleTarget: false } } }), gfw = new GameFlowWrapper(gsb.cardDataGetter, router, u('111', 'player1'), u('222', 'player2'), UndoMode.Disabled), ctx = {}; gsb.attachTestInfoToObj(ctx, gfw, 'player1', 'player2'); const clean = JSON.parse(JSON.stringify(opts)), pilots = [clean.player1._pilot, clean.player2._pilot]; delete clean.player1._pilot; delete clean.player2._pilot; const lups = [clean.player1, clean.player2].map((p) => { const u = p.leader.upgrades || []; delete p.leader.upgrades; for (const n of u) if (!Util.isTokenUpgrade(n)) p.deck.push(n); return u; }); await gsb.setupGameStateAsync(ctx, clean);
    /* Karabast's setup rejects upgrades listed on a deployed leader, so they go on afterwards */ [ctx.player1, ctx.player2].forEach((P, i) => { if (lups[i].length) { P.setCardUpgrades(P.leader, lups[i], ['deck', 'hand', 'outsideTheGame']); Util.refreshGameState(ctx.game); } });
    [ctx.player1, ctx.player2].forEach((P, i) => { const v = pilots[i]; if (!v) return; const car = P.getArenaCards().filter(inArena).find((c) => c.internalName == v.card && c.damage == v.damage && c.exhausted == v.exhausted && c.upgrades.length == v.ups) || unitOf(P, v.card, v.damage); const L = P.leader; L.deploy({ type: 'leaderUpgrade', parentCard: car }); const dep = L.getActionAbilities().find((x) => x.getTitle().includes('Deploy')); if (dep?.limit) dep.limit.increment(P.player); Util.refreshGameState(ctx.game); }); ctx.deck0 = [ctx.player1.deck.length, ctx.player2.deck.length]; return ctx; }
const title = (p) => { const q = p.currentPrompt(); return String(q.menuTitle || q.promptTitle || ''); };
const idle = (p) => title(p) == 'Choose an action' && (p.currentPrompt().buttons || []).some((b) => /^pass$/i.test(String(b.text))), waiting = (p) => /Waiting for opponent/i.test(title(p)) || !title(p);
const unitOf = (P, name, dmg, ex) => { const U = P.getArenaCards().filter(inArena); return U.find((c) => c.internalName == name && c.damage == dmg && (ex == null || c.exhausted == ex)) || U.find((c) => c.internalName == name); };
// the first clicks of the simulator's action
const isCard = (owner, name, dmg) => (o) => o[0] == 'card' && o[1].internalName == name && o[1].controller?.name == owner.name && (dmg == null || !['groundArena', 'spaceArena'].includes(o[1].zoneName) || o[1].damage == dmg);
const isBtn = (re) => (o) => o[0] == 'button' && re.test(o[1]);
function start(ctx, pre, s, a) { const P = s ? ctx.player2 : ctx.player1, O = s ? ctx.player1 : ctx.player2, p = pre.P[s], q = pre.P[1 - s]; P.setActivePlayer(); const H = [];
    const target = () => { if (a.t < 0) H.push({ hard: 1, what: 'base', test: (o) => o[0] == 'card' && o[1] === O.base }); else { const t = q.us[a.t]; H.push({ hard: 1, what: t.d.n, test: isCard(O, nm(t.d), t.dmg) }); } };
    if (a.k == 'init') { P.claimInitiative(); return H; }
    if (a.k == 'play') { const n = nm(p.hand[a.i]); P.clickCard(P.hand.find((c) => c.internalName == n)); if (a.pl) H.push({ test: isBtn(/pilot/i) }); if (a.v != null) { const u = (a.e ? q : p).us[a.v]; H.push({ test: isCard(a.e ? O : P, nm(u.d), u.dmg) }); } }
    else if (a.k == 'atk') { const u = p.us[a.u]; P.clickCard(unitOf(P, nm(u.d), u.dmg, false)); target(); }
    else if (a.k == 'lead') { P.clickCard(P.leader); H.push({ menu: 1, test: (o) => o[0] == 'button' && !/^deploy/i.test(o[1]), ttl: 1 }); if (a.u != null && a.t != null) { const u = p.us[a.u]; H.push({ test: isCard(P, nm(u.d), u.dmg) }); target(); } }
    else if (a.k == 'dep') { P.clickCard(P.leader); if (a.v >= 0) { const u = p.us[a.v]; H.push({ test: isBtn(/pilot/i) }, { test: isCard(P, nm(u.d), u.dmg) }); } else H.push({ menu: 1, test: (o) => o[0] == 'button' && /^deploy/i.test(o[1]) && !/pilot/i.test(o[1]), ttl: 1 }); }
    else if (a.k == 'tact') { if (a.u >= 0) { const u = p.us[a.u]; P.clickCard(unitOf(P, nm(u.d), u.dmg)); } else P.clickCard(a.u == -2 ? P.base : P.leader); }
    else if (a.k == 'xd') { const x = p.xd[a.i], n = nm(x.d); const Z = x.z ? O : P; P.clickCard(Z.discard.find((c) => c.internalName == n)); }
    else throw new Error('unsupported action ' + a.k); return H; }
const inArena = (c) => ['groundArena', 'spaceArena'].includes(c.zoneName) && c.isUnit();
const optionsOf = (p, names) => { const q = p.currentPrompt(), out = []; for (const b of q.buttons || []) if (!b.disabled && !/^cancel$/i.test(String(b.text))) out.push(['button', String(b.text)]);
    const seen = new Set(), picked = new Set((p.selectedCards || []).map((c) => c.uuid)); for (const c of p.currentActionTargets || []) { if (picked.has(c.uuid)) continue; const k = c.controller?.name + c.internalName + (inArena(c) ? c.damage : '') + c.zoneName; if (seen.has(k)) continue; seen.add(k); out.push(['card', c]); }
    for (const e of q.displayCards || []) { if (['unselectable', 'invalid', 'selected'].includes(e.selectionState)) continue; const k = 'd' + e.internalName; if (seen.has(k)) continue; seen.add(k); out.push(['display', e]); }
    if (q.dropdownListOptions?.length) for (const t of q.dropdownListOptions.filter((t) => names.has(t)).slice(0, 45)) out.push(['list', t]);
    if (q.selectNumber) for (let n = q.selectNumber.min; n <= Math.min(q.selectNumber.max, q.selectNumber.min + 6); n++) out.push(['list', String(n)]);
    return out; };
const pick = (who, o) => { if (o[0] == 'button') who.clickPrompt(o[1]); else if (o[0] == 'card') who.clickCard(o[1]); else if (o[0] == 'display') who.clickCardInDisplayCardPrompt({ uuid: o[1].cardUuid, internalName: o[1].internalName }); else who.chooseListOption(o[1]); };
const label = (o) => o[0] == 'button' || o[0] == 'list' ? o[1] : o[1].internalName;
function perform(ctx, st, sel) { const P = st.s ? ctx.player2 : ctx.player1, O = st.s ? ctx.player1 : ctx.player2; const H = start(ctx, st.pre, st.s, st.a); if (st.a.k == 'init') return { done: 1 }; let depth = 0;
    for (let guard = 0; guard < 40; guard++) { if (ctx.game.winnerNames?.length || idle(ctx.player1) || idle(ctx.player2)) return { done: 1 };
        const who = !waiting(P) ? P : O; const dq = who.currentPrompt().distributeAmongTargets; if (dq && /damage/i.test(dq.type || '')) { splitDamage(ctx, who, st); continue; }
        const opt = optionsOf(who, st.names); if (!opt.length) return { stuck: title(who) };
        let took = false; while (H.length) { const h = H[0], i = h.menu && !/^Choose an action for/i.test(title(who)) ? -1 : opt.findIndex(h.test); if (i >= 0) { H.shift(); pick(who, opt[i]); took = true; break; } if (h.hard) return { illegal: 'target not allowed: ' + h.what + ' | prompt: ' + title(who) }; h.ttl = (h.ttl ?? 3) - 1; if (h.ttl <= 0) H.shift(); else break; } if (took) continue;
        if (depth >= sel.length) return { open: opt.length, at: title(who) + ' → ' + opt.map(label).join(' / ') };
        const o = opt[sel[depth++]]; if (!o) return { stuck: 'no option' }; pick(who, o); }
    return { stuck: 'too many prompts' }; }
// sets up the anchor board, replays the actions already matched since then, and tries one more
async function attempt(anchor, before, st, sel) { const ctx = await fresh(anchor.opts); ctx.simDeck0 = anchor.deck; for (const b of before) { const r = perform(ctx, b, b.sel); if (!r.done) return { stuck: 'replay of "' + b.what + '" stopped: ' + (r.illegal || r.stuck || r.at) }; }
    const x = perform(ctx, st, sel); if (x.done) { x.view = kView(ctx); x.log = ctx.getChatLogs ? ctx.getChatLogs(5) : []; } return x; }
// games to check
const steps = []; const pairs = (process.env.PAIRS || 'Lando:Vader').split(',').map((x) => x.split(':')), GAMES = +(process.env.GAMES || 2);
for (const [A, B] of pairs) for (let j = 0; j < GAMES; j++) { E.game(E.DECKS[A], E.DECKS[B], j % 2, 7 + j * 7919, (g, a) => { if (a.k == 'pass') return; const s = g.cur, pre = E.clone(g); pre.cur = s; pre.init = g.init; const post = E.clone(g); post.cur = s; E.apply(post, a); if (post.bad) return;
    const p = pre.P[s]; const what = a.k == 'init' ? 'claim initiative' : a.k == 'play' ? 'play ' + p.hand[a.i].n + (a.pl ? ' as pilot' : '') : a.k == 'atk' ? `attack ${p.us[a.u].d.n} -> ${a.t < 0 ? 'base' : pre.P[1 - s].us[a.t].d.n}` : a.k == 'dep' ? 'deploy leader' + (a.v >= 0 ? ' as pilot' : '') : a.k == 'lead' ? 'leader action' : a.k == 'tact' ? 'ability of ' + (a.u >= 0 ? p.us[a.u].d.n : a.u == -2 ? 'base' : 'leader') : a.k;
    steps.push({ names: new Set([...g.P[0].D.main, ...g.P[1].D.main].map((d) => by[d.id]?.n)), game: `${A} vs ${B} #${j}`, round: g.rn, deck: s ? B : A, what, a, s, pre, want: simView(post, s, pre), raw: simRaw(post), flags: transient(pre) }); }); }
describe('referee', () => { const results = [];
    afterAll(() => { fs.writeFileSync(OUT, JSON.stringify(results, null, 1)); });
    it(`checks ${steps.length} simulated actions`, async function () { let anchor = null, before = [], key = '';
        const anchorAt = (st) => { const seat = (z) => z ? 'player2' : 'player1', o = { phase: 'action', player1: side(st.pre, 0, seat), player2: side(st.pre, 1, seat) }; o.player1.hasInitiative = st.pre.init == 0; o.player2.hasInitiative = !o.player1.hasInitiative; anchor = { opts: o, deck: [st.pre.P[0].deck.length, st.pre.P[1].deck.length], roundStart: false }; before = []; };
        for (const st of steps) { const fresh0 = key != st.game + st.round; if (fresh0) { key = st.game + st.round; anchor = null; }
            const r = { game: st.game, round: st.round, deck: st.deck, what: st.what, flags: st.flags }; if (st.a.k != 'init') results.push(r);
            try { if (!anchor) { anchorAt(st); anchor.roundStart = fresh0; } } catch (e) { r.result = 'error'; r.why = 'setup build: ' + e.message; anchor = null; continue; }
            r.history = anchor.roundStart ? 'full round' : 'partial'; const txt = JSON.stringify(anchor.opts);
            if (txt.includes('"?')) { r.result = 'unsupported'; r.why = 'card unknown to Karabast: ' + txt.match(/"\?[^"]*/)[0]; anchor = null; continue; }
            const queue = [[]]; let best = null, runs = 0, err = null, okSel = null;
            while (queue.length && runs < 140) { const sel = queue.shift(); runs++; let x; try { x = await attempt(anchor, before, st, sel); } catch (e) { err = String(e.message || e).split('\n')[0].slice(0, 220); if (DBG(st)) console.log('  try', JSON.stringify(sel), 'threw', err, '\n   ', String(e.stack).split('\n').slice(1, 4).join(' | ').slice(0, 400)); continue; }
                if (DBG(st)) console.log('  try', JSON.stringify(sel), x.open ? 'open: ' + x.at.slice(0, 200) : x.illegal || x.stuck || ('done, diff: ' + diffOf(st.want, x.view, ['p1', 'p2']).map((d) => d.slice(0, 260)).join(' || ')), '\n   log:', (x.log || []).slice(-4).join(' // '));
                if (x.open) { for (let i = 0; i < Math.min(x.open, 45); i++) queue.push([...sel, i]); r.prompt = x.at; continue; } if (x.illegal) { err = x.illegal; continue; } if (x.stuck) { err = 'stuck at: ' + x.stuck; continue; }
                const d = diffOf(st.want, x.view, st.s ? ['opponent', 'actor'] : ['actor', 'opponent']); if (!best || d.length < best.d.length) best = { d, log: x.log }; if (!d.length) { okSel = sel; break; } }
            r.runs = runs; if (okSel) { r.result = 'match'; st.sel = okSel; before.push(st); } else { if (best) { r.result = 'mismatch'; r.diff = best.d; r.log = best.log; } else { r.result = 'error'; r.why = err; if (/undefined not found|null \(reading/.test(err || '') && !global.__dumped) { global.__dumped = 1; fs.writeFileSync('/tmp/ref_bad_opts.json', JSON.stringify({ what: st.what, opts: anchor.opts }, null, 1)); } } anchor = null; } }
        const n = (k) => results.filter((x) => x.result == k).length; console.log(`\nREFEREE ${results.length} actions: ${n('match')} match, ${n('mismatch')} mismatch, ${n('unsupported')} unsupported, ${n('error')} error`); }, 3600000);
});
