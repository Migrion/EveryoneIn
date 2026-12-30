// Everyone In: live icebreaker games for big video meetings.
// One Node process, everything in memory. Settings come from environment variables:
//   PORT         port to listen on (default 3000)
//   HOST_PIN     PIN needed to open a room (leave empty and anyone can host)
//   MAX_PLAYERS  most people allowed in one room (default 1000)
'use strict';
const http = require('http');
const { cupDeck } = require('./public/packs');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

const PORT = Number(process.env.PORT) || 3000;
const HOST_PIN = (process.env.HOST_PIN || '').trim();
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS) || 1000;
const MAX_ROOMS = 50;
const IDLE_MS = 6 * 60 * 60 * 1000;
const PUB = path.join(__dirname, 'public');

/* ---------- web pages ---------- */
const TYPES = { '.wav': 'audio/wav', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const files = new Map();
(function load(dir, base) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) load(full, base + f.name + '/');
    else files.set(base + f.name, { body: fs.readFileSync(full), type: TYPES[path.extname(f.name)] || 'application/octet-stream' });
  }
})(PUB, '/');

const server = http.createServer(async (req, res) => {
  const p = req.url.split('?')[0];
  if (p === '/healthz') { res.end('ok'); return; }
  const qr = p.match(/^\/qr\/([A-Z]{5})\.svg$/);
  if (qr) {
    const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0];
    const svg = await QRCode.toString(`${proto}://${req.headers.host}/${qr[1]}`, { type: 'svg', margin: 1, color: { dark: '#2B1450', light: '#FFFFFF' } }).catch(() => '');
    res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(svg); return;
  }
  let key = p;
  if (p === '/' || /^\/[A-Za-z]{5}$/.test(p)) key = '/play.html';
  if (p === '/host') key = '/host.html';           // must win over the 5-letter rule
  if (/^\/screen\/[A-Za-z]{5}$/.test(p)) key = '/screen.html';
  const f = files.get(key);
  if (!f) { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Page not found'); return; }
  res.writeHead(200, {
    'content-type': f.type, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
    'cache-control': key.startsWith('/fonts/') ? 'public, max-age=31536000' : 'no-cache',
  });
  res.end(f.body);
});

/* ---------- helpers ---------- */
const rooms = new Map();
const token = () => crypto.randomBytes(16).toString('hex');
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const send = (ws, str) => { if (ws && ws.readyState === 1) ws.send(str); };
const sendObj = (ws, o) => send(ws, JSON.stringify(o));
const clamp = (n, a, b, d) => { n = Number(n); return Number.isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : d; };
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (;;) { let c = ''; for (let i = 0; i < 5; i++) c += L[crypto.randomInt(L.length)]; if (!rooms.has(c)) return c; }
}
function oneAway(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

/* ---------- room ---------- */
class Room {
  constructor(title) {
    this.code = newCode(); this.hostToken = token(); this.title = title || 'Icebreakers';
    this.players = new Map(); this.byToken = new Map(); this.names = new Set(); this.banned = new Set();
    this.hosts = new Set(); this.screens = new Set();
    this.locked = false; this.game = null; this.seq = 0; this.touched = Date.now();
    this.timer = null; this.liveTimer = null; this.rosterDirty = true;
  }
  online() { let n = 0; for (const p of this.players.values()) if (p.ws) n++; return n; }
  ranks() {
    const list = [...this.players.values()].sort((a, b) => b.score - a.score);
    const m = new Map(); let r = 0, prev = null;
    list.forEach((p, i) => { if (p.score !== prev) { r = i + 1; prev = p.score; } m.set(p.id, r); });
    this.sorted = list; return m;
  }
  top(n) { const r = this.ranks(); return this.sorted.filter(p => p.score > 0).slice(0, n).map(p => ({ name: p.name, score: p.score, rank: r.get(p.id) })); }

  pub() {
    const g = this.game; const o = { code: this.code, title: this.title, seq: this.seq, type: g ? g.type : null };
    if (g) Object.assign(o, GAMES[g.type].pub(this, g));
    if (g && g.endsAt) { o.left = Math.max(0, g.endsAt - Date.now()); o.dur = g.dur; }
    return o;
  }
  me(p, ranks) {
    const g = this.game; const o = { id: p.id, name: p.name, score: p.score, rank: ranks.get(p.id), of: this.players.size };
    if (g && GAMES[g.type].me) Object.assign(o, GAMES[g.type].me(this, g, p) || {});
    return o;
  }
  hostExtra() { const g = this.game; return { t: 'hostx', locked: this.locked, x: g && GAMES[g.type].host ? GAMES[g.type].host(this, g) : {} }; }

  // Everyone gets the shared state (serialised once) plus their own small part.
  sync() {
    this.seq++; this.touched = Date.now();
    const pub = JSON.stringify(this.pub()), ranks = this.ranks();
    for (const p of this.players.values()) if (p.ws) send(p.ws, `{"t":"s","pub":${pub},"me":${JSON.stringify(this.me(p, ranks))}}`);
    const v = `{"t":"s","pub":${pub}}`, hx = JSON.stringify(this.hostExtra());
    for (const w of this.hosts) { send(w, hx); send(w, v); }
    for (const w of this.screens) send(w, v);
    this.live(true);
  }
  syncOne(p) { sendObj(p.ws, { t: 's', pub: this.pub(), me: this.me(p, this.ranks()) }); }
  // Counts and rosters go only to the host and the shared screen, at most 3 times a second.
  live(now) {
    if (now) { clearTimeout(this.liveTimer); this.liveTimer = null; this.sendLive(); return; }
    if (!this.liveTimer) this.liveTimer = setTimeout(() => { this.liveTimer = null; this.sendLive(); }, 330);
  }
  sendLive() {
    const g = this.game; const o = { t: 'live', online: this.online(), total: this.players.size };
    if (g && GAMES[g.type].live) Object.assign(o, GAMES[g.type].live(this, g));
    const s = JSON.stringify(o);
    for (const w of this.hosts) send(w, s);
    let screen = s;
    if (this.screens.size && g?.cup && g.phase !== 'won') {
      const lives = [0,0,0,0], eliminated = [];
      for (const p of this.players.values()) {
        const n = g.lives.get(p.id);
        if (n == null) continue; // spectators who joined after the start
        if (p.ws || n === 0) lives[n]++;
        if (g.phase === 'reveal' && n === 0 && g.result.has(p.id)) eliminated.push(p.name);
      }
      screen = JSON.stringify({ ...o, seq:this.seq, lives, eliminated });
    }
    for (const w of this.screens) send(w, screen);
    if (this.rosterDirty) { this.rosterDirty = false; this.sendRoster(); }
  }
  sendRoster(only) {
    const list = [...this.players.values()];
    const h = JSON.stringify({ t: 'roster', list: list.map(p => [p.id, p.name, p.score, p.ws ? 1 : 0]) });
    const s = JSON.stringify({ t: 'names', list: list.filter(p => p.ws).map(p => p.name) });
    if (only) { send(only, only.role === 'host' ? h : s); return; }
    for (const w of this.hosts) send(w, h);
    for (const w of this.screens) send(w, s);
  }
  toast(text) { const s = JSON.stringify({ t: 'toast', text }); for (const p of this.players.values()) send(p.ws, s); }
  setTimer(ms, fn) {
    this.clearTimer(); const g = this.game; g.dur = ms; g.endsAt = Date.now() + ms;
    // short grace so an answer sent on the last tick still counts over slow connections
    this.timer = setTimeout(() => { if (this.game === g) fn(); }, ms + 500);
  }
  clearTimer() { clearTimeout(this.timer); this.timer = null; if (this.game) { this.game.endsAt = 0; } }
  finish() { this.clearTimer(); this.game = { type: 'podium', phase: 'podium' }; this.rosterDirty = true; this.sync(); }
  close(reason) {
    this.clearTimer(); clearTimeout(this.liveTimer); rooms.delete(this.code);
    const s = JSON.stringify({ t: 'closed', text: reason });
    for (const w of [...this.hosts, ...this.screens, ...[...this.players.values()].map(p => p.ws)]) { send(w, s); if (w) w.close(); }
  }
}

/* ---------- games ----------
   pub: what everybody may see. me: one player's part. host: secrets for the host only.
   live: running counts. next: the host's main button. msg: a player's action. */
const timeScore = g => 500 + Math.round(500 * Math.max(0, Math.min(1, (g.endsAt - Date.now()) / g.dur)));

const GAMES = {
  // Iwas Host: match the host's secret choice, or choose nothing, and you're out.
  iwas: {
    init(r, g, c) {
      g.cup = Array.isArray(c.categories);
      g.keep = g.cup || c.keep === true;
      if (g.cup) {
        if (!c.categories.length || c.categories.length > 20) return 'Choose 1 to 20 categories.';
        g.adaptive = c.adaptive === true;
        g.categories = c.categories.map(row => ({
          name: clean(row?.name, 32),
          choices: Array.isArray(row?.choices) ? row.choices.map(v => clean(v, 50)) : []
        }));
        for (const { name, choices } of g.categories) {
          if (!name || choices.length !== 4 || !choices.every(Boolean) || new Set(choices.map(v => v.toLowerCase())).size !== 4)
            return 'Each category needs a name and four different choices.';
        }
        g.theme = ['Filipino','General'].includes(c.theme) ? c.theme : 'Mixed';
        g.randomize = c.randomize !== false;
        g.extra = [];
        g.planned = g.categories.length;
        const titles = new Set(), sets = new Set();
        for (const row of g.categories) {
          const title = row.name.toLowerCase();
          const key = GAMES.iwas.setKey(row.choices);
          if (titles.has(title) || sets.has(key)) return 'Use a different category and set of choices for each round.';
          titles.add(title); sets.add(key);
        }
        g.usedSets = sets;
        // Only the starting roster competes. Reconnecting players keep their ID and lives.
        g.lives = new Map([...r.players.values()].filter(p => p.ws).map(p => [p.id, 3]));
        if (!g.lives.size) return 'Wait for a player to connect first.';
        g.scores = new Map(); g.best = new Map();
      } else if (g.keep) {
        const choices = Array.isArray(c.choices) ? c.choices.map(x => clean(x, 50)) : [];
        if (choices.length !== 4 || !choices.every(Boolean) || new Set(choices.map(x => x.toLowerCase())).size !== 4)
          return 'Enter four different choices.';
        g.options = choices;
      } else {
        g.items = shuffle((Array.isArray(c.items) ? c.items : []).slice(0, 200).map(x => (Array.isArray(x) ? x : []).slice(0, 4).map(o => clean(o, 50))).filter(x => x.length >= 2 && x.every(Boolean)));
        if (!g.items.length) return 'Add at least one round first.';
      }
      if (!r.players.size) return 'Nobody has joined yet.';
      g.secs = clamp(c.secs, 5, 60, 10); g.i = -1; g.alive = new Set(r.players.keys()); g.gone = []; GAMES.iwas.ask(r, g);
    },
    ask(r, g) {
      g.i++;
      if (g.cup) {
        if (g.i >= g.planned) {
          if (!g.extra.length) {
            const firstPass = g.i === g.planned;
            const used = firstPass ? g.categories.map(row=>row.name) : [];
            g.extra = cupDeck(g.theme,g.randomize,used).map(line => {
              const [name,...choices] = line.split('|');
              return {name,choices};
            }).filter(row => !firstPass || !g.usedSets.has(GAMES.iwas.setKey(row.choices)));
            // After the full theme is exhausted, avoid repeating the last round.
            if (g.extra[0].name === g.current.name) g.extra.push(g.extra.shift());
          }
          g.current = g.extra.shift();
        } else g.current = g.categories[g.i];
        const n = g.adaptive ? GAMES.iwas.choiceCount(r,g) : 4 - g.i % 3;
        g.options = shuffle(g.current.choices).slice(0,n);
        g.double = g.i === g.planned - 1;
        g.points = (5 - n) * (g.double ? 200 : 100);
        g.started = Date.now();
        g.result = new Map();
      } else if (g.keep) {
        if (g.i) g.options = g.options.filter((_, i) => i !== g.pick);
      } else {
        if (g.i && g.i % g.items.length === 0) g.items = shuffle(g.items);
        g.options = g.items[g.i % g.items.length];
      }
      g.pick = null; g.picks = new Map(); g.at = new Map(); g.phase = 'choose';
      r.setTimer(g.secs * 1000, () => GAMES.iwas.reveal(r, g)); r.sync();
    },
    setKey(choices) { return JSON.stringify(choices.map(v=>v.toLowerCase()).sort()); },
    choiceCount(r,g) {
      const n = GAMES.iwas.remaining(r,g);
      return n >= 10 ? 4 : n >= 5 ? 3 : 2;
    },
    remaining: (r, g) => [...r.players.values()].filter(p => p.ws && g.lives.get(p.id) > 0).length,
    isIn: (g, p) => g.cup ? g.lives.get(p.id) > 0 : g.keep || g.alive.has(p.id) || (g.i === 0 && g.phase === 'choose'), // people may still join in round 1
    hostpick(r, g, v) { if (g.phase === 'choose' && Number.isInteger(v) && v >= 0 && v < g.options.length) g.pick = v; },
    reveal(r, g) {
      if (g.phase !== 'choose') return;
      r.clearTimer(); if (g.pick == null) g.pick = crypto.randomInt(g.options.length);
      if (g.cup) {
        g.counts = g.options.map(() => 0);
        for (const [id, player] of r.players) {
          const lives = g.lives.get(id) ?? 0;
          if (!lives) continue;
          const v = g.picks.get(id);
          if (v != null) g.counts[v]++;
          if (v == null || v === g.pick) {
            g.lives.set(id, lives - 1);
            g.result.set(id, v == null ? 'miss' : 'match');
          } else {
            g.result.set(id, 'safe');
            g.scores.set(id, (g.scores.get(id) || 0) + g.points);
            g.best.set(id, Math.min(g.best.get(id) ?? Infinity, g.at.get(id) - g.started));
            player.score += g.points;
          }
        }
        // Disconnected contestants retain their lives and can reconnect.
        const survivors = [...r.players.keys()].filter(id => g.lives.get(id) > 0).length;
        g.exhausted = survivors === 0;
        g.done = g.exhausted || (g.i + 1 >= g.planned && survivors <= 3);
        g.phase = 'reveal'; r.rosterDirty = true; r.sync();
        return;
      }
      if (g.keep) {
        g.counts = g.options.map(() => 0);
        for (const [id, v] of g.picks) {
          const player = r.players.get(id);
          if (!player) continue;
          g.counts[v]++;
          if (v !== g.pick) player.score += 100;
        }
        g.phase = 'reveal'; r.rosterDirty = true; r.sync();
        return;
      }
      if (g.i === 0) for (const id of g.picks.keys()) g.alive.add(id);
      for (const id of g.alive) if (!r.players.has(id)) g.alive.delete(id);
      g.counts = g.options.map(() => 0);
      for (const [id, v] of g.picks) if (g.alive.has(id)) g.counts[v]++;
      const safe = [...g.alive].filter(id => g.picks.has(id) && g.picks.get(id) !== g.pick);
      g.before = g.alive.size; g.saved = !safe.length; // nobody survived, so nobody is out
      if (safe.length) { for (const id of g.alive) if (!safe.includes(id)) g.gone.push({ id, i: g.i, at: g.at.get(id) || Infinity }); g.alive = new Set(safe); for (const id of safe) r.players.get(id).score += 100; }
      g.phase = 'reveal'; r.rosterDirty = true; r.sync();
    },
    next(r, g) {
      if (g.phase === 'choose') return GAMES.iwas.reveal(r, g);
      if (g.cup) {
        if (g.phase === 'won') { r.game = null; return r.sync(); }
        if (!g.done) return GAMES.iwas.ask(r, g);
        const entries = [...r.players.values()].filter(p => g.lives.has(p.id)).map(p => ({
          id: p.id, name: p.name, score: g.scores.get(p.id) || 0, best: g.best.get(p.id) ?? Infinity
        })).sort((a,b) => b.score - a.score || a.best - b.best || a.id - b.id);
        g.place = new Map(entries.map((p,i) => [p.id, i + 1]));
        g.top = entries.filter(p => p.score > 0).slice(0,3).map(({name,score},i) => ({name,score,rank:i+1}));
        g.phase = 'won'; return r.sync();
      }
      if (g.keep) return g.options.length > 2 ? GAMES.iwas.ask(r, g) : r.finish();
      if (g.phase === 'reveal') return g.alive.size > 1 ? GAMES.iwas.ask(r, g) : GAMES.iwas.crown(r, g);
      r.finish();
    },
    skip(r, g) { if (!g.keep && g.phase === 'reveal') { g.alive = new Set(r.players.keys()); g.gone = []; GAMES.iwas.ask(r, g); r.toast('Everyone is back in!'); } },
    crown(r, g) {
      if (g.keep || g.phase !== 'reveal') return;
      // Places: whoever lasted longest, and the faster final pick wins a tie. Nobody shares a place.
      const by = (a, b) => b.i - a.i || (a.at === b.at ? 0 : a.at - b.at);
      const list = [...[...g.alive].map(id => ({ id, i: Infinity, at: g.at.get(id) || Infinity })).sort((a, b) => a.at === b.at ? 0 : a.at - b.at), ...g.gone.sort(by)].filter(x => r.players.has(x.id));
      g.phase = 'won'; g.place = new Map(list.map((x, k) => [x.id, k + 1]));
      list.slice(0, 3).forEach((x, k) => { r.players.get(x.id).score += 1000 - 200 * k; });
      g.top = list.slice(0, 3).map((x, k) => ({ rank: k + 1, name: r.players.get(x.id).name, score: r.players.get(x.id).score }));
      r.rosterDirty = true; r.sync();
    },
    pub(r, g) {
      const o = { phase: g.phase, i: g.i, options: g.options, keep: g.keep, alive: g.keep ? r.players.size : g.alive.size };
      if (g.cup) {
        Object.assign(o, { cup: true, category: g.current.name, number: g.i + 1, overtime: g.i >= g.planned,
          total: g.planned, double: g.double, points: g.points, done: !!g.done, exhausted: !!g.exhausted, alive: GAMES.iwas.remaining(r,g) });
        if (g.phase === 'won') return { ...o, top: g.top };
        if (g.phase === 'reveal' && !g.done) o.nextCount = g.adaptive ? GAMES.iwas.choiceCount(r,g) : 4 - (g.i + 1) % 3;
      }
      if (g.keep && g.phase === 'reveal') return { ...o, pick: g.pick, counts: g.counts };
      if (g.phase === 'reveal') Object.assign(o, { pick: g.pick, counts: g.counts, out: g.before - g.alive.size, saved: g.saved });
      if (g.phase === 'won') o.top = g.top;
      return o;
    },
    me: (r, g, p) => ({ ...(g.cup ? { late: !g.lives.has(p.id), lives: g.lives.get(p.id) ?? 0, result: g.result.get(p.id), cupScore: g.scores.get(p.id) || 0 } : {}),
      in: GAMES.iwas.isIn(g, p), mine: g.picks.has(p.id) ? g.picks.get(p.id) : null, place: g.phase === 'won' ? g.place.get(p.id) : undefined }),
    host: (r, g) => ({ pick: g.pick }),
    live: (r, g) => ({ answered: g.picks.size, alive: g.cup ? GAMES.iwas.remaining(r,g) : g.keep || g.i === 0 && g.phase === 'choose' ? r.players.size : g.alive.size }),
    msg(r, g, p, m) {
      if (m.a !== 'pick' || g.phase !== 'choose' || !GAMES.iwas.isIn(g, p) || !Number.isInteger(m.v) || m.v < 0 || m.v >= g.options.length) return;
      if (g.picks.get(p.id) !== m.v) { g.picks.set(p.id, m.v); g.at.set(p.id, Date.now()); } r.syncOne(p); r.live();
    },
  },

  podium: { pub(r) {
    const top = r.top(3), last = top[2];
    // people beyond the list who have the same score as 5th place, so a prize isn't handed out unfairly
    return { phase: 'podium', top, tied: last ? r.sorted.slice(3).filter(p => p.score === last.score).length : 0 };
  }, next: r => { r.game = null; r.sync(); } },

  picker: {
    init: (r, g) => { g.used = new Set(); return GAMES.picker.next(r, g); },
    next(r, g) {
      let pool = [...r.players.values()].filter(p => p.ws);
      if (!pool.length) return 'Nobody has joined yet.';
      let fresh = pool.filter(p => !g.used.has(p.id));
      if (!fresh.length) { g.used.clear(); fresh = pool; }
      const p = fresh[crypto.randomInt(fresh.length)];
      g.used.add(p.id); g.phase = 'pick'; g.pick = p; g.reel = shuffle(pool).slice(0, 14).map(x => x.name); r.sync();
    },
    pub: (r, g) => ({ phase: 'pick', name: g.pick.name, reel: g.reel }),
    me: (r, g, p) => ({ picked: g.pick === p }),
  },

  quiz: {
    init(r, g, c) {
      g.items = (Array.isArray(c.items) ? c.items : []).slice(0, 100).map(q => ({
        q: clean(q.q, 200), options: (Array.isArray(q.options) ? q.options : []).slice(0, 4).map(o => clean(o, 90)), correct: Number(q.correct),
      })).filter(q => q.q && q.options.length >= 2 && q.options.every(Boolean) && q.correct >= 0 && q.correct < q.options.length);
      if (!g.items.length) return 'Add at least one question first.';
      g.secs = clamp(c.secs, 5, 120, 20); g.i = -1; GAMES.quiz.ask(r, g);
    },
    ask(r, g) { g.i++; g.phase = 'question'; g.answers = new Map(); r.setTimer(g.secs * 1000, () => GAMES.quiz.reveal(r, g)); r.sync(); },
    reveal(r, g) {
      if (g.phase !== 'question') return;
      r.clearTimer(); g.phase = 'reveal'; const c = g.items[g.i].correct;
      g.counts = g.items[g.i].options.map(() => 0);
      for (const [id, a] of g.answers) { g.counts[a.v]++; const p = r.players.get(id); if (p && a.v === c) p.score += a.pts; }
      r.rosterDirty = true; r.sync();
    },
    next(r, g) {
      if (g.phase === 'question') return GAMES.quiz.reveal(r, g);
      if (g.phase === 'reveal' && g.i < g.items.length - 1) { g.phase = 'board'; return r.sync(); }
      if (g.phase === 'board') return GAMES.quiz.ask(r, g);
      r.finish();
    },
    pub(r, g) {
      const q = g.items[g.i], o = { phase: g.phase, i: g.i, n: g.items.length, q: q.q, options: q.options };
      if (g.phase === 'reveal') { o.correct = q.correct; o.counts = g.counts; }
      if (g.phase === 'board') o.top = r.top(8);
      return o;
    },
    me(r, g, p) { const a = g.answers.get(p.id); return a ? { ans: a.v, pts: g.phase === 'question' ? null : (a.v === g.items[g.i].correct ? a.pts : 0) } : {}; },
    host: (r, g) => ({ correct: g.items[g.i].correct, last: g.i === g.items.length - 1 }),
    live: (r, g) => ({ answered: g.answers.size }),
    msg(r, g, p, m) {
      const v = Number(m.v);
      if (m.a !== 'ans' || g.phase !== 'question' || g.answers.has(p.id) || !Number.isInteger(v) || v < 0 || v >= g.items[g.i].options.length) return;
      g.answers.set(p.id, { v, pts: timeScore(g) }); r.syncOne(p);
      if (g.answers.size >= r.online()) GAMES.quiz.reveal(r, g); else r.live();
    },
  },

  poll: {
    init(r, g, c) {
      g.items = (Array.isArray(c.items) ? c.items : []).slice(0, 100).map(x => ({ a: clean(x.a, 90), b: clean(x.b, 90) })).filter(x => x.a && x.b);
      if (!g.items.length) return 'Add at least one pair first.';
      g.i = -1; GAMES.poll.ask(r, g);
    },
    ask(r, g) { g.i++; g.phase = 'vote'; g.votes = new Map(); r.sync(); },
    next(r, g) {
      if (g.phase === 'vote') { g.phase = 'reveal'; return r.sync(); }
      if (g.i < g.items.length - 1) return GAMES.poll.ask(r, g);
      r.clearTimer(); r.game = null; r.sync();
    },
    pub(r, g) {
      const o = { phase: g.phase, i: g.i, n: g.items.length, a: g.items[g.i].a, b: g.items[g.i].b };
      if (g.phase === 'reveal') { o.counts = [0, 0]; for (const v of g.votes.values()) o.counts[v]++; }
      return o;
    },
    me: (r, g, p) => ({ vote: g.votes.has(p.id) ? g.votes.get(p.id) : null }),
    host: (r, g) => ({ last: g.i === g.items.length - 1 }),
    live: (r, g) => ({ answered: g.votes.size }),
    msg(r, g, p, m) { if (m.a !== 'vote' || g.phase !== 'vote' || (m.v !== 0 && m.v !== 1)) return; g.votes.set(p.id, m.v); r.syncOne(p); r.live(); },
  },

  bingo: {
    init(r, g, c) {
      g.size = c.size === 3 ? 3 : 4; const need = g.size * g.size;
      g.prompts = [...new Set((Array.isArray(c.items) ? c.items : []).slice(0, 200).map(x => clean(x, 70)).filter(Boolean))];
      if (g.prompts.length < need) return `A ${g.size} by ${g.size} card needs at least ${need} squares. You have ${g.prompts.length}.`;
      g.cards = new Map(); g.winners = []; g.phase = 'play';
      if (c.mins) r.setTimer(clamp(c.mins, 1, 60, 8) * 60000, () => r.finish());
      r.sync();
    },
    card(g, p) {
      if (!g.cards.has(p.id)) g.cards.set(p.id, shuffle(g.prompts).slice(0, g.size * g.size).map(t => ({ t, id: 0, n: '' })));
      return g.cards.get(p.id);
    },
    // Everyone can be used once per card, or more often when the room is too small for that.
    limit: (r, g) => Math.max(1, Math.ceil(g.size * g.size / Math.max(1, r.players.size - 1))),
    lines(size) {
      const L = [], idx = [...Array(size).keys()];
      for (const i of idx) { L.push(idx.map(j => i * size + j)); L.push(idx.map(j => j * size + i)); }
      L.push(idx.map(i => i * size + i)); L.push(idx.map(i => i * size + size - 1 - i)); return L;
    },
    next: r => r.finish(),
    pub: (r, g) => ({ phase: 'play', size: g.size }),
    me: (r, g, p) => ({ card: GAMES.bingo.card(g, p).map(s => [s.t, s.n]), won: g.winners.findIndex(w => w.id === p.id) + 1 }),
    live: (r, g) => ({ winners: g.winners.slice(0, 12).map(w => ({ name: w.name, line: w.line })), won: g.winners.length }),
    msg(r, g, p, m) {
      const card = GAMES.bingo.card(g, p);
      if (m.a === 'find') {
        const q = norm(clean(m.q, 40)), out = [], lim = GAMES.bingo.limit(r, g);
        for (const o of r.players.values()) {
          if (o === p || (q && !norm(o.name).includes(q))) continue;
          if (card.filter(s => s.id === o.id).length >= lim) continue;
          out.push([o.id, o.name]); if (out.length >= 30) break;
        }
        return sendObj(p.ws, { t: 'found', q: m.q, list: out });
      }
      const sq = card[Number(m.i)]; if (!sq) return;
      const mine = g.winners.some(w => w.id === p.id);
      if (m.a === 'unmark' && !mine) { sq.id = 0; sq.n = ''; return r.syncOne(p); }
      if (m.a !== 'mark') return;
      const o = r.players.get(Number(m.id));
      if (!o || o === p || mine || card.filter(s => s !== sq && s.id === o.id).length >= GAMES.bingo.limit(r, g)) return;
      sq.id = o.id; sq.n = o.name;
      const line = GAMES.bingo.lines(g.size).find(l => l.every(k => card[k].id));
      if (line) {
        g.winners.push({ id: p.id, name: p.name, line: line.map(k => [card[k].t, card[k].n]) });
        p.score += Math.max(200, 1100 - 100 * g.winners.length); r.rosterDirty = true;
        if (g.winners.length <= 3) r.toast(`${p.name} has bingo!`);
      }
      r.syncOne(p); if (line) r.live();
    },
  },

  truths: {
    init(r, g) { g.phase = 'collect'; g.subs = new Map(); g.done = new Set(); g.count = 0; r.sync(); },
    pull(r, g) {
      const pool = [...g.subs.keys()].filter(id => !g.done.has(id) && r.players.has(id));
      const on = pool.filter(id => r.players.get(id).ws); const from = on.length ? on : pool;
      if (!from.length) { g.cur = null; return false; }
      const id = from[crypto.randomInt(from.length)]; g.done.add(id);
      g.cur = { id, name: r.players.get(id).name, ...g.subs.get(id) }; g.guesses = new Map(); return true;
    },
    ready(r, g) { if (GAMES.truths.pull(r, g)) { g.phase = 'ready'; r.sync(); } else if (g.count) r.finish(); else return 'Nobody has sent in their statements yet.'; },
    next(r, g) {
      if (g.phase === 'collect' || g.phase === 'reveal') return GAMES.truths.ready(r, g);
      if (g.phase === 'ready') { g.phase = 'guess'; g.count++; r.setTimer(30000, () => GAMES.truths.reveal(r, g)); return r.sync(); }
      GAMES.truths.reveal(r, g);
    },
    skip(r, g) { if (g.phase === 'ready') return GAMES.truths.ready(r, g); },
    reveal(r, g) {
      if (g.phase !== 'guess') return;
      r.clearTimer(); g.phase = 'reveal'; g.counts = [0, 0, 0]; let fooled = 0;
      for (const [id, v] of g.guesses) { g.counts[v]++; if (v === g.cur.lie) { const p = r.players.get(id); if (p) p.score += 500; } else fooled++; }
      const au = r.players.get(g.cur.id); if (au && g.guesses.size) au.score += Math.round(500 * fooled / g.guesses.size);
      r.rosterDirty = true; r.sync();
    },
    pub(r, g) {
      const o = { phase: g.phase };
      if (g.phase === 'guess' || g.phase === 'reveal') { o.name = g.cur.name; o.items = g.cur.items; }
      if (g.phase === 'reveal') { o.lie = g.cur.lie; o.counts = g.counts; }
      return o;
    },
    me(r, g, p) {
      const o = { sent: g.subs.has(p.id) };
      if (g.phase === 'guess' || g.phase === 'reveal') { o.author = g.cur.id === p.id; o.guess = g.guesses.has(p.id) ? g.guesses.get(p.id) : null; }
      return o;
    },
    host: (r, g) => g.phase === 'collect' ? {} : { cur: g.cur && { name: g.cur.name, items: g.cur.items, lie: g.cur.lie }, left: [...g.subs.keys()].filter(id => !g.done.has(id)).length },
    live: (r, g) => ({ subs: g.subs.size, answered: g.guesses ? g.guesses.size : 0 }),
    msg(r, g, p, m) {
      if (m.a === 'submit' && !g.done.has(p.id) && Array.isArray(m.items)) {
        const items = m.items.slice(0, 3).map(x => clean(x, 110)), lie = Number(m.lie);
        if (items.length !== 3 || !items.every(Boolean) || ![0, 1, 2].includes(lie)) return;
        g.subs.set(p.id, { items, lie }); r.syncOne(p); r.live();
      }
      if (m.a === 'guess' && g.phase === 'guess' && p.id !== g.cur.id && !g.guesses.has(p.id) && [0, 1, 2].includes(m.v)) {
        g.guesses.set(p.id, m.v); r.syncOne(p);
        if (g.guesses.size >= r.online() - (r.players.get(g.cur.id)?.ws ? 1 : 0)) GAMES.truths.reveal(r, g); else r.live();
      }
    },
  },

  draw: {
    init(r, g, c) {
      g.words = shuffle([...new Set((Array.isArray(c.items) ? c.items : []).slice(0, 300).map(x => clean(x, 40)).filter(x => norm(x)))]);
      if (!g.words.length) return 'Add at least one word first.';
      g.rounds = Math.min(clamp(c.rounds, 1, 30, 5), g.words.length); g.secs = clamp(c.secs, 20, 180, 75); g.i = -1; g.used = new Set();
      return GAMES.draw.round(r, g);
    },
    round(r, g, again) {
      const pool = [...r.players.values()].filter(p => p.ws); if (pool.length < 2) return 'Drawing needs at least two people in the room.';
      let fresh = pool.filter(p => !g.used.has(p.id)); if (!fresh.length) { g.used.clear(); fresh = pool; }
      const p = fresh[crypto.randomInt(fresh.length)]; g.used.add(p.id); if (!again) g.i++;
      g.word = g.words[g.i]; g.drawer = p; g.right = new Map(); g.ink = []; g.pts = 0; g.phase = 'draw';
      r.setTimer(g.secs * 1000, () => GAMES.draw.reveal(r, g)); r.sync();
    },
    reveal(r, g) {
      if (g.phase !== 'draw') return; r.clearTimer(); g.phase = 'reveal';
      for (const [id, pts] of g.right) { const p = r.players.get(id); if (p) p.score += pts; }
      const others = Math.max(1, r.online() - 1);
      if (g.right.size) g.drawer.score += 300 + Math.round(500 * Math.min(1, g.right.size / others));
      r.rosterDirty = true; r.sync();
    },
    next(r, g) { if (g.phase === 'draw') return GAMES.draw.reveal(r, g); if (g.i < g.rounds - 1) return GAMES.draw.round(r, g); r.finish(); },
    skip(r, g) { if (g.phase === 'draw') return GAMES.draw.round(r, g, true); },
    pub(r, g) {
      const o = { phase: g.phase, i: g.i, n: g.rounds, drawer: g.drawer.name, hint: g.word.replace(/[\p{L}\p{N}]/gu, '_') };
      if (g.phase === 'reveal') { o.word = g.word; o.right = g.right.size; }
      return o;
    },
    me: (r, g, p) => ({ drawing: p === g.drawer, word: p === g.drawer ? g.word : undefined, got: g.right.get(p.id) || 0 }),
    host: (r, g) => ({ word: g.word, last: g.i === g.rounds - 1 }),
    live: (r, g) => ({ answered: g.right.size, latest: [...g.right.keys()].slice(-6).map(id => r.players.get(id)?.name).filter(Boolean) }),
    cast(r, g, o) {
      const s = JSON.stringify(o);
      for (const p of r.players.values()) if (p !== g.drawer) send(p.ws, s);
      for (const w of r.hosts) send(w, s); for (const w of r.screens) send(w, s);
    },
    msg(r, g, p, m) {
      if (g.phase !== 'draw') return;
      if (p === g.drawer) {
        if (m.a === 'clear') { g.ink = []; g.pts = 0; GAMES.draw.cast(r, g, { t: 'ink', all: [] }); }
        if (m.a === 'undo') { const s = g.ink.pop(); if (s) g.pts -= s.p.length; GAMES.draw.cast(r, g, { t: 'ink', all: g.ink }); }
        if (m.a === 'ink' && Array.isArray(m.p) && m.p.length <= 400 && m.p.length % 2 === 0) {
          const pts = m.p.map(v => clamp(v, 0, 1000, 0)); g.pts += pts.length; if (g.pts > 40000) return;
          const st = { c: clamp(m.c, 0, 7, 0), w: clamp(m.w, 0, 3, 1), p: pts }, last = g.ink[g.ink.length - 1];
          if (m.new || !last) g.ink.push(st); else last.p.push(...pts);
          GAMES.draw.cast(r, g, { t: 'ink', add: st, new: !!m.new });
        }
        return;
      }
      if (m.a === 'guess' && !g.right.has(p.id)) {
        const a = norm(clean(m.v, 60)), b = norm(g.word); if (!a) return;
        if (a === b) {
          g.right.set(p.id, timeScore(g)); r.syncOne(p);
          if (g.right.size >= r.online() - (g.drawer.ws ? 1 : 0)) GAMES.draw.reveal(r, g); else r.live();
        } else sendObj(p.ws, { t: 'miss', close: b.length > 3 && oneAway(a, b) });
      }
    },
  },
};

/* ---------- connections ---------- */
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024, perMessageDeflate: false });

function hostAct(r, ws, m) {
  const g = r.game, err = t => sendObj(ws, { t: 'err', text: t }); let e;
  switch (m.a) {
    case 'start': {
      if (!Object.hasOwn(GAMES, m.type) || m.type === 'podium') return;
      const prev = r.game; const ng = { type: m.type };
      const oldEnd = prev && prev.endsAt; r.game = ng;
      e = GAMES[m.type].init(r, ng, m.config || {});
      if (e) { r.game = prev; if (prev) prev.endsAt = oldEnd; return err(e); }
      return;
    }
    // seq guards against a double click skipping a step
    case 'next': if (g && m.seq === r.seq) { e = GAMES[g.type].next(r, g); if (e) err(e); } return;
    case 'skip': if (g && GAMES[g.type].skip) { e = GAMES[g.type].skip(r, g); if (e) err(e); } return;
    case 'hostpick': if (g && g.type === 'iwas') { GAMES.iwas.hostpick(r, g, m.v); for (const w of r.hosts) sendObj(w, r.hostExtra()); } return;
    case 'crown': if (g && g.type === 'iwas') GAMES.iwas.crown(r, g); return;
    case 'end': if (g) { r.clearTimer(); r.game = null; r.sync(); } return;
    case 'podium': return r.finish();
    case 'reset': for (const p of r.players.values()) p.score = 0; r.rosterDirty = true; return r.sync();
    case 'lock': r.locked = !!m.v; for (const w of r.hosts) sendObj(w, r.hostExtra()); return;
    case 'kick': {
      const p = r.players.get(Number(m.id)); if (!p) return;
      r.players.delete(p.id); r.byToken.delete(p.token); r.names.delete(norm(p.name)); r.banned.add(p.token);
      const pw = p.ws; p.ws = null; sendObj(pw, { t: 'closed', text: 'The host removed you from this room.' }); if (pw) pw.close();
      r.rosterDirty = true;
      if (r.game && r.game.type === 'draw' && r.game.drawer === p) { const x = GAMES.draw.skip(r, r.game); if (x) { r.finish(); } return; }
      return r.live(true);
    }
    case 'close': return r.close('The host has ended this session. Thanks for playing!');
  }
}

function join(ws, m) {
  const r = rooms.get(String(m.code || '').toUpperCase());
  if (!r) return sendObj(ws, { t: 'nojoin', why: 'code', text: 'No room with that code. Check the link in the meeting chat.' });
  const tk = String(m.token || '');
  if (r.banned.has(tk)) return sendObj(ws, { t: 'nojoin', why: 'ban', text: 'The host removed you from this room.' });
  let p = r.byToken.get(tk);
  if (!p) {
    if (m.peek) return sendObj(ws, { t: 'room', title: r.title, code: r.code });
    const base = clean(m.name, 24); if (!norm(base)) return sendObj(ws, { t: 'nojoin', why: 'name', text: 'Type the name people know you by.' });
    if (r.locked) return sendObj(ws, { t: 'nojoin', why: 'lock', text: 'The host has locked this room.' });
    if (r.players.size >= MAX_PLAYERS) return sendObj(ws, { t: 'nojoin', why: 'full', text: 'This room is full.' });
    let name = base, k = 2; while (r.names.has(norm(name))) name = `${base} (${k++})`;
    r.names.add(norm(name));
    p = { id: r.nextId = (r.nextId || 0) + 1, token: token(), name, score: 0, ws: null };
    r.players.set(p.id, p); r.byToken.set(p.token, p);
  }
  if (p.ws && p.ws !== ws) { const old = p.ws; p.ws = null; sendObj(old, { t: 'closed', text: 'You opened the game in another tab.' }); old.close(); }
  p.ws = ws; ws.room = r; ws.role = 'player'; ws.player = p; r.touched = Date.now();
  sendObj(ws, { t: 'joined', token: p.token, code: r.code }); r.syncOne(p); sendInk(r, ws);
  r.rosterDirty = true; r.live();
}
function sendInk(r, ws) { if (r.game && r.game.type === 'draw') sendObj(ws, { t: 'ink', all: r.game.ink }); }
function watch(ws, r, role) {
  ws.room = r; ws.role = role; (role === 'host' ? r.hosts : r.screens).add(ws);
  if (role === 'host') sendObj(ws, r.hostExtra());
  sendObj(ws, { t: 's', pub: r.pub() }); r.sendRoster(ws); r.live(true); sendInk(r, ws);
}

wss.on('connection', ws => {
  ws.alive = true; ws.budget = 60; ws.stamp = Date.now(); ws.tries = 0;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', data => {
    const now = Date.now(); ws.budget = Math.min(60, ws.budget + (now - ws.stamp) * 0.03); ws.stamp = now;
    if (ws.budget < 1) return; ws.budget--;
    if (ws.role === 'player' && data.length > 8192) return;
    let m; try { m = JSON.parse(data); } catch { return; }
    if (!m || typeof m !== 'object') return;
    try {
      const r = ws.room;
      if (r) {
        if (!rooms.has(r.code)) return;
        if (ws.role === 'host') return hostAct(r, ws, m);
        if (ws.role === 'player' && ws.player.ws === ws && r.game && GAMES[r.game.type].msg) return GAMES[r.game.type].msg(r, r.game, ws.player, m);
        return;
      }
      if (m.t === 'join') return join(ws, m);
      if (m.t === 'screen') { const x = rooms.get(String(m.code || '').toUpperCase()); return x && x.screens.size < 30 ? watch(ws, x, 'screen') : sendObj(ws, { t: 'closed', text: 'This room is not open.' }); }
      if (m.t === 'resume') { const x = rooms.get(String(m.code || '')); return x && x.hostToken === m.token ? watch(ws, x, 'host') : sendObj(ws, { t: 'noroom', pin: !!HOST_PIN }); }
      if (m.t === 'hello') return sendObj(ws, { t: 'noroom', pin: !!HOST_PIN });
      if (m.t === 'create') {
        if (HOST_PIN && String(m.pin || '').trim() !== HOST_PIN) {
          if (ws.busy) return; ws.busy = true;
          return void setTimeout(() => { ws.busy = false; sendObj(ws, { t: 'err', text: 'That PIN is not right.' }); if (++ws.tries >= 5) ws.close(); }, 1000);
        }
        if (rooms.size >= MAX_ROOMS) return sendObj(ws, { t: 'err', text: 'Too many rooms are open. Close one and try again.' });
        const x = new Room(clean(m.title, 60)); rooms.set(x.code, x);
        sendObj(ws, { t: 'created', code: x.code, token: x.hostToken, max: MAX_PLAYERS }); return watch(ws, x, 'host');
      }
    } catch (e) { console.error('Message failed:', e); }
  });
  ws.on('close', () => {
    const r = ws.room; if (!r) return;
    r.hosts.delete(ws); r.screens.delete(ws);
    if (ws.player && ws.player.ws === ws) { ws.player.ws = null; r.rosterDirty = true; if (rooms.has(r.code)) r.live(); }
  });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 25000);
setInterval(() => { for (const r of rooms.values()) if (Date.now() - r.touched > IDLE_MS) r.close('This room closed because nothing happened for a while.'); }, 60000);

server.listen(PORT, () => {
  console.log(`Everyone In is running. Host page: http://localhost:${PORT}/host`);
  if (!HOST_PIN) console.log('Note: HOST_PIN is not set, so anyone with the address can open a room.');
});
