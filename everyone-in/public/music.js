const gameAudio = (() => {
  const shared = !!document.querySelector('#stage');
  const key = shared ? 'ei-screen-audio' : 'ei-player-audio';
  const button = h('button',{class:'audioSwitch',type:'button'});
  if (shared) document.querySelector('header').append(button);
  let enabled = store.get(key) !== false, ac, out, music, step=0, next=0, quietUntil=0;
  let phaseKey, phase, player, end=0, lastBeat=0, beep=0, stopped=false;
  const clips = {}, playing = new Set();
  const chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  const ready = () => enabled && !stopped && ac?.state==='running';
  function label() {
    button.textContent = !enabled ? 'Sound off' : ready() ? (shared?'Music on':'Sound on') : 'Tap for sound';
    button.setAttribute('aria-pressed',String(ready()));
  }
  function open() {
    if (!enabled || stopped) return;
    if (!ac) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) { button.textContent='Audio unavailable'; return; }
      ac = new Context();
      out=ac.createGain(); out.gain.value=.48; out.connect(ac.destination);
      music=ac.createGain(); music.connect(out);
      ac.onstatechange=label;
      if(shared) for(const name of ['roll','victory']) {
        fetch('/'+name+'.wav').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b))
          .then(buffer=>{ clips[name]=buffer; }).catch(()=>{});
      }
    }
    if(ac.state!=='running') ac.resume().then(label).catch(label);
    label();
  }
  function clear() {
    for(const node of playing) { try { node.stop(); } catch {} }
    playing.clear(); next=0; quietUntil=0;
  }
  function source(node, dest, at, duration) {
    node.connect(dest); playing.add(node); node.onended=()=>playing.delete(node);
    node.start(at);
    if(duration) node.stop(at+duration);
  }
  function tone(hz,delay,len,vol,type='sine',to=hz,bus=out) {
    if(!ready()) return;
    const at=ac.currentTime+delay, o=ac.createOscillator(), g=ac.createGain();
    o.type=type; o.frequency.setValueAtTime(hz,at); o.frequency.exponentialRampToValueAtTime(to,at+len);
    g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(vol,at+.009);
    g.gain.exponentialRampToValueAtTime(.0001,at+len); g.connect(bus);
    source(o,g,at,len);
  }
  function clip(name) {
    if(!ready() || !clips[name]) return;
    const node=ac.createBufferSource(); node.buffer=clips[name];
    quietUntil=ac.currentTime+node.buffer.duration;
    source(node,out,ac.currentTime);
  }
  function note(midi,at,len,vol,type='triangle') {
    const hz=440*2**((midi-69)/12);
    tone(hz,Math.max(0,at-ac.currentTime),len,vol,type,hz,music);
  }
  function background() {
    const gap = document.querySelector('#stage .time') ? 0.2 : 0.3;
    next = Math.max(next, ac.currentTime);
    while (next < ac.currentTime + .22) {
      const c = chords[Math.floor(step / 8) % 4];
      note(c[step % 3] + 12, next, 0.25, 0.08);
      if (step % 4 === 0) note(c[0] - 12, next, 0.6, 0.16, 'sine');
      next += gap;
      step++;
    }
  }


  function tick() {
    if(!ready()) return;
    if(shared && ac.currentTime>=quietUntil) background();
    if(!phase?.cup || phase.phase!=='choose' || (!shared && !player?.in)) return;
    const left=Math.ceil((end-performance.now())/1000);
    if(left>0 && left<=3 && left!==beep) {
      beep=left; tone(left===1?1050:790,0,.135,.23);
    }
    if(player?.lives===1 && left>3 && performance.now()-lastBeat>1400) {
      lastBeat=performance.now();
      tone(135,0,.15,.34,'sine',60); tone(115,.18,.17,.25,'sine',55);
    }
  }
  function update(g,me) {
    phase=g; player=me;
    const id=[g.type,g.phase,g.number,g.i].join('/');
    if(id===phaseKey) return;
    phaseKey=id; beep=0; lastBeat=-Infinity; end=performance.now()+(g.left||0);
    if(!g.cup) {
      if(shared && g.phase==='podium' && g.top?.length) {clear();clip('victory');}
      else if(!shared) clear();
      return;
    }
    clear();
    if(shared) {
      if(g.phase==='reveal') clip('roll');
      if(g.phase==='won' && g.top.length) clip('victory');
    } else if(g.phase==='reveal') {
      if(me.result==='safe') {
        tone(660,0,.2,.24); tone(990,.11,.32,.22);
      } else if(me.result) {
        tone(170,0,.28,.17,'sawtooth',98);
        if(!me.lives) [390,290,195].forEach((f,i)=>tone(f,.27+i*.17,.38,.24,'triangle',f*.85));
      }
    }
  }
  button.onclick=()=>{
    enabled=!enabled || !ready(); store.set(key,enabled);
    if(enabled) open(); else { clear(); label(); }
  };
  function unlock(e) {
    if(!button.contains(e.target) && enabled && !ready()) open();
  }
  for(const event of ['pointerdown','touchend','keydown','click']) document.addEventListener(event,unlock,true);
  const timer=setInterval(tick,100);
  label(); if(shared) open();
  return {button,update,pop:()=>tone(460,0,.11,.28,'sine',1050),
    stop(){ stopped=true;clearInterval(timer);clear();ac?.close(); }};
})();
