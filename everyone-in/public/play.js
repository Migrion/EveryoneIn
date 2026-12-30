const app = $('#app'), dlg = $('#dlg');
let code = (location.pathname.slice(1) || '').toUpperCase();
let pub, me, last = '', roomTitle = '', pad, inkSeq = 0, draft = { items: ['', '', ''], lie: null }, over = false, pen = { c: 0, w: 1 }, sq = -1, foundFn;
const key = () => 'ei-player-' + code;

const net = connect(() => {
  if (over || !code) return;
  const t = store.get(key());
  net.send(t ? { t: 'join', code, token: t, name: store.get('ei-name') } : { t: 'join', code, peek: true });
}, m => {
  if (m.t === 'room') { roomTitle = m.title; code = m.code; if (!pub) joinView(); }
  else if (m.t === 'nojoin') { if (m.why === 'code') { store.del(key()); codeView(m.text); } else if (m.why === 'ban') endView(m.text); else joinView(m.text); }
  else if (m.t === 'joined') { store.set(key(), m.token); history.replaceState(null, '', '/' + m.code); }
  else if (m.t === 's') { pub = m.pub; me = m.me; gameAudio.update(pub,me); draw(); }
  else if (m.t === 'ink') { if (!pad) pad = new Pad(); m.all ? pad.all(m.all) : pad.add(m.add, m.new); }
  else if (m.t === 'toast') toast(m.text);
  else if (m.t === 'miss') toast(m.close ? 'So close! One letter off.' : 'Not that one. Guess again.', 1500);
  else if (m.t === 'found' && foundFn) foundFn(m);
  else if (m.t === 'closed') endView(m.text);
});
if (!code) codeView();

function codeView(err) {
  const i = h('input', { id: 'c', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABCDE' });
  fill(app, h('div', { class: 'hero' }, h('h1', {}, 'Join the game'), h('p', {}, 'Type the 5-letter code your host is showing.')),
    h('form', { class: 'stack', onsubmit: e => { e.preventDefault(); code = i.value.trim().toUpperCase(); if (code.length === 5) net.send({ t: 'join', code, peek: true }); } },
      h('div', {}, h('label', { for: 'c' }, 'Room code'), i), err && h('p', { class: 'err' }, err), h('button', { class: 'go' }, 'Find the room')),
    h('p', { class: 'muted' }, 'Running a meeting? ', h('a', { href: '/host' }, 'Open the host page')));
}
function joinView(err) {
  const i = h('input', { id: 'n', maxlength: 24, autocomplete: 'name', value: store.get('ei-name') || '' });
  fill(app, h('div', { class: 'hero' }, h('h1', {}, roomTitle || 'Join the game'), h('p', {}, 'Use the same name as in the meeting so people can find you.')),
    h('form', { class: 'stack', onsubmit: e => { e.preventDefault(); store.set('ei-name', i.value.trim()); net.send({ t: 'join', code, name: i.value }); } },
      h('div', {}, h('label', { for: 'n' }, 'Your name'), i), err && h('p', { class: 'err' }, err), h('button', { class: 'go' }, 'Join')));
  i.focus();
}
function endView(text) { gameAudio.stop(); over = true; dlg.close(); fill(app, h('div', { class: 'hero' }, h('h1', {}, 'That’s it'), h('p', {}, text)), h('button', { onclick: () => location.reload() }, 'Join again')); }

const act = o => { if (!net.send(o)) toast('Still reconnecting. Try again in a moment.'); };
const scoreNote = () => h('p', { class: 'muted num' }, `Your score is ${me.score}. You are number ${me.rank} of ${me.of}.`);
const wait = t => h('p', { class: 'muted' }, t);

function draw() {
  const { left, seq, ...rest } = pub, k = JSON.stringify([rest, me, pub.phase === 'question' || pub.phase === 'choose' ? pub.i : 0]);
  if (k === last) return; last = k;
  if (pub.type !== 'bingo') dlg.close();
  if (pub.type !== 'draw') pad = null;
  if (pub.type !== 'truths') draft = { items: ['', '', ''], lie: null };
  const bar = h('div', { class: 'bar' }, h('span', {}, me.name), h('span', { class: 'num' }, plural(pub.cup ? me.cupScore : me.score, 'point')));
  if (pub.cup) bar.append(gameAudio.button);
  fill(app, bar, (VIEW[pub.type] || VIEW.lobby)());
}
const timer = () => pub.left ? timeBar(pub.left, pub.dur) : null;

const VIEW = {
  iwas() {
    const p = pub.phase;
    if (pub.cup) {
      if (p === 'won') return [h('h2', {}, me.cupScore && me.place <= 3 ? 'You finished #' + me.place + '!' : 'Your total · ' + me.cupScore + ' points'), cupWinners(pub)];
      const banner = cupBanner(pub);
      const hearts = h('div', {class:'hearts', 'aria-label':me.lives+' lives'}, '♥'.repeat(me.lives)+'♡'.repeat(3-me.lives), h('small',{},me.lives===1?' Last life!':' '+me.lives+' lives'));
      const status = me.late ? 'Spectating' : 'Out for this game';
      const back = me.late ? 'Join the next game to play.' : 'Your score is locked in. Watch through the final results!';
      if (p === 'reveal') return [banner, hearts, h('div',{class:'hero bounce'},
        h('h1',{},me.result==='safe' ? '+'+pub.points+' points!' : me.result==='match' ? 'Matched the host! −1 ♥' : me.result==='miss' ? 'Time’s up! −1 ♥' : 'Watching this round'),
        h('p',{},'Host’s pick · '+pub.options[pub.pick]),
        h('p',{},me.in ? cupNext(pub) : status+'. '+back))];
      return [banner, hearts, timer(), h('h2',{},me.in?'Avoid the host’s pick':status),
        !me.in && wait(back), h('div',{class:'stack'},pub.options.map((o,i)=>h('button',{
          disabled:!me.in, class:'opt c'+i+(me.mine===i?' sel':''), 'aria-pressed':String(me.mine===i),
          onclick:()=>{ gameAudio.pop(); act({a:'pick',v:i}); } },o))),
        wait(!me.in?'Watch for the host’s pick.':me.mine==null?'Miss a pick or match the host and lose one life.':'Pick saved. You can change it until the reveal.')];
    }
    if (p === 'won') return h('div', { class: 'hero' }, h('h1', {}, me.place === 1 ? 'You won!' : me.place <= 5 ? `Top 3! You’re number ${me.place}` : `${pub.top[0].name} wins`), h('p', {}, me.place <= 3 ? `+${1200 - 200 * me.place} points. Unmute and take a bow.` : me.place ? `You finished number ${me.place}. Good game!` : 'Good game!'));
    if (p === 'reveal') {
      if (pub.keep) return h('div', { class: 'hero' },
        h('h1', {}, me.mine == null ? 'No pick · 0 points' : me.mine === pub.pick ? 'Same pick · 0 points' : '+100 points!'),
        h('p', {}, 'The host picked ' + pub.options[pub.pick] + '.'),
        h('p', {}, pub.options.length === 2 ? 'Final round complete!' : 'You’re still in! Next round has ' + (pub.options.length - 1) + ' choices.'));
      const t = me.in ? (pub.saved ? 'Nobody got away, so everyone stays' : 'You’re safe!') : me.mine === pub.pick ? 'Same as the host. You’re out!' : me.mine == null && pub.i === 0 ? 'No pick, so you’re out' : 'You’re out';
      return [h('div', { class: 'hero' }, h('h1', {}, t), h('p', {}, `The host picked ${pub.options[pub.pick]}. ${plural(pub.alive, 'person', 'people')} still in.`)), !me.in && wait('Stay close. The host can bring everyone back.')];
    }
    if (!me.in) return [timer(), h('h2', {}, 'You’re out for now'), wait('Watch the shared screen and cheer someone on. The host can bring everyone back.')];
    return [timer(), pub.keep && h('p', {}, 'Round ' + (pub.i + 1) + ' of 3 · Everyone stays · 100 points for a different pick'), h('h2', {}, 'Don’t pick what the host picks'), h('div', { class: 'stack', style: 'gap:10px' }, pub.options.map((o, i) =>
      h('button', { class: `opt c${i}${me.mine === i ? ' sel' : ''}${me.mine != null && me.mine !== i ? ' dim' : ''}`, 'aria-pressed': String(me.mine === i), onclick: () => act({ a: 'pick', v: i }) }, h('span', {}, o)))),
      wait(me.mine == null ? 'No pick means you’re out.' : 'You can switch until time runs out.')];
  },
  lobby: () => [h('div', { class: 'hero' }, h('h1', {}, 'You’re in'), h('p', {}, 'Keep this page open and watch the shared screen in the meeting. The game will show up here.')), me.score > 0 && scoreNote()],
  podium: () => [h('div', { class: 'hero' }, h('h1', {}, me.score > 0 ? (me.rank <= 3 ? `Top 5! You’re number ${me.rank}` : `You finished number ${me.rank}`) : 'Good game'), h('p', { class: 'num' }, `${plural(me.score, 'point')} in a room of ${me.of}.`)), wait('Stay here for the next game.')],
  picker: () => h('div', { class: 'hero' }, h('h1', {}, me.picked ? 'It’s you!' : pub.name), h('p', {}, me.picked ? 'Unmute and say hello.' : 'was picked. Give them a wave.')),
  quiz() {
    if (pub.phase === 'board') return [h('div', { class: 'hero' }, h('h1', {}, `You’re number ${me.rank}`), h('p', { class: 'num' }, `${plural(me.score, 'point')}. Next question soon.`))];
    const rev = pub.phase === 'reveal', done = me.ans != null;
    return [timer(), h('h2', {}, pub.q), h('div', { class: 'stack', style: 'gap:10px' }, pub.options.map((o, i) =>
      h('button', { class: `opt c${i}${me.ans === i ? ' sel' : ''}${(rev ? i !== pub.correct : done && me.ans !== i) ? ' dim' : ''}`, disabled: rev || done, onclick: () => act({ a: 'ans', v: i }) }, h('b', {}, LET[i]), h('span', {}, o)))),
    rev ? h('div', { class: 'note' }, h('h2', {}, !done ? 'No answer this time' : me.pts ? `Correct! +${me.pts}` : 'Not this one'), scoreNote()) : done ? wait('Answer locked in.') : wait('Faster answers score more.')];
  },
  poll() {
    const rev = pub.phase === 'reveal', opt = (t, v) => h('button', { class: `opt c${v}${me.vote === v ? ' sel' : ''}${me.vote != null && me.vote !== v ? ' dim' : ''}`, disabled: rev, 'aria-pressed': String(me.vote === v), onclick: () => act({ a: 'vote', v }) }, h('span', {}, t));
    const sum = rev ? pub.counts[0] + pub.counts[1] : 0;
    return [h('h2', {}, 'Which one are you?'), h('div', { class: 'stack', style: 'gap:10px' }, opt(pub.a, 0), opt(pub.b, 1)),
      rev ? h('div', { class: 'note' }, me.vote == null ? 'You sat this one out.' : `You’re with ${plural(pub.counts[me.vote] - 1, 'other person', 'other people')}, ${Math.round(100 * pub.counts[me.vote] / sum)}% of the room.`) : wait(me.vote == null ? 'Tap one.' : 'You can change your mind until the host shows the result.')];
  },
  bingo() {
    if (me.won) dlg.close();
    return [timer(), h('h2', {}, me.won ? `Bingo! You were number ${me.won}` : 'Find a person for each square'),
      wait(me.won ? 'Be ready to read out your names if the host asks.' : 'Ask in the chat or out loud. Tap a square to add a name. Fill a full line across, down or corner to corner.'),
      h('div', { class: 'card', style: `grid-template-columns:repeat(${pub.size},minmax(0,1fr))` }, me.card.map(([t, n], i) => h('button', { class: 'sq' + (n ? ' on' : ''), disabled: !!me.won, onclick: () => pickName(i) }, t, n && h('span', {}, n))))];
  },
  truths() {
    if (pub.phase === 'collect' || pub.phase === 'ready') {
      if (pub.phase === 'ready' || me.sent) return [h('div', { class: 'hero' }, h('h1', {}, me.sent ? 'Got it' : 'Get ready to guess'), h('p', {}, 'Watch the shared screen. Someone’s statements are coming up.')), me.sent && pub.phase === 'collect' && h('button', { onclick: () => { me.sent = false; last = ''; draw(); } }, 'Change mine')];
      const e = h('p', { class: 'err', hidden: true });
      return h('form', { class: 'stack', onsubmit: ev => { ev.preventDefault(); if (draft.items.some(x => !x.trim()) || draft.lie == null) { e.hidden = false; e.textContent = 'Fill in all three and mark the lie.'; return; } act({ a: 'submit', ...draft }); } },
        h('h2', {}, 'Two truths and a lie'), wait('Write three things about yourself. Mark the one that isn’t true.'),
        [0, 1, 2].map(i => h('div', { class: 'lie' }, h('input', { maxlength: 110, 'aria-label': `Statement ${i + 1}`, value: draft.items[i], oninput: ev => { draft.items[i] = ev.target.value; } }),
          h('label', { class: 'row', style: 'margin:0;gap:6px;flex-wrap:nowrap' }, h('input', { type: 'radio', name: 'lie', checked: draft.lie === i, onchange: () => { draft.lie = i; } }), 'Lie'))), e, h('button', { class: 'go' }, 'Send mine'));
    }
    const rev = pub.phase === 'reveal';
    return [timer(), h('h2', {}, me.author ? 'These are yours. Keep a straight face.' : rev ? `${pub.name}’s lie` : `Which one is ${pub.name}’s lie?`),
      h('div', { class: 'stack', style: 'gap:10px' }, pub.items.map((t, i) => h('button', { class: `opt c${i}${me.guess === i ? ' sel' : ''}${(rev ? i !== pub.lie : me.guess != null && me.guess !== i) ? ' dim' : ''}`, disabled: rev || me.author || me.guess != null, onclick: () => act({ a: 'guess', v: i }) }, h('span', {}, t)))),
      rev && !me.author && h('div', { class: 'note' }, h('h2', {}, me.guess == null ? 'No guess this time' : me.guess === pub.lie ? 'You caught it! +500' : 'They fooled you'))];
  },
  draw() {
    if (!pad) pad = new Pad();
    if (pub.phase === 'reveal') return [h('h2', {}, `It was “${pub.word}”`), pad.el, h('div', { class: 'note' }, h('p', {}, me.drawing ? `${plural(pub.right, 'person', 'people')} got your drawing.` : me.got ? `You got it. +${me.got}` : 'Next one’s yours.'), scoreNote())];
    if (me.drawing) {
      wirePad(pad);
      return [timer(), h('h2', {}, `Draw “${me.word}”`), pad.el, h('div', { class: 'pens' },
        INKS.map((c, i) => h('button', { class: 'pen', style: `background:${c}`, 'aria-label': i === 7 ? 'Eraser' : `Colour ${i + 1}`, 'aria-pressed': String(pen.c === i), onclick: ev => { pen.c = i; pen.w = i === 7 ? 3 : 1; for (const b of document.querySelectorAll('.pen')) b.setAttribute('aria-pressed', String(b === ev.target)); } })),
        h('button', { onclick: () => { pad.ink.pop(); pad.all(pad.ink); act({ a: 'undo' }); } }, 'Undo'), h('button', { onclick: () => { pad.all([]); act({ a: 'clear' }); } }, 'Clear')), wait('White is your eraser. No letters or numbers.')];
    }
    const i = h('input', { 'aria-label': 'Your guess', autocomplete: 'off', placeholder: 'Type your guess', maxlength: 60 });
    return [timer(), h('h2', {}, `${pub.drawer} is drawing`), pad.el, h('p', { class: 'hint', style: 'font-size:20px' }, pub.hint),
      me.got ? h('div', { class: 'note' }, h('h2', {}, `Got it! +${me.got}`), wait('Don’t say it out loud.')) :
        h('form', { class: 'row', onsubmit: e => { e.preventDefault(); if (i.value.trim()) act({ a: 'guess', v: i.value }); i.value = ''; i.focus(); } }, h('div', { class: 'grow' }, i), h('button', { class: 'go' }, 'Guess'))];
  },
};

function pickName(i) {
  const list = h('div', { class: 'names' }), inp = h('input', { 'aria-label': 'Search names', placeholder: 'Search names', autocomplete: 'off', oninput: () => ask() });
  const ask = () => net.send({ a: 'find', q: inp.value });
  foundFn = m => { if (m.q !== inp.value) return; fill(list, m.list.length ? m.list.map(([id, n]) => h('button', { onclick: () => { act({ a: 'mark', i, id }); dlg.close(); } }, n)) : wait('No matching names left. Each person can only be used once on your card.')); };
  fill(dlg, h('div', { class: 'stack' }, h('h2', {}, me.card[i][0]), inp, list, h('div', { class: 'row' }, h('button', { onclick: () => dlg.close() }, 'Cancel'), me.card[i][1] && h('button', { class: 'quiet', onclick: () => { act({ a: 'unmark', i }); dlg.close(); } }, `Remove ${me.card[i][1]}`))));
  dlg.showModal(); ask();
}

function wirePad(p) {
  if (p.wired) return; p.wired = true; const c = p.el; c.style.touchAction = 'none'; c.style.cursor = 'crosshair';
  let on = false, buf = [], first = false, t;
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.max(0, Math.min(1000, Math.round(v * 1000)))); };
  const flush = () => { clearTimeout(t); t = null; if (buf.length) { net.send({ a: 'ink', c: pen.c, w: pen.w, p: buf, new: first }); first = false; buf = []; } };
  const put = (pt, n) => { p.add({ c: pen.c, w: pen.w, p: pt }, n); buf.push(...pt); if (buf.length >= 300) flush(); else if (!t) t = setTimeout(flush, 60); };
  c.addEventListener('pointerdown', e => { if (!me.drawing || pub.phase !== 'draw') return; flush(); c.setPointerCapture(e.pointerId); on = true; first = true; put(at(e), true); });
  c.addEventListener('pointermove', e => { if (on) put(at(e), false); });
  const up = () => { if (on) { on = false; flush(); } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}
