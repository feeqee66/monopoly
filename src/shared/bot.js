import { map, pl, cur, toll, mine, canLift, liftCost, pawnValue, redeemCost, charterCost, reach, regionOwned, ownsAll, waiting, alive, STAMPS, STAMP_PAY } from './engine.js';
// how much a place is worth to a player
export function value(s, i, p) {
  const n = map(s).nodes[i]; if (n.k === 'p') return 200 + 45 * mine(s, p.id).filter(x => x !== i && map(s).nodes[x].k === 'p').length;
  const had = regionOwned(s, n.r, p.id) - (s.own[i]?.o === p.id ? 1 : 0), size = map(s).regions[n.r].nodes.length, links = n.adj.filter(a => s.own[a]?.o === p.id).length;
  return n.price * (1 + .28 * had + (had === size - 1 ? .5 : 0) + links * .06);
}
function score(s, i, p) {
  const n = map(s).nodes[i], o = s.own[i]; let v = 0;
  if (n.k === 's') v = p.pilot === 'veya' ? 0 : -90; else if (n.k === 't') v = -Math.max(60, p.cash * .1); else if (n.k === 'e') v = 12;
  else if (!o) v = p.cash - n.price > 60 ? value(s, i, p) * .4 : 5; else if (o.o !== p.id && !o.p) { v = -toll(s, i); if (-v > p.cash) v *= 2; }
  if (n.k === 'c' && !p.stamps.includes(n.r)) v += STAMP_PAY / STAMPS * (p.stamps.length === STAMPS - 1 ? 2 : .8); return v;
}
export function decide(s, pid, rng = Math.random) {
  const p = pl(s, pid), m = map(s), own = mine(s, pid);
  if (s.trade) { const t = s.trade, sum = (a, q) => a.reduce((x, i) => x + value(s, i, q) * (s.own[i].p ? .55 : 1), 0); let gain = sum(t.give, p) + t.giveCash, lose = sum(t.get, p) + t.getCash; for (const i of t.get) { const r = m.nodes[i].r; if (r != null && regionOwned(s, r, t.from) + t.get.filter(x => m.nodes[x].r === r).length === m.regions[r].nodes.length) lose += m.nodes[i].price * .5; } return gain > lose * 1.12 ? { t: 'accept' } : { t: 'refuse' }; }
  if (s.phase === 'auction') { const A = s.auction, lim = Math.min(p.cash - 40, value(s, A.i, p) * (.78 + ((A.i * 7 + s.players.indexOf(p) * 13) % 10) / 28)), step = lim - A.bid > 120 ? 40 : 10, n = A.bid + step; return n <= lim ? { t: 'bid', n } : { t: 'drop' }; }
  const reserve = 90 + Math.min(260, s.round * 12);
  if (s.phase === 'debt') { if (p.cash >= s.debt.n) return { t: 'settle' }; const un = own.filter(i => !s.own[i].l && !s.own[i].p).sort((a, b) => value(s, a, p) - value(s, b, p)), up = own.filter(i => s.own[i].l).sort((a, b) => s.own[a].l * m.nodes[a].price - s.own[b].l * m.nodes[b].price); const lone = un.filter(i => m.nodes[i].k === 'p' || regionOwned(s, m.nodes[i].r, pid) < 2); if (lone.length) return { t: 'pawn', i: lone[0] }; if (up.length) return { t: 'sell', i: up[0] }; if (un.length) return { t: 'pawn', i: un[0] }; return { t: 'fold' }; }
  const manage = () => {
    const l = own.filter(i => !canLift(s, i, p) && p.cash - liftCost(s, i, p) > reserve).sort((a, b) => (toll(s, b, s.own[b].l + 1) - toll(s, b)) / liftCost(s, b, p) - (toll(s, a, s.own[a].l + 1) - toll(s, a)) / liftCost(s, a, p)); if (l.length) return { t: 'lift', i: l[0] };
    const r = own.filter(i => s.own[i].p && p.cash - redeemCost(s, i, p) > reserve + 150); return r.length ? { t: 'redeem', i: r[0] } : null; };
  if (s.phase === 'roll') { const x = manage(); if (x) return x; if (p.grounded) return { t: 'roll', pay: p.cash > 260 }; return { t: 'roll' }; }
  if (s.phase === 'route') { const best = s.routes.map(r => [score(s, r.to, p), r.to]).sort((a, b) => b[0] - a[0])[0]; const fee = charterCost(s, p); if (p.cash > 420 + fee) { const all = [...new Set([s.dice[0], s.dice[1], s.dice[0] + s.dice[1]].flatMap(d => reach(s, p.pos, d)))].map(i => [score(s, i, p) - fee, i]).sort((a, b) => b[0] - a[0])[0]; if (all[0] > best[0] + 25) return { t: 'go', to: all[1] }; } return { t: 'go', to: best[1] }; }
  if (s.phase === 'buy') { const n = m.nodes[p.pos], left = p.cash - n.price; return left >= 0 && (left > reserve * .6 || (left > 20 && value(s, p.pos, p) > n.price * 1.4)) ? { t: 'buy' } : { t: 'pass' }; }
  if (s.phase === 'end') {
    const x = manage(); if (x) return x;
    if (s.botTried !== s.turn + ':' + s.round && rng() < .4) { s.botTried = s.turn + ':' + s.round; // ask for the one place that would finish a region
      for (const r of m.regions) { const miss = r.nodes.filter(i => s.own[i]?.o !== pid); if (miss.length !== 1 || r.nodes.length < 2) continue; const i = miss[0], o = s.own[i]; if (!o || o.l) continue; const q = pl(s, o.o); const cash = Math.round(m.nodes[i].price * 1.75 / 10) * 10; if (p.cash - cash > 80) return { t: 'offer', to: q.id, give: [], get: [i], giveCash: cash, getCash: 0 }; const swap = own.filter(k => !s.own[k].l && !s.own[k].p && m.nodes[k].r !== m.nodes[i].r && !(m.nodes[k].k === 'c' && ownsAll(s, m.nodes[k].r, pid))).sort((a, b) => value(s, b, q) - value(s, a, q))[0]; if (swap != null) { const c = Math.max(0, Math.min(p.cash - 80, Math.round((value(s, i, q) * 1.6 - value(s, swap, q)) / 10) * 10)); return { t: 'offer', to: q.id, give: [swap], get: [i], giveCash: c, getCash: 0 }; } } }
    return { t: 'end' }; }
}
// safe default when a human's clock runs out: play sensibly, but never offer trades for them
export function autoplay(s, pid) { const a = decide(s, pid, () => 1); return s.trade ? { t: 'refuse' } : s.phase === 'auction' ? { t: 'drop' } : s.phase === 'end' ? { t: 'end' } : s.phase === 'buy' ? { t: 'pass' } : a; }
