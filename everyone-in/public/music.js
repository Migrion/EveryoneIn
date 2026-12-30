(() => {
  let ac, out, timer, next = 0, step = 0, won = false;
  const chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  const btn = document.createElement('button');
  btn.textContent = 'Music: off';
  btn.style.cssText = 'left:12px;right:auto;opacity:.9';
  document.body.append(btn);

  function note(midi, at, len, vol, type = 'triangle') {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + len);
  }

  function play() {
    const winner = !!document.querySelector('.top5');
    if (winner && !won) {
      [72, 76, 79, 84].forEach((n, i) => note(n, ac.currentTime + i * 0.15, 0.8, 0.3));
      next = ac.currentTime + 1.6;
    }
    won = winner;
    const gap = document.querySelector('#stage .time') ? 0.2 : 0.3;
    next = Math.max(next, ac.currentTime);
    while (next < ac.currentTime + 1.2) {
      const c = chords[Math.floor(step / 8) % 4];
      note(c[step % 3] + 12, next, 0.25, 0.08);
      if (step % 4 === 0) note(c[0] - 12, next, 0.6, 0.16, 'sine');
      next += gap;
      step++;
    }
  }

  btn.onclick = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
      ac.close();
      btn.textContent = 'Music: off';
      btn.style.opacity = '.9';
      return;
    }
    ac = new AudioContext();
    out = ac.createGain();
    out.gain.value = 0.5;
    out.connect(ac.destination);
    next = 0;
    timer = setInterval(play, 200);
    btn.textContent = 'Music: on';
    btn.style.opacity = '';
  };
})();
