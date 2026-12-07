/*
 * Kal and Poly, the two trading bots, out for a walk along the bottom of the window.
 * Each one is a real link to the decks (https://zhuhroscar-tech.github.io/bot-performance/),
 * so a click, a tap or Enter on a focused bot opens them. They stroll, stop, look around,
 * wave when they meet, and say a line now and then; a bot stops and hops when the pointer
 * is on it, so it is easy to click.
 *
 * Usage: <script src="walkers.js" defer></script>
 * Same pixel robots as the room on the bot pages (bot-performance/assets/bots.js).
 * Pauses when the tab is hidden. Reduced-motion users get the two bots standing still.
 */
(function () {
  const DECKS = 'https://zhuhroscar-tech.github.io/bot-performance/';
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GW = 14, GH = 24, S = 3;          // sprite grid, and screen pixels per sprite pixel
  const OX = 1, OY = 4;                   // where the head's top-left corner sits in the grid
  const BW = GW * S, BH = GH * S;
  const EDGE = 6;                         // keep this far from the window's sides (px)
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const C = {
    outline: '#1d1d1f', shine: 'rgba(255,255,255,.35)', face: '#14202b', eye: '#8ff0ff',
    glow: '#fff6b0', amber: '#ffb020',
  };

  const css = document.createElement('style');
  css.textContent =
    '.walker{position:fixed;left:0;bottom:0;z-index:5;display:block;width:' + BW + 'px;height:' + BH + 'px;' +
    'cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;will-change:transform;}' +
    '.walker canvas{display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;}' +
    '.walker:focus-visible{outline:2px solid #00e;outline-offset:2px;}' +
    '.walker-say{position:fixed;left:0;bottom:0;z-index:6;pointer-events:none;white-space:nowrap;' +
    'font:12px/1.25 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#000;background:rgba(255,255,255,.96);' +
    'border:1px solid rgba(0,0,0,.35);padding:3px 6px;opacity:0;transition:opacity .15s;}' +
    '.walker-say.on{opacity:1;}' +
    '@media print{.walker,.walker-say{display:none;}}';
  document.head.appendChild(css);

  function make(id, name, what, color, dark, speed, lines) {
    const a = document.createElement('a');
    a.className = 'walker'; a.href = DECKS;
    a.setAttribute('aria-label', name + ', ' + what + ': open the Kal & Poly decks');
    const cv = document.createElement('canvas');
    cv.width = GW; cv.height = GH; cv.setAttribute('aria-hidden', 'true');
    a.appendChild(cv);
    const say = document.createElement('span');
    say.className = 'walker-say'; say.setAttribute('aria-hidden', 'true');
    document.body.appendChild(a); document.body.appendChild(say);
    const b = {
      id, name, color, dark, speed, lines, a, say, g: cv.getContext('2d'),
      x: 0, y: 0, vy: 0, dir: 1, tx: 0, act: 'idle', actT: rnd(0.5, 2.5), step: 0,
      blink: rnd(2, 5), wave: 0, look: 0, hot: false, text: '', sayT: 0, talkT: rnd(6, 14), key: '',
    };
    const still = () => { if (reduce) { b.key = ''; draw(b); place(b); } };   // no frame loop to redraw it
    const on = () => { b.hot = true; hop(b, 150); speak(b, name + ' · open the decks →', 99); still(); };
    const off = () => { b.hot = false; if (b.sayT > 1) b.sayT = reduce ? 0 : 0.4; still(); };
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') on(); });
    a.addEventListener('pointerleave', off);
    a.addEventListener('focus', on);
    a.addEventListener('blur', off);
    return b;
  }

  const kal = make('kal', 'Kal', 'the Kalshi bitcoin bot', '#4a6fc4', '#35529a', 30,
    ['watching bitcoin…', 'I spin jungle. click me.', 'new window every 15 minutes.', 'just stretching my legs.']);
  const poly = make('poly', 'Poly', 'the Polymarket weather bot', '#d4892a', '#a8661a', 23,
    ['checking the weather…', 'I spin UK garage. click me.', 'nice day for a walk.', 'I only bet on sure things.']);
  const bots = [kal, poly];
  let W = 0, raf = 0, prev = 0, now = 0, meetT = 8;

  // ---------------------------------------------------------------- drawing (as in bots.js)
  function draw(b) {
    const walking = b.act === 'walk' && !b.hot;
    const foot = walking ? Math.floor(b.step) % 2 : 0;
    const blink = b.blink < 0.12;
    const glow = Math.floor(now / 600) % 2;
    const waveUp = b.wave > 0 ? 1 + Math.floor(now / 160) % 2 : 0;
    const eye = b.hot ? 0 : walking ? b.dir : b.look;
    const key = [foot, blink, glow, waveUp, eye, b.hot].join();
    if (key === b.key) return;
    b.key = key;
    const g = b.g, x = OX, y = OY, O = C.outline, E = C.eye;
    const px = (X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(X, Y, w, h); };
    g.clearRect(0, 0, GW, GH);
    // antenna
    px(x + 6, y - 2, 1, 2, O); px(x + 5, y - 4, 3, 2, glow ? b.color : C.glow);
    // head and face
    px(x, y, 12, 9, O); px(x + 1, y + 1, 10, 7, b.color); px(x + 1, y + 1, 10, 1, C.shine);
    px(x + 2, y + 2, 8, 5, C.face);
    if (blink) { px(x + 3, y + 4, 2, 1, E); px(x + 7, y + 4, 2, 1, E); }
    else if (b.hot) { px(x + 3, y + 3, 2, 1, E); px(x + 7, y + 3, 2, 1, E); px(x + 3, y + 4, 1, 1, E); px(x + 8, y + 4, 1, 1, E); }
    else { px(x + 3 + eye, y + 3, 2, 2, E); px(x + 7 + eye, y + 3, 2, 2, E); }
    if (b.hot || b.wave > 0) { px(x + 4, y + 5, 1, 1, E); px(x + 5, y + 6, 2, 1, E); px(x + 7, y + 5, 1, 1, E); }
    else px(x + 4, y + 6, 4, 1, E);
    // body
    px(x + 2, y + 9, 8, 7, O); px(x + 3, y + 10, 6, 5, b.dark); px(x + 5, y + 11, 2, 1, C.amber);
    // arms: swing while walking, one goes up to wave
    px(x + 1, y + 10 + foot, 1, 4, O);
    if (waveUp) { const up = waveUp - 1; px(x + 10, y + 5 + up, 1, 5, O); px(x + 10 + up, y + 4 + up, 1, 1, O); }
    else px(x + 10, y + 10 + (walking ? 1 - foot : 0), 1, 4, O);
    // legs
    px(x + 3, y + 16, 2, 3 - foot, O); px(x + 7, y + 16, 2, 2 + foot, O);
  }

  // ---------------------------------------------------------------- behaviour
  function hop(b, v) { if (b.y === 0 && !reduce) b.vy = v; }
  function speak(b, text, life) { b.text = text; b.sayT = life || Math.max(2.6, text.length * 0.085); b.say.textContent = text; }
  function walkTo(b, tx) {
    b.tx = Math.max(EDGE, Math.min(W - BW - EDGE, tx));
    b.dir = b.tx >= b.x ? 1 : -1; b.act = 'walk';
  }
  function place(b) {
    const x = Math.round(b.x), y = Math.round(b.y);
    b.a.style.transform = 'translate3d(' + x + 'px,' + (-y) + 'px,0)';
    const on = b.sayT > 0;
    b.say.classList.toggle('on', on);
    if (on) {
      const w = b.say.offsetWidth;
      const sx = Math.max(4, Math.min(W - w - 4, x + BW / 2 - w / 2));
      b.say.style.transform = 'translate3d(' + Math.round(sx) + 'px,' + (-(BH + 6 + y)) + 'px,0)';
    }
  }

  function tick(dt) {
    meetT -= dt;
    for (const b of bots) {
      b.blink -= dt; if (b.blink < -0.1) b.blink = rnd(2, 5);
      if (b.wave > 0) b.wave -= dt;
      if (b.sayT > 0 && !(b.hot && b.sayT > 50)) b.sayT -= dt;
      if (b.y > 0 || b.vy > 0) {                       // hopping
        b.y += b.vy * dt; b.vy -= 700 * dt;
        if (b.y <= 0) { b.y = 0; b.vy = 0; }
      }
      if (b.hot) continue;                             // stand still under the pointer
      if (b.act === 'walk') {
        const d = b.tx - b.x, sp = b.speed * dt;
        b.step += dt * 6;
        if (Math.abs(d) <= sp) { b.x = b.tx; b.act = 'idle'; b.actT = rnd(1.5, 5); b.look = 0; }
        else b.x += Math.sign(d) * sp;
      } else {
        b.actT -= dt;
        if (b.actT < 0) {
          const r = Math.random();
          if (r < 0.2) { b.look = pick([-1, 1]); b.actT = rnd(1, 2.2); }          // look around
          else if (r < 0.3) { hop(b, 130); b.actT = rnd(0.8, 1.6); }              // little hop
          else walkTo(b, Math.random() < 0.25 ? b.x + rnd(-120, 120) : rnd(EDGE, W - BW - EDGE));
        }
      }
      b.talkT -= dt;
      if (b.talkT < 0 && b.sayT <= 0) { speak(b, pick(b.lines)); b.talkT = rnd(16, 34); }
    }
    // when they come close, they stop, face each other and wave
    if (meetT < 0 && !kal.hot && !poly.hot && Math.abs(kal.x - poly.x) < BW * 1.6 && Math.abs(kal.x - poly.x) > BW * 0.9) {
      meetT = rnd(28, 50);
      for (const b of bots) {
        const o = b === kal ? poly : kal;
        b.act = 'idle'; b.actT = rnd(2.4, 3.4); b.look = o.x > b.x ? 1 : -1; b.wave = 1.6; b.talkT = Math.max(b.talkT, 8);
      }
      speak(kal, pick(['hi poly!', "how's the weather?", 'hey poly.']), 2.2);
      setTimeout(() => { if (!poly.hot) speak(poly, pick(['hey kal!', "how's bitcoin?", 'hi kal.']), 2.2); }, 900);
    }
  }

  function frame(t) {
    raf = 0;
    const dt = Math.min(0.1, (t - (prev || t)) / 1000); prev = t; now = t;
    tick(dt);
    for (const b of bots) { draw(b); place(b); }
    if (!document.hidden) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !reduce) { prev = 0; raf = requestAnimationFrame(frame); } }
  function resize() {
    W = document.documentElement.clientWidth || window.innerWidth;
    for (const b of bots) {
      b.x = Math.max(EDGE, Math.min(W - BW - EDGE, b.x));
      b.tx = Math.max(EDGE, Math.min(W - BW - EDGE, b.tx));
      if (reduce) place(b);
    }
  }

  W = document.documentElement.clientWidth || window.innerWidth;
  kal.x = Math.max(EDGE, W * 0.18 - BW / 2); poly.x = Math.min(W - BW - EDGE, W * 0.78 - BW / 2);
  // room at the very end of the page, so the last lines are never under a bot
  const pad = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
  document.body.style.paddingBottom = (pad + BH + 8) + 'px';
  for (const b of bots) { draw(b); place(b); }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  // coming back with the browser's Back button: clear the hover state the click left behind
  window.addEventListener('pageshow', () => { for (const b of bots) { b.hot = false; b.sayT = 0; b.key = ''; } start(); });
  start();
})();
