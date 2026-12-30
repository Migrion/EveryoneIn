const code = location.pathname.split('/')[2].toUpperCase(), stage = $('#stage'), join = location.origin + '/' + code;
let pub, live = {}, names = [], pad, reel;
$('#full').onclick = () => document.documentElement.requestFullscreen?.();
const net = connect(() => net.send({ t: 'screen', code }), m => {
  if (m.t === 's') { const was = pub; pub = m.pub; gameAudio.update(pub); if (!was || was.seq !== pub.seq) { if (pub.type !== 'draw') pad = null; draw(); } }
  else if (m.t === 'live') { live = m; head(); patch(); }
  else if (m.t === 'names') { names = m.list; if (pub && !pub.type) tiles(); }
  else if (m.t === 'ink') { if (!pad) pad = new Pad(); m.all ? pad.all(m.all) : pad.add(m.add, m.new); }
  else if (m.t === 'closed') { gameAudio.stop(); fill(stage, h('h1', {}, m.text)); }
});
function head() { if (pub) $('#title').textContent = pub.title; $('#count').textContent = pub && pub.type ? `${plural(live.online || 0, 'player')}. Join with code ${code}` : plural(live.online || 0, 'person', 'people') + ' here'; }
const bar = () => pub.left ? timeBar(pub.left, pub.dur) : null;
const board = t => h('ol', { class: 'lb' }, t.map(p => h('li', {}, h('span', { class: 'num' }, p.rank), h('span', {}, p.name), h('span', { class: 'num' }, p.score))));
const TH = ['1st', '2nd', '3rd', '4th', '5th'];
function final() {
  const t = pub.top; if (!t.length) return h('h1', {}, 'Good game, everyone');
  const firsts = t.filter(p => p.rank === 1).length;
  return [h('h1', {}, firsts > 1 ? 'It’s a tie at the top!' : `${t[0].name} wins!`),
    h('ol', { class: 'top5' }, t.map(p => h('li', { class: 'p' + p.rank }, h('b', {}, TH[p.rank - 1]), h('span', {}, p.name), h('span', { class: 'num' }, p.score)))),
    pub.tied > 0 && h('p', { class: 'muted', style: 'font-size:3vh;font-weight:700' }, `${plural(pub.tied, 'more person', 'more people')} tied with ${TH[t[2].rank - 1]} place`)];
}
const L = () => h('p', { id: 'l', class: 'muted num', style: 'font-size:3.2vh;font-weight:700' });
function survivalBoard() {
  return h('div',{class:'survival'}, ['3 lives','2 lives','Last life','Eliminated'].map((label,i) =>
    h('div',{class:'lifeCell life'+(3-i)},h('span',{'aria-hidden':'true'},i===3?'✕':'♥'.repeat(3-i)),
      h('b',{},label), h('strong',{id:'life'+(3-i),class:'num'},'–'))));
}
let pageTimer;
function patchSurvival() {
  if (!pub?.cup || live.seq !== pub.seq || !live.lives || !$('#life0')) return;
  live.lives.forEach((n,i)=>{ $('#life'+i).textContent=n; });
  const footer = $('#survivalStatus');
  footer.textContent = pub.phase==='choose' ? live.answered+' of '+live.alive+' have picked' : live.alive+' still in';
  const box = $('#knockouts');
  if (!box) return;
  const out = live.eliminated;
  const key = JSON.stringify(out);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  clearInterval(pageTimer);
  box.hidden = !out.length;
  if (!out.length) return;
  let page = 0;
  const size = out.some(n=>n.length>14) ? 2 : 4;
  const pages = Math.ceil(out.length/size);
  function announce() {
    const label = pages>1 ? ' · '+(page+1)+'/'+pages : '';
    fill(box,h('b',{},out.length+' out this round'+label),
      out.slice(page*size,(page+1)*size).map((name,i)=>h('span',{style:'animation-delay:'+i*90+'ms'},name)));
    page=(page+1)%pages;
  }
  announce();
  if (pages>1) pageTimer=setInterval(announce,3200);
}
function patch() {
  patchSurvival();
  const l = $('#l'); if (!l) return; const a = live.answered || 0;
  l.textContent = pub.type === 'iwas' ? `${a} of ${live.alive} have picked` : pub.phase === 'collect' ? `${live.subs || 0} of ${live.online} sent in` : pub.type === 'draw' ? plural(a, 'person', 'people') + ' got it' : `${a} of ${live.online} answered`;
  const w = $('#latest'); if (w) fill(w, (live.latest || []).map(n => h('p', {}, n)));
}
function tiles() {
  const box = $('#tiles'); if (!box) return; const n = names.length;
  if (!n) { box.style.cssText = ''; return fill(box, h('div', { class: 'tile empty' }, 'Your faces go here')); }
  const r = box.getBoundingClientRect(), max = Math.min(n, 240); let best = [1, 1, 0];
  for (let c = 1; c <= Math.min(max, 16); c++) { const rows = Math.ceil(max / c), s = Math.min(r.width / c / 3, r.height / rows); if (s > best[2]) best = [c, rows, s]; }
  const fs = Math.max(9, Math.min(best[2] * .42, r.width / best[0] / 7, 44));
  box.style.cssText = `grid-template-columns:repeat(${best[0]},minmax(0,1fr));grid-auto-rows:minmax(0,1fr);font-size:${fs}px`;
  const show = n > max ? names.slice(-(max - 1)) : names;
  fill(box, show.map(x => { let c = 0; for (const ch of x) c = (c * 31 + ch.codePointAt(0)) >>> 0; return h('div', { class: 'tile c' + c % 4 }, h('span', {}, x)); }), n > max && h('div', { class: 'tile', style: 'background:#fff' }, `+${n - max + 1} more`));
}
addEventListener('resize', () => pub && !pub.type && tiles());

function draw() {
  clearInterval(pageTimer); clearInterval(reel); head(); fill(stage, (V[pub.type] || V.lobby)()); patch(); if (!pub.type) tiles(); if (V.after) { V.after(); V.after = null; }
}
const V = {
  iwas() {
    const p = pub.phase;
    if (pub.cup && p === 'won') return cupWinners(pub);
    if (p === 'won') return final();
    const rev = p === 'reveal';
    if (pub.cup) return h('div',{class:'cupStage'},cupBanner(pub),survivalBoard(), h('h1',{class:'cupTitle'},rev ? 'Host’s pick · '+pub.options[pub.pick] : 'Avoid the host’s pick'),bar(),
      h('div',{class:'picks cupPicks'},pub.options.map((o,i)=>h('div',{class:'c'+i+(rev?(i===pub.pick?' caught':' safe'):' bounce')},
        h('span',{},o),rev && h('em',{},pub.counts[i]),rev && h('small',{},i===pub.pick?'−1 ♥':'+'+pub.points)))),
      rev && h('div',{id:'knockouts',class:'knockouts','aria-live':'polite',hidden:true}),
      h('div',{class:'survivalFooter'}, h('b',{id:'survivalStatus',class:'num'}),
        h('span',{},rev ? cupNext(pub) : 'Match the host or miss a pick · −1 ♥')));
    return [h('h1', {}, !rev ? 'Don’t pick what the host picks' : pub.keep ? 'Host picked ' + pub.options[pub.pick] : pub.saved ? 'Nobody got away, so everyone stays!' : pub.out ? `${plural(pub.out, 'person is', 'people are')} out!` : 'Everyone is safe!'), bar(),
      h('div', { class: 'picks' }, pub.options.map((o, i) => h('div', { class: `c${i}${rev && i !== pub.pick ? ' safe' : ''}` }, h('span', {}, o), rev && h('em', {}, pub.counts[i]), rev && h('small', {}, i === pub.pick ? 'Host’s pick' : 'Safe')))),
      pub.keep ? h('p', { class: 'num' }, 'Round ' + (pub.i + 1) + ' of 3 · Avoid the host for 100 points · Everyone stays') :
      rev ? h('p', { class: 'num', style: 'font-size:3.6vh;font-weight:800' }, `${pub.alive} still in`) : L()];
  },
  lobby: () => h('div', { class: 'lobby' }, h('div', { class: 'left' }, h('h1', {}, 'Come on in'), h('img', { src: `/qr/${code}.svg`, alt: 'QR code to join' }), h('div', { class: 'url' }, 'Tap the link in the chat, or go to ', location.host), h('div', { class: 'cc' }, code)), h('div', { class: 'tiles', id: 'tiles' })),
  podium: () => final(),
  picker() {
    const el = h('div', { class: 'pick' }, pub.name);
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches && pub.reel.length > 1) { let i = 0; el.textContent = pub.reel[0]; el.style.color = '#CFBDEB'; reel = setInterval(() => { if (++i >= 18) { clearInterval(reel); el.textContent = pub.name; el.style.color = ''; } else el.textContent = pub.reel[i % pub.reel.length]; }, 90); }
    return [h('h1', { style: 'text-align:center' }, 'You’re up'), el];
  },
  quiz() {
    if (pub.phase === 'board') return [h('h1', {}, `After question ${pub.i + 1} of ${pub.n}`), board(pub.top)];
    const rev = pub.phase === 'reveal';
    return [h('p', { class: 'muted num', style: 'font-weight:700' }, `Question ${pub.i + 1} of ${pub.n}`), h('h1', {}, pub.q), bar(),
      h('div', { class: 'og' }, pub.options.map((o, i) => h('div', { class: `o c${i}${rev && i !== pub.correct ? ' dim' : ''}` }, h('b', {}, LET[i]), h('span', {}, o), rev && h('em', {}, pub.counts[i])))), !rev && L()];
  },
  poll() {
    const rev = pub.phase === 'reveal', s = rev ? Math.max(1, pub.counts[0] + pub.counts[1]) : 1;
    const side = (t, i) => h('div', { class: 'c' + i }, h('span', {}, t), rev && h('em', {}, Math.round(100 * pub.counts[i] / s) + '%'));
    const a = side(pub.a, 0), b = side(pub.b, 1);
    if (rev) V.after = () => { a.offsetWidth; a.style.flexGrow = Math.max(.05, pub.counts[0] / s); b.style.flexGrow = Math.max(.05, pub.counts[1] / s); };
    return [h('h1', {}, 'Which one are you?'), h('div', { class: 'split' }, a, b), rev ? h('p', { class: 'muted num', style: 'font-size:3.2vh;font-weight:700' }, plural(pub.counts[0] + pub.counts[1], 'vote')) : L()];
  },
  bingo() {
    const w = h('ol', { class: 'lb', id: 'win' });
    const upd = () => { const x = $('#win'); if (x) { fill(x, (live.winners || []).slice(0, 7).map((p, i) => h('li', {}, h('span', { class: 'num' }, i + 1), h('span', {}, p.name)))); $('#wt').textContent = live.won ? plural(live.won, 'bingo') + ' so far' : 'Nobody has bingo yet'; requestAnimationFrame(() => setTimeout(upd, 400)); } };
    V.after = upd;
    return [h('h1', {}, 'Find a real person for every square'), h('p', { style: 'font-size:3.4vh' }, 'Ask in the chat or unmute. The first full line of names gets bingo.'), bar(), h('p', { id: 'wt', class: 'muted', style: 'font-size:3.2vh;font-weight:700' }), w];
  },
  truths() {
    if (pub.phase === 'collect') return [h('h1', {}, 'Two truths and a lie'), h('p', { style: 'font-size:3.8vh' }, 'On your own device, write three things about yourself. Mark the one that isn’t true.'), L()];
    if (pub.phase === 'ready') return h('h1', {}, 'Who’s next?');
    const rev = pub.phase === 'reveal';
    return [h('h1', {}, rev ? `${pub.name} was lying about this` : `Which one is ${pub.name}’s lie?`), bar(), h('div', { class: 'stack', style: 'gap:1.6vh' }, pub.items.map((t, i) => h('div', { class: `o c${i}${rev && i !== pub.lie ? ' dim' : ''}` }, h('span', {}, t), rev && h('em', {}, pub.counts[i])))), !rev && L()];
  },
  draw() {
    if (!pad) pad = new Pad(); const rev = pub.phase === 'reveal';
    return h('div', { class: 'drawrow' }, pad.el, h('div', { class: 'stack' }, h('p', { class: 'muted num' }, `Drawing ${pub.i + 1} of ${pub.n}`), h('h1', { style: 'font-size:min(5.4vh,3vw)' }, rev ? `It was “${pub.word}”` : `${pub.drawer} is drawing`), !rev && h('div', { class: 'hint' }, pub.hint), bar(), rev ? h('p', {}, plural(pub.right, 'person', 'people') + ' got it') : [L(), h('div', { id: 'latest', style: 'font-weight:700' })]));
  },
};
let idle; addEventListener('mousemove', () => { document.body.classList.add('moving'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('moving'), 1500); });
