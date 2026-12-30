// Brass Meridian server: one Durable Object per room. The server owns the rules and the dice.
import { newGame, addPlayer, start, apply, waiting, pl, cleanSettings, replaceWithBot, animMs, PILOTS, alive } from '../shared/engine.js';
import { decide, autoplay } from '../shared/bot.js';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296, code = n => Array.from({ length: n }, () => ABC[Math.floor(rnd() * ABC.length)]).join('');
export default { async fetch(req, env) {
  const u = new URL(req.url); if (u.pathname === '/api/ping') return Response.json({ ok: true });
  if (u.pathname === '/api/new' && req.method === 'POST') { for (let i = 0; i < 5; i++) { const c = code(5), ok = await env.ROOMS.get(env.ROOMS.idFromName(c)).create(); if (ok) return Response.json({ code: c }); } return new Response('Try again', { status: 503 }); }
  const m = u.pathname.match(/^\/ws\/([A-Z0-9]{5})$/); if (m) { if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a websocket', { status: 426 }); const o = req.headers.get('Origin'); if (o && new URL(o).host !== u.host) return new Response('Forbidden', { status: 403 }); return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req); }
  return env.ASSETS.fetch(req); } };
import { DurableObject } from 'cloudflare:workers';
const DAY = 864e5;
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.blockConcurrencyWhile(async () => { this.d = await ctx.storage.get('d') || null; }); }
  async create() { if (this.d) return false; this.d = { s: newGame(), tok: {}, host: null, busy: 0, due: 0, n: 0 }; await this.save(); await this.ctx.storage.setAlarm(Date.now() + DAY); return true; }
  save() { return this.ctx.storage.put('d', this.d); }
  async fetch() { const p = new WebSocketPair(); this.ctx.acceptWebSocket(p[1]); return new Response(null, { status: 101, webSocket: p[0] }); }
  who(ws) { return ws.deserializeAttachment()?.id || null; }
  online(skip) { return [...new Set(this.ctx.getWebSockets().filter(w => w !== skip && w.readyState === 1).map(w => this.who(w)).filter(Boolean))]; }
  cast(ev = [], skip) { const on = this.online(skip), left = this.d.due ? Math.max(1, this.d.due - Date.now()) : 0; for (const w of this.ctx.getWebSockets()) if (w !== skip) try { w.send(JSON.stringify({ t: 'state', s: this.d.s, ev, you: this.who(w), host: this.d.host, online: on, left })); } catch { } }
  err(ws, m, fatal) { try { ws.send(JSON.stringify({ t: 'err', m, fatal })); if (fatal) ws.close(4000, 'bye'); } catch { } }
  // decide when the server must act next: a bot's move, a run-out clock, or room clean-up
  plan(skip) { const { s } = this.d, on = this.online(skip), now = Date.now(); this.d.due = 0; let at = now + DAY; if (s.phase !== 'lobby' && s.phase !== 'over' && on.length) { const w = waiting(s), base = Math.max(now, this.d.busy); if (w.some(id => pl(s, id).bot)) at = base + (s.phase === 'auction' ? 700 : 900); else if (w.length) { const off = w.every(id => !on.includes(id)), t = s.phase === 'auction' || s.trade ? 25 : s.set.timer; const sec = off ? 20 : t; if (sec) { at = base + sec * 1000; if (!off || t) this.d.due = at; } } } return this.ctx.storage.setAlarm(at); }
  async after(ev, skip) { this.d.busy = Math.max(Date.now(), this.d.busy) + animMs(ev); await this.plan(skip); await this.save(); this.cast(ev, skip); }
  async alarm() { const d = this.d; if (!d) return; const { s } = d, on = this.online(); if (!on.length) { if (Date.now() - (d.empty || 0) >= DAY - 6e4 || !d.empty) { if (!d.empty) { d.empty = Date.now(); await this.save(); await this.ctx.storage.setAlarm(Date.now() + DAY); return; } await this.ctx.storage.deleteAll(); this.d = null; } return; } d.empty = 0;
    const w = waiting(s); if (!w.length) return this.ctx.storage.setAlarm(Date.now() + DAY); const bot = w.find(id => pl(s, id).bot); if (!bot && d.due && Date.now() < d.due - 200) return this.ctx.storage.setAlarm(d.due); const id = bot || w[0], a = bot ? decide(s, id, rnd) : autoplay(s, id), r = apply(s, id, a, rnd); if (r.error) console.error('auto move', r.error, JSON.stringify(a)); await this.after(r.ev || []); }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4096) return; let m; try { m = JSON.parse(raw); } catch { return; } const d = this.d; if (m.t === 'ping') return; if (!d) return this.err(ws, 'No room with that code. It may have closed.', true); const { s } = d, id = this.who(ws), host = id && id === d.host;
    if (m.t === 'hello') { const k = String(m.token || '').slice(0, 64); if (k.length < 8) return this.err(ws, 'Could not join.', true); let pid = d.tok[k]; if (!pid || !pl(s, pid)) { if (s.phase !== 'lobby') return this.err(ws, 'That game has already started.', true); pid = 'u' + ++d.n; const e = addPlayer(s, { id: pid, name: String(m.name || '').trim() || 'Captain', pilot: String(m.pilot) }); if (e) return this.err(ws, e, true); d.tok[k] = pid; } else if (pl(s, pid).gone) return this.err(ws, 'You left this game.', true); ws.serializeAttachment({ id: pid }); d.empty = 0; if (!d.host || !pl(s, d.host) || pl(s, d.host).gone) d.host = pid; return this.after([]); }
    if (!id || !pl(s, id)) return; const lobby = s.phase === 'lobby';
    if (m.t === 'act' && m.a && typeof m.a === 'object') { if (s.phase !== 'auction' && Date.now() < d.busy - 2500) return this.err(ws, 'One moment, a craft is still in the air.'); const r = apply(s, id, m.a, rnd); if (r.error) return this.err(ws, r.error); return this.after(r.ev); }
    if (m.t === 'say') { const now = Date.now(), at = ws.deserializeAttachment(); if (now - (at.said || 0) < 700) return; ws.serializeAttachment({ ...at, said: now }); const p = pl(s, id), o = JSON.stringify({ t: 'say', name: p.name, color: PILOTS.find(x => x.id === p.pilot).color, m: String(m.m || '').slice(0, 140) }); for (const w of this.ctx.getWebSockets()) try { w.send(o); } catch { } return; }
    if (m.t === 'pilot' && lobby) { if (PILOTS.some(p => p.id === m.pilot) && !s.players.some(p => p.pilot === m.pilot)) pl(s, id).pilot = m.pilot; return this.after([]); }
    if (m.t === 'leave') return this.drop(id, ws);
    if (!host) return;
    if (m.t === 'set' && lobby) { s.set = cleanSettings(s.set, m.set || {}); return this.after([]); }
    if (m.t === 'bot' && lobby) { const N = ['Copper', 'Juniper', 'Moth', 'Sable', 'Tansy', 'Wick'].filter(n => !s.players.some(p => p.name === n)); const e = addPlayer(s, { id: 'b' + ++d.n, name: N[Math.floor(rnd() * N.length)], pilot: '', bot: true }); return e ? this.err(ws, e) : this.after([]); }
    if (m.t === 'kick' && lobby && m.id !== id) { for (const w of this.ctx.getWebSockets()) if (this.who(w) === m.id) this.err(w, 'The host removed you from the room.', true); s.players = s.players.filter(p => p.id !== m.id); return this.after([]); }
    if (m.t === 'start' && lobby) { if (s.players.length < 2) return this.err(ws, 'You need at least two captains.'); start(s, rnd); d.busy = Date.now() + 1500; return this.after([]); }
    if (m.t === 'rematch' && s.phase === 'over') { const keep = s.players.filter(p => !p.gone); d.s = newGame(s.set); keep.forEach(p => addPlayer(d.s, p)); d.busy = 0; return this.after([]); } }
  async drop(id, ws) { const { s } = this.d, p = pl(s, id); if (s.phase === 'lobby') s.players = s.players.filter(x => x.id !== id); else { replaceWithBot(s, id); p.gone = true; } if (this.d.host === id) this.d.host = s.players.find(x => !x.bot && x.id !== id && !x.gone)?.id || null; await this.after([], ws); }
  async webSocketClose(ws) { if (this.d) await this.after([], ws); } async webSocketError(ws) { if (this.d) await this.after([], ws); }
}
