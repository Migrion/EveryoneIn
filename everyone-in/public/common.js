// Shared helpers. All names and text go in as text nodes, never as HTML.
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
  return e;
}
const $ = s => document.querySelector(s);
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false));
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const LET = ['A', 'B', 'C', 'D'];
const plural = (n, w, many) => `${n} ${n === 1 ? w : (many || w + 's')}`;

let toastT;
function toast(text, ms = 3500) {
  let t = $('#toast'); if (!t) document.body.append(t = h('div', { id: 'toast', role: 'status' }));
  t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
}

// Socket that reconnects by itself. onopen must send the "who am I" message each time.
function connect(onopen, onmsg) {
  let ws, tries = 0, dead = false, wait;
  const net = h('div', { id: 'net', role: 'status', hidden: true }, 'Connection lost. Reconnecting…'); document.body.append(net);
  function open() {
    clearTimeout(wait);
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => { tries = 0; net.hidden = true; onopen(); };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'closed') dead = true; onmsg(m); };
    ws.onclose = () => { if (dead) return; net.hidden = false; wait = setTimeout(open, Math.min(8000, 400 * 2 ** tries++) * (0.6 + Math.random() * 0.8)); };
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !dead && ws.readyState > 1) open(); });
  open();
  return { send: o => { if (ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; } };
}

// Countdown bar
function timeBar(left, dur) {
  const i = h('i'), end = performance.now() + left;
  const el = h('div', { class: 'time' }, i);
  (function tick() {
    const f = Math.max(0, (end - performance.now()) / dur); i.style.transform = `scaleX(${f})`;
    if (f > 0 && (el.isConnected || performance.now() < end - left + 500)) requestAnimationFrame(tick);
  })();
  return el;
}

const INKS = ['#2B1450', '#E23D50', '#F08C00', '#F2C400', '#23A46D', '#2389D7', '#8A4B2A', '#FFFFFF'];
const WIDTHS = [5, 11, 22, 48];
class Pad {
  constructor() { this.el = h('canvas', { class: 'pad', width: 1000, height: 750, 'aria-label': 'Drawing' }); this.g = this.el.getContext('2d'); this.g.lineCap = this.g.lineJoin = 'round'; this.ink = []; }
  all(list) { this.ink = list; this.g.clearRect(0, 0, 1000, 750); for (const s of list) this.stroke(s, 0); }
  add(s, isNew) {
    const last = this.ink[this.ink.length - 1];
    if (isNew || !last) { this.ink.push({ c: s.c, w: s.w, p: s.p.slice() }); this.stroke(this.ink[this.ink.length - 1], 0); }
    else { const from = Math.max(0, last.p.length - 2); last.p.push(...s.p); this.stroke(last, from); }
  }
  stroke(s, from) {
    const g = this.g, p = s.p; if (p.length < 2) return;
    g.strokeStyle = INKS[s.c]; g.lineWidth = WIDTHS[s.w]; g.beginPath(); g.moveTo(p[from], p[from + 1] * .75); g.lineTo(p[from] + .01, p[from + 1] * .75);
    for (let i = from + 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1] * .75);
    g.stroke();
  }
}

function cupBanner(g) {
  const clock = h('strong', {class:'cupClock'});
  if (g.left > 0) {
    const end = performance.now()+g.left;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((end-performance.now())/1000));
      clock.textContent = seconds+'s';
      clock.classList.toggle('urgent', seconds<=3);
      if (seconds) setTimeout(()=>{ if(clock.isConnected) tick(); },100);
    };
    tick();
  }
  return h('div',{class:'cupBanner'}, h('b',{},g.category),
    h('span',{},g.overtime ? 'Overtime '+(g.number-g.total) : 'Round '+g.number+'/'+g.total), h('strong',{},(g.double?'2× BONUS · ':'')+'+'+g.points),g.left>0 && clock);
}
function cupNext(g) {
  if (g.done) return 'Next up · Top 3';
  if (g.number >= g.total) return 'Overtime · '+g.nextCount+' choices';
  return 'Next round · '+g.nextCount+' choices';
}
function cupWinners(g) {
  if (!g.top.length) return h('h1',{},'Game over · No points this time');
  const bits = h('div',{class:'confetti','aria-hidden':'true'});
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for(let i=0;i<100;i++) bits.append(h('i',{class:'c'+i%4,style:
      'left:'+Math.random()*100+'%;--drift:'+(Math.random()*30-15)+'vw;animation-delay:'+Math.random()*1.8+'s;animation-duration:'+(2+Math.random()*2)+'s'}));
    setTimeout(()=>bits.remove(),6200);
  }
  return h('div',{class:'cupFinal'},bits,h('p',{},'IWAS HOST  /  FINAL SCORES'),
    h('h1',{},g.top[0].name+' wins!'),
    g.top.map((p,i)=>h('div',{class:'cupPlace medal'+i},h('b',{},['🥇','🥈','🥉'][i]),h('span',{},p.name),h('strong',{class:'num'},p.score))),
    h('small',{},'Ties go to the fastest safe pick.'));
}
