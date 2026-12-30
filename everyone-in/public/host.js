const app = $('#app');
let S = store.get('ei-host'), needPin = false, pub, x = {}, live = {}, roster = [], view = null, pad, locked = false, inRoom = false;
const net = connect(() => net.send(S ? { t: 'resume', code: S.code, token: S.token } : { t: 'hello' }), m => {
  if (m.t === 'noroom') { needPin = m.pin; const had = S; S = null; inRoom = false; store.del('ei-host'); setup(had && 'Your last room has closed. Open a new one.'); }
  else if (m.t === 'created') { S = { code: m.code, token: m.token }; store.set('ei-host', S); }
  else if (m.t === 'err') { const e = $('#err'); if (e) { e.textContent = m.text; e.hidden = false; } else toast(m.text); }
  else if (m.t === 'hostx') { x = m.x; locked = m.locked; const b = $('#lock'); if (b) b.textContent = locked ? 'Unlock room' : 'Lock room'; }
  else if (m.t === 's') { pub = m.pub; if (pub.type !== 'draw') pad = null; if (pub.type) view = null; shell(); main(); }
  else if (m.t === 'live') { live = m; patch(); }
  else if (m.t === 'roster') { roster = m.list; people(); }
  else if (m.t === 'ink') { if (!pad) pad = new Pad(); m.all ? pad.all(m.all) : pad.add(m.add, m.new); }
  else if (m.t === 'closed') { store.del('ei-host'); fill(app, h('div', { class: 'setup stack' }, h('h1', {}, 'Room closed'), h('button', { class: 'go', onclick: () => location.reload() }, 'Open a new room'))); }
});
const act = o => { if (!net.send(o)) toast('Still reconnecting. Try again in a moment.'); };

function setup(note) {
  const t = h('input', { id: 't', maxlength: 60, placeholder: 'Monday town hall' }), p = h('input', { id: 'p', type: 'password', autocomplete: 'off' });
  fill(app, h('form', { class: 'setup stack', onsubmit: e => { e.preventDefault(); $('#err').hidden = true; act({ t: 'create', title: t.value, pin: p.value }); } },
    h('h1', {}, 'Open a room'), note && h('p', {}, note), h('div', {}, h('label', { for: 't' }, 'Event name'), t), needPin && h('div', {}, h('label', { for: 'p' }, 'Host PIN'), p),
    h('p', { class: 'err', id: 'err', hidden: true }), h('button', { class: 'go' }, 'Open room')));
}

const link = () => `${location.origin}/${S.code}`;
async function copy(text, msg) { try { await navigator.clipboard.writeText(text); toast(msg); } catch { prompt('Copy this:', text); } }
function csv() {
  const q = s => { s = String(s); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const list = roster.slice().sort((a, b) => b[2] - a[2]), rows = [['Rank', 'Name', 'Score'], ...list.map(r => [list.findIndex(q => q[2] === r[2]) + 1, r[1], r[2]])];
  const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })), download: `scores-${S.code}.csv` }); a.click();
}
function shell() {
  if (inRoom) return; inRoom = true;
  fill(app, h('div', { class: 'host' }, h('aside', { class: 'side' },
    h('div', {}, h('p', { class: 'muted' }, pub.title), h('div', { class: 'code' }, S.code)),
    h('div', { class: 'stack', style: 'gap:8px' },
      h('button', { class: 'go', onclick: () => window.open('/screen/' + S.code, 'ei-screen', 'width=1280,height=720') }, 'Open screen to share'),
      h('button', { onclick: () => copy(`We're playing a game! Join here: ${link()}`, 'Copied. Paste it in the Zoom chat.') }, 'Copy invite for chat')),
    h('div', { class: 'row' }, h('b', { id: 'cnt', class: 'grow num' }), h('button', { id: 'lock', onclick: () => act({ a: 'lock', v: !locked }) }, locked ? 'Unlock room' : 'Lock room')),
    h('ul', { class: 'roster', id: 'roster' }),
    h('div', { class: 'row', style: 'gap:0' }, h('button', { class: 'quiet', onclick: csv }, 'Save scores'), h('button', { class: 'quiet', onclick: () => confirm('Set everyone’s score back to zero?') && act({ a: 'reset' }) }, 'Reset scores'), h('button', { class: 'quiet', onclick: () => confirm('Close the room for everyone? Scores will be gone unless you saved them.') && act({ a: 'close' }) }, 'Close room'))),
  h('main', { class: 'main', id: 'main' })));
  people();
}
function people() {
  const u = $('#roster'); if (!u) return;
  fill(u, roster.slice().sort((a, b) => b[2] - a[2]).map(([id, n, s, on]) => h('li', { class: on ? '' : 'off' }, h('span', { class: 'grow' }, n + (on ? '' : ' (away)')), h('span', { class: 'num' }, s || ''), h('button', { 'aria-label': `Remove ${n}`, onclick: () => confirm(`Remove ${n} from the room?`) && act({ a: 'kick', id }) }, 'Remove'))));
}
function patch() {
  const c = $('#cnt'); if (c) c.textContent = plural(live.online || 0, 'person', 'people') + ' here';
  const l = $('#l'); if (!l || !pub) return;
  l.textContent = pub.phase === 'collect' ? `${live.subs || 0} of ${live.online} sent in` : `${live.answered || 0} of ${pub.type === 'iwas' ? live.alive : live.online} ${pub.type === 'draw' ? 'got it' : 'answered'}`;
  const w = $('#wins'); if (w) fill(w, (live.winners || []).map((p, i) => h('div', { class: 'note' }, h('b', {}, `${i + 1}. ${p.name}`), p.line.map(([t, n]) => h('p', {}, `${t}: ${n}`)))));
}

const INFO = {
  iwas: ['Iwas Host', 'Three lives for the whole tournament. Dodge the host and chase the top three!', 'One round per line, with a | between 2 to 4 choices. The order is shuffled.'],
  quiz: ['Quiz', 'Timed questions. Faster right answers score more.', 'Leave a blank line between questions. Put a * in front of the right answer. Use 2 to 4 answers.'],
  poll: ['This or that', 'Two choices, one tap, and the room splits.', 'One pair per line, with a | between the two choices.'],
  bingo: ['People bingo', 'Find a real person who matches each square.', 'One square per line. Everyone gets a different mix.'],
  truths: ['Two truths and a lie', 'People write their own, then the room guesses.', ''],
  draw: ['Draw and guess', 'One person draws, everybody else races to guess.', 'One word or short phrase per line.'],
  picker: ['Pick someone', 'Choose a random person to speak next.', ''],
};
const PARSE = {
  iwas(t) { const items = [], bad = []; t.split('\n').forEach((l, i) => { if (!l.trim()) return; const p = l.split('|').map(s => s.trim()); p.length >= 2 && p.length <= 4 && p.every(Boolean) ? items.push(p) : bad.push(`Line ${i + 1} needs 2 to 4 choices with | between them.`); }); return { items, bad }; },
  quiz(t) {
    const items = [], bad = [];
    t.split(/\n\s*\n/).map(b => b.split('\n').map(s => s.trim()).filter(Boolean)).filter(b => b.length).forEach((b, k) => {
      const opts = b.slice(1), marks = opts.filter(o => o.startsWith('*')).length;
      if (opts.length < 2 || opts.length > 4) bad.push(`Question ${k + 1} needs 2 to 4 answers.`); else if (marks !== 1) bad.push(`Question ${k + 1} needs one answer marked with *.`);
      else items.push({ q: b[0], options: opts.map(o => o.replace(/^\*\s*/, '')), correct: opts.findIndex(o => o.startsWith('*')) });
    }); return { items, bad };
  },
  poll(t) { const items = [], bad = []; t.split('\n').forEach((l, i) => { if (!l.trim()) return; const p = l.split('|').map(s => s.trim()); p.length === 2 && p[0] && p[1] ? items.push({ a: p[0], b: p[1] }) : bad.push(`Line ${i + 1} needs two choices with | between them.`); }); return { items, bad }; },
  bingo: t => ({ items: t.split('\n').map(s => s.trim()).filter(Boolean), bad: [] }),
};
PARSE.draw = PARSE.bingo;
const UNIT = { iwas: ['round'], quiz: ['question'], poll: ['pair'], bingo: ['square'], draw: ['word'] };

function editor(type) {
  if (type === 'iwas') return iwasSetup();
  return setEditor(type);
}

function iwasSetup() {
  const menu = (id, options) => h('select', {id, style:'width:auto'}, options.map(([value,label]) => h('option',{value},label)));
  const theme = menu('theme', ['Mixed','Filipino','General'].map(t=>[t,t]));
  const count = menu('categoryCount', [5,10,15,20].map(n=>[n,n+' categories']));
  const order = menu('order', [['random','Shuffle on'],['fixed','Shuffle off']]);
  const sizing = menu('sizing', [['auto','By players left'],['fixed','Fixed · 4 → 3 → 2']]);
  const filters = [theme,count,order];
  let dirty = false, previous = [];
  filters.forEach(control => control.onchange = generate);
  function generate() {
    if (dirty && !confirm('Replace your edited categories with a new set?')) {
      filters.forEach((control,i) => control.value = previous[i]);
      return;
    }
    previous = filters.map(control => control.value);
    list.replaceChildren();
    cupDeck(theme.value,order.value==='random').slice(0,Number(count.value)).forEach(append);
    dirty = false;
  }
  const list = h('div', { class: 'stack' });
  const seconds = h('input', { type: 'number', min: 5, max: 60, value: 10, id: 'cupSecs', style:'width:90px' });
  const note = h('p', { role:'status', class:'muted' });
  const rows = () => Array.from(list.children, row => {
    const [name,...choices] = Array.from(row.querySelectorAll('input'), el => el.value.trim());
    return {name, choices};
  });
  const start = h('button', { class:'go', onclick: () => act({ a:'start', type:'iwas', config:{categories:rows(), theme:theme.value, randomize:order.value==="random", adaptive:sizing.value === "auto", secs:Number(seconds.value)} }) }, 'Start tournament');
  const add = h('button', { onclick: () => {
    const [line] = cupDeck(theme.value,order.value==='random',rows().map(r=>r.name));
    if (line) { append(line); dirty=true; }
  } }, '+ Category');
  function check() {
    const items = rows();
    const bad = items.findIndex(r => !r.name || !r.choices.every(Boolean) || new Set(r.choices.map(x=>x.toLowerCase())).size !== 4);
    start.disabled = bad >= 0 || !items.length || !seconds.value || !seconds.validity.valid;
    add.disabled = items.length >= 20;
    note.textContent = bad >= 0 ? 'Check category ' + (bad+1) + ' for blanks or repeated choices.' : !items.length ? 'Add a category.' : items.length + ' planned rounds · Round ' + items.length + ' scores double';
    Array.from(list.children).forEach((row,i) => row.querySelector('b').textContent = (i+1) + (i===items.length-1 ? ' · 2×' : ''));
  }
  function append(line) {
    const fields = line.split('|').map((v,i)=>h('input', { value:v.trim(), maxlength:i?50:32, 'aria-label': i?'Choice '+i:'Category name', oninput:()=>{dirty=true;check();} }));
    const row = h('div', {class:'cupRow'}, h('b'), fields[0], h('button',{onclick:()=>{ row.remove(); dirty=true; check(); }}, 'Remove'), h('div',{class:'cupFields'},fields.slice(1)));
    list.append(row); check();
  }
  seconds.oninput = check;
  generate();
  return [h('div',{class:'row'}, h('button',{onclick:()=>{view=null;main();}},'Back'), h('h1',{},'Iwas Host')),
    h('div',{class:'cupIntro'},h('h2',{},'♥ ♥ ♥  Three lives for the whole game'),h('p',{},'Match the host or miss a pick and lose a life. At zero lives you spectate until the final scores. Late arrivals watch until the next game.'),
    h('p',{},'New category every round. After the planned rounds, keep playing until three or fewer remain. Highest scores win. Fastest safe pick breaks a tie.')),
    h('div',{class:'row'},theme,count,order,h('button',{onclick:generate},'Generate new set')),
    h('div',{class:'row'},h('label',{for:'sizing'},'Choices'),sizing,h('label',{for:'cupSecs'},'Seconds per round'),seconds),
    h('p',{class:'muted'},'Automatic mode counts active players before each round. 10+ get four choices (100 pts), 5–9 get three (200 pts), and 1–4 get two (300 pts).'),
    note,start,
    h('details',{},h('summary',{style:'cursor:pointer;font-weight:800'},'Preview or edit categories'),h('div',{class:'stack'},list,add)),
    h('button',{class:'quiet',onclick:()=>fill($('#main'),singleSetup())},'Other modes · Everyone stays or classic elimination')];
}

function singleSetup() {
  const categories = {
    'Filipino dishes': ['Adobo', 'Sinigang', 'Kare-kare', 'Tinola'],
    'Merienda': ['Turon', 'Taho', 'Banana cue', 'Puto'],
    'Destinations': ['Baguio', 'Boracay', 'Palawan', 'Cebu'],
    'Colors': ['Red', 'Blue', 'Green', 'Yellow'],
    'Animals': ['Cat', 'Dog', 'Bird', 'Rabbit'],
    'Drinks': ['Water', 'Tea', 'Coffee', 'Juice'],
    'Custom': ['', '', '', '']
  };
  const fields = [1, 2, 3, 4].map(i => h('input', { type: 'text', maxlength: 50, placeholder: 'Choice ' + i, 'aria-label': 'Choice ' + i, oninput: check }));
  const values = () => fields.map(f => f.value.trim().replace(/\s+/g, ' '));
  const start = h('button', { class: 'go', onclick: () => act({ a: 'start', type: 'iwas', config: { keep: true, choices: values(), secs: Number(seconds.value) } }) }, 'Start Iwas Host');
  const note = h('p', { role: 'status', class: 'muted' });
  function check() {
    const v = values();
    start.disabled = !v.every(Boolean) || new Set(v.map(x => x.toLowerCase())).size !== 4;
    note.textContent = start.disabled ? 'Enter four different choices.' : 'Ready for 3 rounds · 4 → 3 → 2 choices';
  }
  const category = h('select', { id: 'category', onchange: load }, Object.keys(categories).map(k => h('option', {}, k)));
  function load() { fields.forEach((f, i) => f.value = categories[category.value][i]); check(); }
  const seconds = h('input', { id: 'seconds', type: 'number', min: 5, max: 60, value: 10 });
  load();
  return [h('div', { class: 'row' }, h('button', { onclick: () => { view = null; main(); } }, 'Back'), h('h1', {}, 'Iwas Host')),
    h('h2', {}, 'Everyone stays'), h('p', {}, 'Avoid the host’s pick for 100 points. That choice disappears next round. Matching or missing a pick earns zero points.'),
    h('div', {}, h('label', { for: 'category' }, 'Category'), category),
    h('div', { class: 'stack' }, fields), note,
    h('div', { class: 'row' }, h('label', { for: 'seconds' }, 'Seconds per round'), seconds, start),
    h('button', { class: 'quiet', onclick: () => fill(document.querySelector('#main'), setEditor('iwas')) }, 'Switch to player elimination')];
}

function setEditor(type) {
  const mine = store.get('ei-sets-' + type) || {}, [name, , help] = INFO[type];
  const all = () => ({ ...PACKS[type], ...mine });
  const sel = h('select', { id: 'set', onchange: () => { ta.value = all()[sel.value]; check(); } });
  const group = (label, keys) => keys.length ? h('optgroup', { label }, keys.map(k => h('option', { value: k }, k))) : null;
  const opts = v => {
    const ph = Object.keys(PINOY[type]).filter(k => !mine[k]);
    fill(sel, group('Pilipino', ph), group('General', Object.keys(PACKS[type]).filter(k => !mine[k] && !ph.includes(k))), group('Your sets', Object.keys(mine)));
    if (v) sel.value = v;
  };
  const ta = h('textarea', { id: 'ta', spellcheck: 'true', oninput: () => check() }), note = h('p', { role: 'status' }), go = h('button', { class: 'go', onclick: start }, `Start ${name.toLowerCase()}`);
  const num = (id, label, v, min, max) => h('div', {}, h('label', { for: id }, label), h('input', { id, type: 'number', value: v, min, max, style: 'width:130px' }));
  let res;
  function check() { res = PARSE[type](ta.value); const ok = !res.bad.length && res.items.length; go.disabled = !ok; note.className = res.bad.length ? 'err' : 'muted'; note.textContent = res.bad[0] || (res.items.length ? `${plural(res.items.length, UNIT[type][0])} ready` : 'Nothing here yet.'); }
  function start() { const v = id => $('#' + id) && Number($('#' + id).value); act({ a: 'start', type, config: { items: res.items, secs: v('secs'), rounds: v('rounds'), mins: v('mins'), size: v('size') } }); }
  opts(); ta.value = all()[sel.value]; check();
  return [h('div', { class: 'row' }, h('button', { onclick: () => { view = null; main(); } }, 'Back'), h('h1', {}, name)),
    h('div', { class: 'row', style: 'align-items:end' }, h('div', { class: 'grow' }, h('label', { for: 'set' }, 'Category'), sel),
      h('button', { onclick: () => { const n = (prompt('Name this set:', PACKS[type][sel.value] ? '' : sel.value) || '').trim(); if (!n) return; mine[n] = ta.value; store.set('ei-sets-' + type, mine); opts(n); toast('Saved in this browser.'); } }, 'Save as'),
      h('button', { onclick: () => { if (!mine[sel.value]) return toast('Starter sets can’t be deleted.'); if (confirm(`Delete “${sel.value}”?`)) { delete mine[sel.value]; store.set('ei-sets-' + type, mine); opts(); ta.value = all()[sel.value]; check(); } } }, 'Delete')),
    h('div', {}, h('label', { for: 'ta' }, 'Content'), h('p', { class: 'muted', style: 'margin-bottom:8px' }, help), ta), note,
    h('div', { class: 'row', style: 'align-items:end;gap:18px' },
      type === 'iwas' && num('secs', 'Seconds each', 10, 5, 60), type === 'quiz' && num('secs', 'Seconds each', 20, 5, 120), type === 'draw' && [num('rounds', 'Drawings', 5, 1, 30), num('secs', 'Seconds each', 75, 20, 180)],
      type === 'bingo' && [h('div', {}, h('label', { for: 'size' }, 'Card'), h('select', { id: 'size' }, h('option', { value: 4 }, '4 by 4'), h('option', { value: 3 }, '3 by 3 (quicker)'))), num('mins', 'Minutes', 8, 1, 60)], go)];
}

const topList = () => [h('h1', {}, 'Top 3'), pub.top.length ? h('div', { class: 'stack', style: 'gap:8px;max-width:520px' }, pub.top.map(p => h('div', { class: 'note row num', style: 'padding:12px 16px' }, h('b', {}, p.rank), h('b', { class: 'grow' }, p.name), h('span', {}, p.score)))) : h('p', {}, 'No scores yet.')];
function nextLabel() {
  const p = pub.phase, t = pub.type;
  if (pub.cup) return p === 'won' ? 'Choose another game' : p === 'choose' ? 'Reveal my pick' : pub.done ? 'Reveal top 3' : cupNext(pub);
  if (t === 'iwas' && pub.keep) return p === 'choose' ? 'Reveal my pick' : pub.options.length === 2 ? 'Show overall top 3' : 'Next round · ' + (pub.options.length - 1) + ' choices';
  if (t === 'iwas') return p === 'choose' ? 'Reveal my pick' : p === 'won' ? 'Show overall top 3' : pub.alive > 1 ? 'Next round' : 'Show the top 3';
  if (t === 'podium') return 'Choose another game'; if (t === 'picker') return 'Pick again'; if (t === 'bingo') return 'Finish and show scores';
  if (t === 'quiz') return p === 'question' ? 'Show the answer' : p === 'board' ? 'Next question' : x.last ? 'Show final scores' : 'Show the scores';
  if (t === 'poll') return p === 'vote' ? 'Show the split' : x.last ? 'Finish' : 'Next pair';
  if (t === 'truths') return p === 'collect' ? 'Start guessing' : p === 'ready' ? 'Show these to everyone' : p === 'guess' ? 'Reveal the lie' : x.left ? 'Next person' : 'Show final scores';
  return p === 'draw' ? 'End this drawing' : x.last ? 'Show final scores' : 'Next drawing';
}
function main() {
  const M = $('#main'); if (!M) return;
  if (!pub.type) {
    if (view) return fill(M, editor(view));
    return fill(M, h('h1', {}, 'Choose a game'), h('div', { class: 'games' }, Object.entries(INFO).map(([k, [n, d]]) => h('button', { onclick: () => { if (k === 'truths' || k === 'picker') act({ a: 'start', type: k }); else { view = k; main(); } } }, h('b', {}, n), h('span', {}, d)))),
      h('p', { class: 'muted' }, 'Scores carry on from game to game.'), h('div', {}, h('button', { onclick: () => act({ a: 'podium' }) }, 'Show overall scores')));
  }
  const seq = pub.seq, live1 = () => h('p', { id: 'l', class: 'num', style: 'font-weight:700' }), ans = (items, ok) => h('div', { class: 'answers' }, items.map((o, i) => h('div', { class: `c${i}${i !== ok ? ' dim' : ''}` }, o)));
  const timer = pub.left ? timeBar(pub.left, pub.dur) : null, B = [];
  if (pub.type === 'quiz') B.push(h('p', { class: 'muted num' }, `Question ${pub.i + 1} of ${pub.n}`), h('h2', {}, pub.q), ans(pub.options, x.correct), pub.phase === 'question' && [h('p', { class: 'muted' }, 'Only you can see the highlighted answer.'), live1()]);
  if (pub.type === 'poll') B.push(h('p', { class: 'muted num' }, `Pair ${pub.i + 1} of ${pub.n}`), h('h2', {}, `${pub.a} or ${pub.b}?`), pub.phase === 'vote' ? live1() : h('p', { class: 'num' }, `${pub.counts[0]} to ${pub.counts[1]}`));
  if (pub.type === 'bingo') B.push(h('h2', {}, 'Bingo is on'), h('p', {}, 'When someone wins, ask them to introduce a few people from their line.'), h('div', { class: 'stack', id: 'wins', style: 'gap:10px' }), h('p', { id: 'l', hidden: true }));
  if (pub.type === 'truths') B.push(pub.phase === 'collect' ? [h('h2', {}, 'Everyone is writing'), live1()] : [h('h2', {}, `From ${x.cur.name}`), ans(x.cur.items, x.cur.lie), pub.phase === 'ready' ? h('p', { class: 'muted' }, 'Only you can see this. The highlighted one is the lie.') : pub.phase === 'guess' && live1()]);
  if (pub.type === 'draw') { if (!pad) pad = new Pad(); pad.el.style.maxWidth = '460px'; B.push(h('p', { class: 'muted num' }, `Drawing ${pub.i + 1} of ${pub.n}`), h('h2', {}, `${pub.drawer} is drawing “${x.word}”`), pad.el, pub.phase === 'draw' && live1()); }
  if (pub.type === 'iwas') {
    if (pub.cup && pub.phase !== 'won') B.push(cupBanner(pub));
    else if (pub.keep && !pub.cup) B.push(h('p', { class: 'muted' }, 'Everyone stays · Round ' + (pub.i + 1) + ' of 3'));
    if (pub.phase === 'choose') {
      const btns = pub.options.map((o, i) => h('button', { class: `opt c${i}${x.pick === i ? ' sel' : ''}`, 'aria-pressed': String(x.pick === i), onclick: () => { act({ a: 'hostpick', v: i }); x.pick = i; btns.forEach((b, k) => { b.classList.toggle('sel', k === i); b.setAttribute('aria-pressed', String(k === i)); }); } }, o));
      B.push(h('h2', {}, `Round ${pub.i + 1}: choose your secret pick`), h('p', { class: 'muted' }, 'Players can’t see this. If you don’t choose, one is picked at random.'), h('div', { class: 'stack', style: 'gap:10px;max-width:520px' }, btns), live1());
    } else if (pub.phase === 'reveal') B.push(h('h2', {}, `You picked ${pub.options[pub.pick]}`), h('p', { class: 'num' }, pub.cup ? pub.alive + ' still in · ' + cupNext(pub) : pub.keep ? (pub.options.length === 2 ? 'Final round complete.' : 'This choice drops out. Everyone plays again.') : `${pub.out} out, ${pub.alive} still in.`));
    else B.push(pub.cup ? cupWinners(pub) : topList());
  }
  if (pub.type === 'picker') B.push(h('h1', {}, pub.name));
  if (pub.type === 'podium') B.push(topList(), pub.tied > 0 && h('p', { class: 'err' }, `${plural(pub.tied, 'more person has', 'more people have')} the same score as number 3. Play a tie-breaker before you give out that prize.`));
  const skip = (!pub.keep && pub.type === 'iwas' && pub.phase === 'reveal') ? 'Bring everyone back' : (pub.type === 'truths' && pub.phase === 'ready') ? 'Skip this one' : (pub.type === 'draw' && pub.phase === 'draw') ? 'Pick another artist' : null;
  fill(M, h('div', { class: 'row' }, h('b', { class: 'grow' }, (INFO[pub.type] || ['Scores'])[0]), pub.type !== 'podium' && h('button', { class: 'quiet', onclick: () => act({ a: 'end' }) }, 'Stop this game')), timer, B,
    h('div', { class: 'row' }, h('button', { class: 'go', id: 'next', onclick: () => act({ a: 'next', seq }) }, nextLabel()), skip && h('button', { onclick: () => act({ a: 'skip' }) }, skip), !pub.keep && pub.type === 'iwas' && pub.phase === 'reveal' && pub.alive > 1 && h('button', { onclick: () => act({ a: 'crown' }) }, 'End now, show the top 3')));
  patch();
}
