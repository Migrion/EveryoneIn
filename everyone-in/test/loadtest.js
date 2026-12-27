// Fills a room with pretend players and plays a quiz, to see how a server copes.
// node test/loadtest.js 500 http://localhost:3000 [HOST_PIN]
const WebSocket = require('ws');
const N = Number(process.argv[2]) || 300, base = (process.argv[3] || 'http://localhost:3000').replace(/^http/, 'ws').replace(/\/$/, ''), pin = process.argv[4] || '';
const open = () => new Promise((ok, no) => { const w = new WebSocket(base + '/ws'); w.on('open', () => ok(w)); w.on('error', no); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const host = await open(); let code, seq, online = 0, answered = 0, phase;
  host.on('message', d => { const m = JSON.parse(d); if (m.t === 'created') code = m.code; if (m.t === 's') { seq = m.pub.seq; phase = m.pub.phase; } if (m.t === 'live') { online = m.online; answered = m.answered || 0; } if (m.t === 'err') { console.log(m.text); process.exit(1); } });
  host.send(JSON.stringify({ t: 'create', title: 'Load test', pin })); while (!code) await sleep(50);
  const got = {}; let t0 = Date.now(), scored = 0;
  for (let i = 0; i < N; i += 50) await Promise.all([...Array(Math.min(50, N - i)).keys()].map(async j => {
    const w = await open(); w.send(JSON.stringify({ t: 'join', code, name: 'Player ' + (i + j) }));
    w.on('message', d => { const m = JSON.parse(d); if (m.t !== 's') return; const k = m.pub.phase; if (!k) return; (got[k] = got[k] || []).push(Date.now() - t0);
      if (k === 'question' && m.me.ans == null) setTimeout(() => w.send(JSON.stringify({ a: 'ans', v: 0 })), Math.random() * 3000);
      if (k === 'reveal' && m.me.pts > 0) scored++; });
  }));
  while (online < N) await sleep(100); console.log(`${N} joined in ${Date.now() - t0} ms`);
  t0 = Date.now(); host.send(JSON.stringify({ a: 'start', type: 'quiz', config: { secs: 20, items: [{ q: 'Test?', options: ['Yes', 'No'], correct: 0 }] } }));
  while (phase !== 'reveal') await sleep(20); await sleep(1500);
  console.log(`question reached the last of ${N} players after ${got.question.slice(0, N).sort((a, b) => a - b)[N - 1]} ms`);
  console.log(`players scored: ${scored} of ${N}`);
  t0 = Date.now(); got.podium = []; host.send(JSON.stringify({ a: 'next', seq })); await sleep(1500);
  console.log(`final scores reached ${got.podium.length} players, last after ${Math.max(...got.podium)} ms`);
  host.send(JSON.stringify({ a: 'close' })); await sleep(300); process.exit(0);
})();
