import { MAPS } from './maps.js';
export { MAPS };
export const PILOTS = [
  { id: 'odalys', name: 'Odalys', job: 'Mapmaker', color: '#e4572e', perk: 'Charter flights cost ✦30 instead of ✦80' },
  { id: 'bram', name: 'Bram', job: 'Lamplighter', color: '#e0a430', perk: 'Lighting a city costs 15% less' },
  { id: 'veya', name: 'Veya', job: 'Tidewright', color: '#3fb8a9', perk: 'Storms never ground her' },
  { id: 'quill', name: 'Quill', job: 'Courier', color: '#7f8ed0', perk: 'Full passports pay ✦30 extra' },
  { id: 'marrow', name: 'Marrow', job: 'Clockwork clerk', color: '#c9b79a', perk: 'No tax at toll houses, and no fee to redeem' },
  { id: 'nettle', name: 'Nettle', job: 'Smuggler', color: '#b05fae', perk: 'Pays 10% less in tolls' },
];
export const DEFAULTS = { map: 'earth', cash: 1500, rounds: 25, auctions: true, perks: true, timer: 90 };
export const LIMITS = { cash: [1000, 1500, 2000, 3000], rounds: [15, 25, 40, 0], timer: [45, 90, 180, 0], map: ['earth', 'space'] };
export const STAMPS = 4, STAMP_PAY = 180, CHARTER = 80, STORM_FEE = 50;
const MULT = [1, 3.5, 8, 14, 22], PORT = [35, 80, 150, 230, 320, 420];
const EVENTS = [
  { t: 'A patron buys your sketchbook.', k: 'cash', n: 120 }, { t: 'You win the harbour regatta.', k: 'cash', n: 80 }, { t: 'An old debt is repaid with interest.', k: 'cash', n: 150 },
  { t: 'Your engine coughs. Repairs are due.', k: 'cash', n: -70 }, { t: 'A pickpocket works the crowd.', k: 'cash', n: -50 }, { t: 'You sponsor a street festival.', k: 'cash', n: -100 },
  { t: 'Your night of campfire stories packs the dock. Every captain tips you.', k: 'each', n: 30 }, { t: 'You buy a round for every captain here.', k: 'each', n: -25 },
  { t: 'A tailwind carries you to the nearest port.', k: 'port' }, { t: 'The barometer drops through the floor.', k: 'storm' },
  { t: 'Lamp inspectors visit all your lit places.', k: 'perLevel', n: -25 }, { t: 'Festival season fills your streets.', k: 'perPlace', n: 20 },
  { t: 'A stranger hands you a map with one mark on it.', k: 'jump' }, { t: 'Volunteers light a new quarter for you.', k: 'lift' },
];
const ri = (rng, n) => Math.floor(rng() * n);
export const map = s => MAPS[s.set.map];
export const pl = (s, id) => s.players.find(p => p.id === id);
export const cur = s => s.players[s.turn];
export const perk = (s, p, id) => s.set.perks && p.pilot === id;
export const alive = s => s.players.filter(p => p.alive);

export function newGame(set = {}) { return { set: { ...DEFAULTS, ...set }, players: [], own: {}, phase: 'lobby', turn: 0, round: 1, seq: 0 }; }
export function cleanSettings(cur, x) { const o = { ...cur }; for (const k in LIMITS) if (LIMITS[k].includes(x[k])) o[k] = x[k]; for (const k of ['auctions', 'perks']) if (typeof x[k] === 'boolean') o[k] = x[k]; return o; }
export function addPlayer(s, { id, name, pilot, bot = false }) {
  if (s.phase !== 'lobby') return 'The game has already started.'; if (s.players.length >= 6) return 'This room is full.';
  const used = s.players.map(p => p.pilot); if (!PILOTS.some(p => p.id === pilot) || used.includes(pilot)) pilot = PILOTS.find(p => !used.includes(p.id)).id;
  s.players.push({ id, name: String(name || 'Captain').slice(0, 16), pilot, bot, cash: 0, pos: 0, stamps: [], alive: true, grounded: false }); return null;
}
export function start(s, rng) {
  const m = map(s), h = m.ix[m.start]; for (let i = s.players.length - 1; i > 0; i--) { const j = ri(rng, i + 1);[s.players[i], s.players[j]] = [s.players[j], s.players[i]]; }
  s.players.forEach(p => Object.assign(p, { cash: s.set.cash, pos: h, stamps: [], alive: true, grounded: false })); Object.assign(s, { own: {}, phase: 'roll', turn: 0, round: 1, extra: 0, lit: [], dice: null, routes: null, auction: null, trade: null, debt: null, winner: null });
}
// ---- numbers
export function regionOwned(s, r, pid) { return map(s).regions[r].nodes.filter(n => s.own[n]?.o === pid).length; }
export function ownsAll(s, r, pid) { return regionOwned(s, r, pid) === map(s).regions[r].nodes.length; }
// from round 9 the whole world gets dearer, so games always end
export const surge = s => Math.min(40, 1.1 ** Math.max(0, s.round - 8));
export function toll(s, i, level) {
  const m = map(s), n = m.nodes[i], o = s.own[i]; if (n.k === 'p') { const c = o ? m.nodes.filter(x => x.k === 'p' && s.own[x.i]?.o === o.o && !s.own[x.i].p).length : 1; return Math.round(PORT[Math.max(0, c - 1)] * surge(s) / 2) * 2; }
  const l = level ?? (o ? o.l : 0); let t = n.price * .14 * MULT[l] * surge(s);
  if (o) { if (!l && ownsAll(s, n.r, o.o)) t *= 2; const links = Math.min(3, n.adj.filter(a => s.own[a]?.o === o.o && !s.own[a].p).length); t *= 1 + links * .2; }
  return Math.max(4, Math.round(t / 2) * 2);
}
export const liftCost = (s, i, p) => Math.round(map(s).nodes[i].price * .5 * (perk(s, p, 'bram') ? .85 : 1));
export const pawnValue = (s, i) => Math.round(map(s).nodes[i].price / 2);
export const redeemCost = (s, i, p) => Math.round(pawnValue(s, i) * (perk(s, p, 'marrow') ? 1 : 1.1));
export const charterCost = (s, p) => perk(s, p, 'odalys') ? 30 : CHARTER;
export const mine = (s, pid) => Object.keys(s.own).filter(i => s.own[i].o === pid).map(Number);
export function worth(s, p) { return p.cash + mine(s, p.id).reduce((a, i) => a + (s.own[i].p ? pawnValue(s, i) : map(s).nodes[i].price) + s.own[i].l * Math.round((map(s).nodes[i].price || 0) * .5), 0); }
export function canLift(s, i, p) {
  const n = map(s).nodes[i], o = s.own[i]; if (n.k !== 'c' || !o || o.o !== p.id) return 'You do not own this.'; if (o.p) return 'Redeem it first.'; if (o.l >= 4) return 'Fully lit.';
  if (regionOwned(s, n.r, p.id) < 2) return `Own 2 in ${map(s).regions[n.r].name} to build.`; if (o.l === 3 && !ownsAll(s, n.r, p.id)) return `Own all of ${map(s).regions[n.r].name} for a Beacon.`;
  if (s.lit?.includes(i)) return 'One level per turn.'; if (p.cash < liftCost(s, i, p)) return 'Not enough lumens.'; return null;
}
// destinations exactly d legs away (or as far as the network goes)
export function reach(s, from, d) { const D = map(s).dist[from]; let k = d, r; do { r = D.flatMap((x, i) => x === k ? [i] : []); k--; } while (!r.length && k > 0); return r; }

export function apply(s, pid, a, rng = Math.random) {
  const ev = [], m = map(s), me = pl(s, pid), c = cur(s); const E = (t, o) => ev.push({ t, ...o }); const fail = e => ({ error: e, ev: [] });
  if (!me || !me.alive || s.phase === 'over' || s.phase === 'lobby') return fail('You cannot do that now.');
  const mineNow = c.id === pid, free = ['roll', 'end', 'debt'].includes(s.phase) && !s.trade;
  const pay = (p, n, to, why) => { // returns false when the player is now in debt
    if (n <= 0) return true; const q = to && pl(s, to); if (p.cash >= n) { p.cash -= n; if (q) q.cash += n; E('pay', { from: p.id, to: to || null, n, why }); return true; }
    s.debt = { n, to: to || null, why }; s.phase = 'debt'; E('debt', { p: p.id, n, to: to || null, why }); return false; };
  const gain = (p, n, why) => { p.cash += n; E('gain', { p: p.id, n, why }); };
  const travel = (p, path) => { p.pos = path[path.length - 1]; E('move', { p: p.id, path }); };
  const ground = p => { if (perk(s, p, 'veya')) E('note', { p: p.id, m: `${p.name} rides out the storm.` }); else { p.grounded = true; E('storm', { p: p.id }); } };
  const land = p => {
    s.phase = 'end'; const n = m.nodes[p.pos], o = s.own[p.pos];
    if (n.k === 'c' && !p.stamps.includes(n.r)) { p.stamps.push(n.r); E('stamp', { p: p.id, r: n.r }); if (p.stamps.length >= STAMPS) { p.stamps = []; gain(p, STAMP_PAY + (perk(s, p, 'quill') ? 30 : 0), 'Full passport'); } }
    if (n.k === 'c' || n.k === 'p') { if (!o) { s.phase = 'buy'; return; } if (o.o !== p.id && !o.p) { const t = Math.round(toll(s, p.pos) * (perk(s, p, 'nettle') ? .9 : 1)); pay(p, t, o.o, `Toll at ${n.name}`); } return; }
    if (n.k === 't') { const t = Math.max(60, Math.round(p.cash * .1)); perk(s, p, 'marrow') ? E('note', { p: p.id, m: `${p.name} knows the clerk here. No tax.` }) : pay(p, t, null, n.name); return; }
    if (n.k === 's') { ground(p); return; }
    const e = EVENTS[ri(rng, EVENTS.length)]; E('event', { p: p.id, m: e.t, k: e.k, n: e.n });
    if (e.k === 'cash') e.n > 0 ? gain(p, e.n, 'Event') : pay(p, -e.n, null, 'Event');
    else if (e.k === 'each') { const q = alive(s).filter(x => x !== p); if (e.n > 0) q.forEach(x => { const k = Math.min(e.n, Math.max(0, x.cash)); if (k) pay(x, k, p.id, 'Event'); }); else { const per = Math.min(-e.n, Math.floor(p.cash / q.length)); q.forEach(x => pay(p, per, x.id, 'Event')); } }
    else if (e.k === 'port') { const b = m.nodes.filter(x => x.k === 'p').sort((x, y) => m.dist[p.pos][x.i] - m.dist[p.pos][y.i])[0]; travel(p, m.path(p.pos, b.i)); land(p); }
    else if (e.k === 'storm') ground(p);
    else if (e.k === 'perLevel') { const l = mine(s, p.id).reduce((x, i) => x + s.own[i].l, 0); l ? pay(p, l * -e.n, null, 'Lamp inspection') : E('note', { p: p.id, m: 'Nothing lit, nothing owed.' }); }
    else if (e.k === 'perPlace') { const l = mine(s, p.id).length; l ? gain(p, l * e.n, 'Festival season') : E('note', { p: p.id, m: 'You own nowhere yet, so no crowds come.' }); }
    else if (e.k === 'jump') { const f = m.nodes.filter(x => x.price && !s.own[x.i]); const g = f.length ? f : m.nodes.filter(x => x.price); travel(p, m.path(p.pos, g[ri(rng, g.length)].i)); land(p); }
    else if (e.k === 'lift') { const f = mine(s, p.id).filter(i => m.nodes[i].k === 'c' && !s.own[i].p && s.own[i].l < 3); if (f.length) { const i = f[ri(rng, f.length)]; s.own[i].l++; E('lift', { p: p.id, i, l: s.own[i].l, free: true }); } else gain(p, 60, 'They pay you instead'); }
  };
  const give = (p, i, n, how) => { p.cash -= n; s.own[i] = { o: p.id, l: 0, p: false }; E('buy', { p: p.id, i, n, how }); if (m.nodes[i].k === 'c' && ownsAll(s, m.nodes[i].r, p.id)) E('region', { p: p.id, r: m.nodes[i].r }); };
  const closeAuction = () => { const A = s.auction; if (A.leader) { const w = pl(s, A.leader); give(w, A.i, A.bid, 'auction'); } else E('note', { m: `Nobody bids for ${m.nodes[A.i].name}.` }); s.auction = null; s.phase = 'end'; };
  const finish = why => { const r = alive(s).sort((x, y) => worth(s, y) - worth(s, x)); s.winner = r[0].id; s.phase = 'over'; E('over', { p: r[0].id, why }); };
  const next = () => {
    s.trade = null; s.debt = null; s.routes = null; s.lit = []; if (alive(s).length < 2) return finish('last captain flying');
    let k = s.turn; do { k++; if (k >= s.players.length) { k = 0; s.round++; } } while (!s.players[k].alive);
    if (s.set.rounds && s.round > s.set.rounds) { s.round = s.set.rounds; return finish('richest at the final bell'); }
    s.turn = k; s.phase = 'roll'; s.extra = 0; s.dice = null; E('turn', { p: s.players[k].id, round: s.round }); };
  const validTrade = t => { const A = pl(s, t.from), B = pl(s, t.to); return A?.alive && B?.alive && A.cash >= t.giveCash && B.cash >= t.getCash && t.give.every(i => s.own[i]?.o === A.id && !s.own[i].l) && t.get.every(i => s.own[i]?.o === B.id && !s.own[i].l); };
  const i = a.i;
  switch (a.t) {
    case 'roll': { if (!mineNow || s.phase !== 'roll' || s.trade) return fail('Not your roll.');
      if (c.grounded) { if (a.pay) { if (c.cash < STORM_FEE) return fail('Not enough lumens.'); c.grounded = false; pay(c, STORM_FEE, null, 'Storm pilot'); } else { c.grounded = false; E('note', { p: c.id, m: `${c.name} waits out the storm.` }); s.phase = 'end'; s.dice = null; break; } }
      const d = [1 + ri(rng, 6), 1 + ri(rng, 6)]; s.dice = d; s.double = d[0] === d[1]; const picked = [], routes = [];
      for (const k of [d[0], d[1], d[0] + d[1]]) { const f = reach(s, c.pos, k).filter(x => !picked.includes(x)); if (!f.length) continue; const x = f[ri(rng, f.length)]; picked.push(x); routes.push({ to: x, legs: m.dist[c.pos][x] }); }
      s.routes = routes; s.phase = 'route'; E('roll', { p: c.id, d }); break; }
    case 'go': { if (!mineNow || s.phase !== 'route') return fail('Not now.');
      if (!s.routes.some(r => r.to === a.to)) { const ok = [s.dice[0], s.dice[1], s.dice[0] + s.dice[1]].some(k => reach(s, c.pos, k).includes(a.to)); if (!ok) return fail('Out of range.'); const f = charterCost(s, c); if (c.cash < f) return fail('Not enough lumens for a charter.'); pay(c, f, null, 'Charter flight'); }
      s.routes = null; travel(c, m.path(c.pos, a.to)); land(c); break; }
    case 'buy': { if (!mineNow || s.phase !== 'buy') return fail('Not now.'); const n = m.nodes[c.pos]; if (c.cash < n.price) return fail('Not enough lumens.'); give(c, c.pos, n.price, 'buy'); s.phase = 'end'; break; }
    case 'pass': { if (!mineNow || s.phase !== 'buy') return fail('Not now.'); if (s.set.auctions) { s.auction = { i: c.pos, bid: 0, leader: null, active: alive(s).map(p => p.id) }; s.phase = 'auction'; E('auction', { i: c.pos }); } else s.phase = 'end'; break; }
    case 'bid': { const A = s.auction; if (!A || !A.active.includes(pid) || A.leader === pid) return fail('You cannot bid now.'); const n = Math.floor(a.n); if (!(n >= A.bid + 10) || n > me.cash) return fail('Bid too low, or more than you have.'); A.bid = n; A.leader = pid; E('bid', { p: pid, n }); if (A.active.length === 1) closeAuction(); break; }
    case 'drop': { const A = s.auction; if (!A || !A.active.includes(pid) || A.leader === pid) return fail('Not now.'); A.active = A.active.filter(x => x !== pid); E('drop', { p: pid }); if (!A.active.length || (A.active.length === 1 && A.leader)) closeAuction(); break; }
    case 'lift': { if (!mineNow || !free || s.phase === 'debt') return fail('Not now.'); const e = canLift(s, i, c); if (e) return fail(e); const n = liftCost(s, i, c); c.cash -= n; s.own[i].l++; s.lit.push(i); E('lift', { p: pid, i, l: s.own[i].l, n }); break; }
    case 'sell': { if (!mineNow || !free || s.own[i]?.o !== pid || !s.own[i].l) return fail('Not now.'); s.own[i].l--; const n = Math.round(m.nodes[i].price * .25); c.cash += n; E('sell', { p: pid, i, n, l: s.own[i].l }); break; }
    case 'pawn': { if (!mineNow || !free || s.own[i]?.o !== pid || s.own[i].p || s.own[i].l) return fail('Sell its levels first.'); s.own[i].p = true; const n = pawnValue(s, i); c.cash += n; E('pawn', { p: pid, i, n }); break; }
    case 'redeem': { if (!mineNow || !free || s.own[i]?.o !== pid || !s.own[i].p) return fail('Not now.'); const n = redeemCost(s, i, c); if (c.cash < n) return fail('Not enough lumens.'); c.cash -= n; s.own[i].p = false; E('redeem', { p: pid, i, n }); break; }
    case 'offer': { if (!mineNow || !free) return fail('Trade on your own turn.'); const g = x => [...new Set((x || []).map(Number))], q = x => Math.max(0, Math.floor(+x || 0)); const t = { from: pid, to: a.to, give: g(a.give), get: g(a.get), giveCash: q(a.giveCash), getCash: q(a.getCash) }; if (t.to === pid || !(t.give.length + t.get.length)) return fail('Add at least one place to the trade.'); if (!validTrade(t)) return fail('That trade is not possible. Lit places cannot be traded.'); s.trade = t; E('offer', { p: pid, to: t.to }); break; }
    case 'accept': { const t = s.trade; if (!t || t.to !== pid) return fail('No offer for you.'); s.trade = null; if (!validTrade(t)) return fail('That trade is no longer possible.'); const A = pl(s, t.from); A.cash += t.getCash - t.giveCash; me.cash += t.giveCash - t.getCash; t.give.forEach(x => s.own[x].o = pid); t.get.forEach(x => s.own[x].o = A.id); E('trade', { a: A.id, b: pid, give: t.give, get: t.get });
      const rs = new Set([...t.give, ...t.get].map(x => m.nodes[x].r).filter(r => r != null)); rs.forEach(r => [A, me].forEach(p => ownsAll(s, r, p.id) && E('region', { p: p.id, r }))); break; }
    case 'refuse': { if (!s.trade || ![s.trade.to, s.trade.from].includes(pid)) return fail('No offer.'); E('refused', { p: pid }); s.trade = null; break; }
    case 'settle': { if (!mineNow || s.phase !== 'debt' || s.trade) return fail('Not now.'); const d = s.debt; if (c.cash < d.n) return fail('Still short.'); s.debt = null; s.phase = 'end'; pay(c, d.n, d.to, d.why); break; }
    case 'fold': { if (!mineNow || s.phase !== 'debt') return fail('Not now.'); const d = s.debt, q = d.to && pl(s, d.to); mine(s, pid).forEach(x => { if (q) { c.cash += Math.round((m.nodes[x].price || 0) * .25) * s.own[x].l; s.own[x].l = 0; s.own[x].o = q.id; } else delete s.own[x]; }); if (q) q.cash += c.cash; c.cash = 0; c.alive = false; E('bust', { p: pid, to: q ? q.id : null }); next(); break; }
    case 'end': { if (!mineNow || s.phase !== 'end' || s.trade) return fail('Not now.'); if (s.double && !s.extra && !c.grounded && s.dice) { s.extra = 1; s.phase = 'roll'; s.dice = null; E('again', { p: pid }); } else next(); break; }
    default: return fail('Unknown move.');
  }
  s.seq++; return { ev };
}
// a player leaves for good: a bot flies on for them
export function replaceWithBot(s, pid) { const p = pl(s, pid); if (p) p.bot = true; }
// who must act right now
export function waiting(s) { if (s.phase === 'over' || s.phase === 'lobby') return []; if (s.trade) return [s.trade.to]; if (s.phase === 'auction') return s.auction.active.filter(x => x !== s.auction.leader); return [cur(s).id]; }
// rough animation length, so nobody acts before the ships land
export function animMs(ev) { let t = 0; for (const e of ev) t += e.t === 'move' ? moveMs(e.path.length - 1) + 300 : { roll: 1500, event: 2300, storm: 1100, region: 1600, lift: 700, buy: 800, turn: 500, bust: 1600, gain: 450, pay: 550 }[e.t] || 150; return t; }
export const moveMs = legs => 700 + Math.min(legs, 8) * 480;
