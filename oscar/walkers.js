/*
 * Kal and Poly, the two trading bots, living along the bottom of the window.
 * Each one is a real link to the decks (https://zhuhroscar-tech.github.io/bot-performance/),
 * so a click, a tap or Enter on a focused bot opens them. A bot stops and hops when the
 * pointer is on it, so it is easy to click.
 *
 * Between walks they get on with their day:
 *   everyday things, both of them   eat, drink, sleep (mostly at night, by the visitor's clock),
 *                                   recharge, shower, exercise
 *   Kal (bitcoin, 15-minute markets, jungle)
 *                                   headphones on, checks the chart on his phone, flips a coin,
 *                                   skateboards across the page
 *   Poly (weather markets, UK garage)
 *                                   walks under an umbrella, flies a kite, spins a pinwheel,
 *                                   waters a flower until it blooms, two-steps
 *   when they meet                  wave, high-five, or play back to back
 *
 * Usage: <script src="walkers.js" defer></script>
 * Same pixel robots as the room on the bot pages (bot-performance/assets/bots.js).
 * Pauses when the tab is hidden. Reduced-motion users get the two bots standing still.
 * Walkers.act("kal" | "poly", name) starts one activity by hand; Walkers.list names them.
 */
(function () {
  const DECKS = 'https://zhuhroscar-tech.github.io/bot-performance/';
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = 3;                            // screen pixels per sprite pixel
  const GW = 36, GH = 42;                 // the canvas a bot and its props are drawn on
  const OX = 12, OY = 22;                 // where the head's top-left corner sits on it
  const BW = 14 * S, BH = 24 * S;         // the link itself: just the bot, not its props
  const EDGE = (OX - 1) * S + 2;          // keep props inside the window (px)
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const C = {
    outline: '#1d1d1f', shine: 'rgba(255,255,255,.35)', face: '#14202b', eye: '#8ff0ff',
    glow: '#fff6b0', dim: '#555b63', amber: '#ffb020', good: '#3ddc84', bad: '#ff5a4f',
    mug: '#e9e9ec', steam: 'rgba(0,0,0,.28)', ink: 'rgba(0,0,0,.55)', faint: 'rgba(0,0,0,.28)',
    steel: '#8e99a6', cloud: '#aab6c3', rain: '#3f7fd0', sun: '#ffc928', gold: '#f2b90f', goldDark: '#b8860b',
    crust: '#c98f5a', cheese: '#ffd34d', red: '#e0483a', leaf: '#3e9b4f', pot: '#c0643a', potDark: '#8f4426',
    pink: '#ff7eb6', can: '#5b8fb9', screen: '#0d1612', phone: '#2a2a30', white: '#ffffff',
  };

  const css = document.createElement('style');
  css.textContent =
    '.walker{position:fixed;left:0;bottom:0;z-index:5;display:block;width:' + BW + 'px;height:' + BH + 'px;' +
    'cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;will-change:transform;}' +
    '.walker canvas{position:absolute;left:' + (-(OX - 1) * S) + 'px;bottom:0;width:' + GW * S + 'px;height:' + GH * S + 'px;' +
    'max-width:none;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;}' +
    '.walker:focus-visible{outline:2px solid #00e;outline-offset:2px;}' +
    '.walker-say{position:fixed;left:0;bottom:0;z-index:6;pointer-events:none;white-space:nowrap;' +
    'font:12px/1.25 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#000;background:rgba(255,255,255,.96);' +
    'border:1px solid rgba(0,0,0,.35);padding:3px 6px;opacity:0;transition:opacity .15s;}' +
    '.walker-say.on{opacity:1;}' +
    '@media print{.walker,.walker-say{display:none;}}';
  document.head.appendChild(css);

  // ---------------------------------------------------------------- what they do
  // dur: seconds; tall: sprite rows the props need above the antenna (the speech bubble sits above them);
  // move: done on the way to the far side of the window; say: what the bot says as it starts.
  const ACTS = {
    eat:      { dur: [5, 7], say: { kal: ['lunch between windows.', 'pizza. fast food for fast markets.'], poly: ['an apple a day.', 'snack break.'] } },
    drink:    { dur: [5, 7], say: { kal: ['coffee. markets never sleep.', 'third cup today.'], poly: ['tea first. forecasts after.', 'staying hydrated.'] } },
    sleep:    { dur: [9, 14], tall: 9 },
    charge:   { dur: [7, 9], tall: 8, say: { kal: ['low battery. plugging in.', 'charging. back in a minute.'], poly: ['solar powered. soaking it up.', 'recharging in the sun.'] } },
    shower:   { dur: [5, 7], tall: 10, say: { kal: ['quick shower. two minutes.'], poly: ['I bring my own rain.'] } },
    exercise: { dur: [4.5, 6], say: { kal: ['jumping jacks. staying sharp.'], poly: ['morning stretch.'] } },
    jungle:   { who: 'kal', dur: [7, 10], tall: 6, say: ['headphones on. jungle, 140 BPM.', 'amen break on repeat.'] },
    phone:    { who: 'kal', dur: [6, 7], tall: 4, say: ['checking the 15-minute chart…', "what's bitcoin doing?"] },
    coin:     { who: 'kal', dur: [4.4, 4.4], tall: 6, say: ['heads I trade, tails I wait.'] },
    skate:    { who: 'kal', move: 3, say: ['faster than a 15-minute window.', 'skating to the next trade.'] },
    umbrella: { who: 'poly', move: 1, tall: 7, say: ['70% chance of rain. I came prepared.', 'never trust a clear sky.'] },
    kite:     { who: 'poly', dur: [8, 11], tall: 13, say: ['wind is up. kite weather.', 'steady breeze from the west.'] },
    pinwheel: { who: 'poly', dur: [6, 8], tall: 4, say: ['measuring the wind. for science.', 'gusty today.'] },
    flower:   { who: 'poly', dur: [9, 9], say: ['patience.', 'watering day.'] },
    twostep:  { who: 'poly', dur: [7, 10], tall: 6, say: ['two-step. UK garage, 140 BPM.', 'shuffling.'] },
  };
  const LIST = Object.keys(ACTS);
  const isNight = () => { const h = new Date().getHours(); return h >= 22 || h < 6; };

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
      blink: rnd(2, 5), wave: 0, five: 0, look: 0, hot: false, sayT: 0, talkT: rnd(8, 16), q: -1,
      todo: null, t: 0, dur: 0, tall: 0, last: '', since: 1, series: [0], seriesT: 0, side: 1,
    };
    const still = () => { if (reduce) { b.q = -1; draw(b); place(b); } };   // no frame loop to redraw it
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
  let W = 0, raf = 0, prev = 0, now = 0, meetT = 10, g = null;

  // ---------------------------------------------------------------- drawing
  const px = (X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(X), Math.round(Y), w, h); };
  const fr = (n, ms) => Math.floor(now / ms) % n;
  function note(x, y, c) { px(x + 1, y, 1, 4, c); px(x, y + 3, 2, 2, c); px(x + 2, y + 1, 1, 1, c); }
  function notes(x, y, c) {              // two notes drifting up to the right of the head
    for (let i = 0; i < 2; i++) {
      const k = (now / 1500 + i * 0.5) % 1;
      g.globalAlpha = Math.min(1, (1 - k) * 2);
      note(x + 14 + i * 4 + (k > 0.5 ? 1 : 0), y + 3 - k * 11, c);
    }
    g.globalAlpha = 1;
  }
  function drops(xs, top, span) {        // rain / shower / watering-can drops
    xs.forEach((dx, i) => px(dx, top + ((now / 55 + i * 5) % span), 1, 2, C.rain));
  }

  // the robot itself; P is its pose
  function body(b, P) {
    const x = OX, y = OY + P.dy, O = C.outline, E = C.eye;
    px(x + 6, y - 2, 1, 2, O);
    px(x + 5, y - 4, 3, 2, P.dim ? C.dim : fr(2, 600) ? b.color : C.glow);
    px(x, y, 12, 9, O); px(x + 1, y + 1, 10, 7, b.color); px(x + 1, y + 1, 10, 1, C.shine);
    px(x + 2, y + 2, 8, 5, C.face);
    if (P.eyes === 'closed') { px(x + 3, y + 4, 2, 1, E); px(x + 7, y + 4, 2, 1, E); }
    else if (P.eyes === 'happy') { px(x + 3, y + 3, 2, 1, E); px(x + 7, y + 3, 2, 1, E); px(x + 3, y + 4, 1, 1, E); px(x + 8, y + 4, 1, 1, E); }
    else { px(x + 3 + P.look, y + 3, 2, 2, E); px(x + 7 + P.look, y + 3, 2, 2, E); }
    if (P.mouth === 'smile') { px(x + 4, y + 5, 1, 1, E); px(x + 5, y + 6, 2, 1, E); px(x + 7, y + 5, 1, 1, E); }
    else if (P.mouth === 'open') px(x + 5, y + 5, 2, 2, E);
    else if (P.mouth === 'small') px(x + 5, y + 6, 2, 1, E);
    else px(x + 4, y + 6, 4, 1, E);
    px(x + 2, y + 9, 8, 7, O); px(x + 3, y + 10, 6, 5, b.dark);
    px(x + 5, y + 11, 2, 1, P.dim ? C.dim : P.eyes === 'happy' ? C.good : C.amber);
    // arms: [left, right]
    [[P.L, -1, x + 1], [P.R, 1, x + 10]].forEach(([a, s, ax]) => {
      if (a === 'up') { px(ax, y + 10, 1, 1, O); px(ax + s, y + 9, 1, 1, O); px(ax + 2 * s, y + 8, 1, 1, O); px(ax + 3 * s, y + 6, 1, 2, O); }
      else if (a === 'out') px(s < 0 ? ax - 2 : ax, y + 10, 3, 1, O);
      else if (a === 'hold') px(ax, y + 8, 1, 3, O);
      else if (a === 'wave') { const up = fr(2, 160); px(ax, y + 5 + up, 1, 5, O); px(ax + s * up, y + 4 + up, 1, 1, O); }
      else px(ax, y + 10 + (a === 'swing' ? 1 : 0), 1, 4, O);
    });
    if (P.legs === 'a') { px(x + 3, y + 16, 2, 3, O); px(x + 7, y + 16, 2, 2, O); }
    else if (P.legs === 'b') { px(x + 3, y + 16, 2, 2, O); px(x + 7, y + 16, 2, 3, O); }
    else if (P.legs === 'apart') { px(x + 2, y + 16, 2, 3, O); px(x + 8, y + 16, 2, 3, O); }
    else if (P.legs === 'sit') { px(x + 2, y + 16, 3, 1, O); px(x + 7, y + 16, 3, 1, O); }
    else { px(x + 3, y + 16, 2, 3, O); px(x + 7, y + 16, 2, 3, O); }
  }

  // an activity: sets the pose, and returns what to draw on top of the robot
  function activity(b, P) {
    const x = OX, O = C.outline, u = b.dur ? Math.min(1, b.t / b.dur) : 0, K = b.id === 'kal';
    switch (b.todo) {
      case 'eat': {
        const chew = fr(2, 260);
        P.R = 'hold'; P.mouth = chew ? 'open' : 'flat'; P.eyes = chew ? 'open' : 'happy';
        return (y) => {
          if (K) {                                                                              // a pizza slice, eaten from the tip
            px(x + 10, y + 4, 4, 1, C.crust); px(x + 10, y + 5, 3, 1, C.cheese); px(x + 12, y + 5, 1, 1, C.red);
            if (u < 0.75) px(x + 10, y + 6, 2, 1, C.cheese);
            if (u < 0.45) px(x + 10, y + 7, 1, 1, C.cheese);
          } else {                                                                              // an apple, a bite at a time
            px(x + 10, y + 5, u > 0.45 ? 3 : 4, u > 0.8 ? 2 : 3, C.red); px(x + 11, y + 4, 1, 1, C.leaf); px(x + 12, y + 3, 1, 1, C.leaf);
          }
          if (chew) px(x + 9 - fr(2, 130), y + 9, 1, 1, K ? C.crust : C.red);                // crumbs
        };
      }
      case 'drink': {
        const sip = (b.t % 1.7) > 1.15;
        P.R = 'hold'; P.eyes = sip ? 'closed' : 'open'; P.mouth = sip ? 'small' : 'flat';
        return (y) => {
          const my = y + (sip ? 5 : 7);
          const cup = K ? C.red : C.leaf;
          px(x + 9, my, 4, 3, cup); px(x + 13, my + 1, 1, 1, cup);
          px(x + 10, my, 2, 1, K ? '#4a2f1b' : '#d9a441');                                    // coffee / tea
          if (!sip) for (let i = 0; i < 2; i++) px(x + 12 + ((fr(2, 330) + i) % 2), y + 5 - ((now / 170 + i * 3) % 5), 1, 1, C.steam);
        };
      }
      case 'sleep':
        P.dy = 2; P.legs = 'sit'; P.eyes = 'closed'; P.mouth = 'small'; P.dim = true; P.look = 0;
        return (y) => {
          const k = (now / 1300) % 1, c = C.ink;
          g.globalAlpha = 1 - k * 0.7;
          let zx = x + 13, zy = y - 1 - k * 5; px(zx, zy, 3, 1, c); px(zx + 1, zy + 1, 1, 1, c); px(zx, zy + 2, 3, 1, c);
          zx = x + 17; zy = y - 7 - k * 5; px(zx, zy, 4, 1, c); px(zx + 2, zy + 1, 1, 1, c); px(zx + 1, zy + 2, 1, 1, c); px(zx, zy + 3, 4, 1, c);
          g.globalAlpha = 1;
        };
      case 'charge':
        P.eyes = u > 0.8 ? 'happy' : 'closed'; P.mouth = u > 0.8 ? 'smile' : 'small'; P.dim = u < 0.25;
        return (y) => {
          const n = 1 + Math.min(3, Math.floor(u * 4));
          px(x + 1, y - 11, 10, 5, O); px(x + 2, y - 10, 8, 3, C.white); px(x + 11, y - 10, 1, 3, O);
          for (let i = 0; i < n; i++) px(x + 2 + i * 2, y - 10, 2, 3, n === 1 ? C.bad : n === 2 ? C.amber : C.good);
          if (K) { px(x - 3, y + 13, 5, 1, O); px(x - 3, y + 13, 1, 5, O); px(x - 5, y + 17, 4, 2, C.steel); if (fr(2, 300)) px(x - 2, y + 11, 1, 1, C.amber); }
          else {
            px(x + 15, y - 12, 4, 4, C.sun);
            if (fr(2, 450)) { px(x + 16, y - 14, 2, 1, C.sun); px(x + 16, y - 7, 2, 1, C.sun); px(x + 13, y - 11, 1, 2, C.sun); px(x + 20, y - 11, 1, 2, C.sun); }
            else { px(x + 14, y - 13, 1, 1, C.sun); px(x + 19, y - 13, 1, 1, C.sun); px(x + 14, y - 8, 1, 1, C.sun); px(x + 19, y - 8, 1, 1, C.sun); }
          }
        };
      case 'shower':
        P.eyes = 'closed'; P.mouth = 'smile'; P.L = fr(2, 240) ? 'up' : 'down'; P.R = fr(2, 240) ? 'down' : 'up';
        return (y) => {
          if (K) { px(x + 15, y - 10, 1, 29, C.steel); px(x + 6, y - 10, 10, 1, C.steel); px(x + 3, y - 9, 6, 1, C.steel); px(x + 4, y - 8, 4, 1, C.steel); }
          else { px(x + 1, y - 13, 9, 3, C.cloud); px(x - 1, y - 11, 14, 3, C.cloud); px(x + 4, y - 14, 4, 1, C.cloud); }
          drops(K ? [x + 2, x + 4, x + 6, x + 8, x + 5] : [x, x + 3, x + 6, x + 9, x + 11], y - 7, 12);
        };
      case 'exercise': {
        const f = fr(2, K ? 300 : 620);
        if (K) { if (f) { P.dy = -2; P.legs = 'apart'; P.L = P.R = 'up'; } }
        else if (f) P.L = P.R = 'up'; else P.L = P.R = 'out';
        P.mouth = 'small';
        return (y) => { if (K && u > 0.5 && fr(3, 400) === 0) px(x + 12, y + 2, 1, 2, '#7fd1ff'); };   // working up a sweat
      }
      case 'jungle':
        P.dy = fr(2, 214); P.eyes = fr(4, 428) ? 'open' : 'closed'; P.mouth = 'smile';
        return (y) => {
          px(x + 1, y - 1, 10, 1, O); px(x - 1, y + 2, 2, 5, C.red); px(x + 11, y + 2, 2, 5, C.red);
          notes(x, y, C.ink);
        };
      case 'phone': {
        const s = b.series, up = s[s.length - 1] >= s[0];
        P.R = 'hold'; P.look = 1; P.mouth = up ? 'smile' : 'flat';
        return (y) => {
          px(x + 9, y + 6, 3, 4, C.phone); px(x + 10, y + 7, 1, 2, up ? C.good : C.bad);
          px(x + 13, y - 7, 11, 8, O); px(x + 14, y - 6, 9, 6, C.screen);
          let lo = Math.min(...s), hi = Math.max(...s); if (hi - lo < 1) hi = lo + 1;
          s.forEach((v, i) => px(x + 14 + i, y - 1 - Math.round(((v - lo) / (hi - lo)) * 5), 1, 1, up ? C.good : C.bad));
        };
      }
      case 'coin': {
        const ph = (b.t % 1.1) / 1.1, h = 4 * ph * (1 - ph) * 13;
        P.R = ph < 0.15 || ph > 0.85 ? 'up' : 'out'; P.look = 1; P.mouth = 'small';
        return (y) => {
          const cx = x + 13, cy = y + 4 - h;
          if (fr(2, 120)) { px(cx, cy, 3, 3, C.gold); px(cx + 1, cy + 1, 1, 1, C.goldDark); } else px(cx + 1, cy, 1, 3, C.goldDark);
        };
      }
      case 'skate':
        P.dy = -2; P.L = 'out'; P.R = 'out'; P.look = b.dir; P.mouth = 'smile'; P.legs = 'stand';
        return (y) => {
          px(x - 1, y + 19, 14, 1, O); px(x + 1, y + 20, 2, 1, C.red); px(x + 9, y + 20, 2, 1, C.red);
          if (b.act === 'walk' && !b.hot) {                                                    // speed lines behind
            const bx = b.dir > 0 ? x - 7 : x + 15, k = fr(2, 110);
            px(bx + k, y + 4, 4, 1, C.faint); px(bx - k + 1, y + 10, 3, 1, C.faint); px(bx + k, y + 16, 4, 1, C.faint);
          }
        };
      case 'umbrella':
        P.R = 'out'; P.look = b.dir; P.mouth = 'flat';
        if (b.act === 'walk' && !b.hot) P.legs = Math.floor(b.step) % 2 ? 'a' : 'b';
        return (y) => {
          const c = C.rain;
          px(x + 12, y - 6, 1, 17, O); px(x + 9, y - 10, 1, 1, O);
          px(x + 5, y - 9, 9, 1, c); px(x + 3, y - 8, 13, 1, c); px(x + 1, y - 7, 17, 1, c);
          px(x + 1, y - 6, 1, 1, c); px(x + 6, y - 6, 1, 1, c); px(x + 17, y - 6, 1, 1, c);
          drops([x - 4, x - 2, x + 19, x + 21, x - 1, x + 20], y - 14, 32);
        };
      case 'kite':
        P.R = 'wave'; P.look = 1; P.mouth = 'smile';
        return (y) => {
          const kx = x + 18 + Math.round(Math.sin(now / 700) * 1.5), ky = y - 14 + Math.round(Math.cos(now / 900));
          const hx = x + 11, hy = y + 4, n = Math.max(Math.abs(kx - hx), Math.abs(ky + 3 - hy));
          for (let i = 1; i < n; i++) px(hx + ((kx - hx) * i) / n, hy + ((ky + 3 - hy) * i) / n, 1, 1, C.faint);   // the string
          px(kx, ky - 2, 1, 1, b.color); px(kx - 1, ky - 1, 3, 1, b.color); px(kx - 2, ky, 5, 1, C.red); px(kx - 1, ky + 1, 3, 1, b.color); px(kx, ky + 2, 1, 1, b.color);
          const t = fr(2, 260); px(kx + t, ky + 4, 1, 1, C.red); px(kx + 1 - t, ky + 6, 1, 1, C.rain);
          for (let i = 0; i < 3; i++) px(x - 8 + ((now / 28 + i * 14) % 40), y - 15 + i * 6, 4, 1, C.faint);          // wind
        };
      case 'pinwheel':
        P.R = 'out'; P.look = 1;
        return (y) => {
          const a = C.rain, c = b.color;
          const cx = x + 14, cy = y - 4;                                                        // held up beside the head
          px(cx, cy + 1, 1, 14, O); px(x + 13, y + 10, 1, 1, O);
          if (fr(2, 110)) { px(cx - 3, cy, 7, 1, a); px(cx, cy - 3, 1, 7, c); }
          else for (let i = 1; i <= 3; i++) { px(cx - i, cy - i, 1, 1, a); px(cx + i, cy + i, 1, 1, a); px(cx + i, cy - i, 1, 1, c); px(cx - i, cy + i, 1, 1, c); }
          px(cx, cy, 1, 1, O);
          for (let i = 0; i < 2; i++) px(x - 9 + ((now / 30 + i * 13) % 14), y + 3 + i * 9, 4, 1, C.faint);   // wind, coming from behind
        };
      case 'flower':
        P.R = 'out'; P.look = 1; P.mouth = u > 0.82 ? 'smile' : 'flat'; P.eyes = u > 0.82 ? 'happy' : 'open';
        return (y) => {
          const s = 1 + Math.floor(Math.min(1, u / 0.8) * 5), top = y + 15 - s;
          px(x + 16, y + 16, 5, 3, C.pot); px(x + 15, y + 15, 7, 1, C.potDark);
          px(x + 18, top, 1, s, C.leaf);
          if (s >= 3) px(x + 17, y + 13, 1, 1, C.leaf);
          if (s >= 4) px(x + 19, y + 12, 1, 1, C.leaf);
          if (u > 0.82) { px(x + 17, top - 3, 3, 3, C.pink); px(x + 18, top - 2, 1, 1, C.cheese); }
          else {
            px(x + 12, y + 8, 3, 3, C.can); px(x + 15, y + 9, 1, 1, C.can); px(x + 16, y + 8, 1, 1, C.can); px(x + 13, y + 7, 1, 1, C.can);
            drops([x + 17, x + 18], y + 9, Math.max(2, top - y - 10));
          }
        };
      case 'twostep': {
        const f = fr(4, 428);
        P.dy = f % 2; P.legs = f < 2 ? 'a' : 'b'; P.L = f < 2 ? 'out' : 'down'; P.R = f < 2 ? 'down' : 'out';
        P.look = f < 2 ? -1 : 1; P.mouth = 'smile';
        return (y) => notes(x, y, C.ink);
      }
    }
    return null;
  }

  function draw(b) {
    const q = Math.floor(now / 55);                    // redraw about 18 times a second
    if (q === b.q) return;
    b.q = q; g = b.g;
    const walking = b.act === 'walk' && !b.hot;
    const foot = walking ? Math.floor(b.step) % 2 : 0;
    const P = {
      dy: 0, dim: false, look: b.hot ? 0 : walking ? b.dir : b.look, eyes: 'open', mouth: 'flat',
      L: foot ? 'swing' : 'down', R: walking && !foot ? 'swing' : 'down', legs: walking ? (foot ? 'b' : 'a') : 'stand',
    };
    const top = b.todo ? activity(b, P) : null;
    if (b.wave > 0) { P.R = 'wave'; P.mouth = 'smile'; }
    if (b.five > 0) { P[b.side > 0 ? 'R' : 'L'] = 'up'; P.mouth = 'smile'; P.eyes = 'happy'; P.look = 0; }
    if (b.blink < 0.12 && P.eyes === 'open') P.eyes = 'closed';
    if (b.hot) { P.eyes = 'happy'; P.mouth = 'smile'; P.dim = false; }
    g.clearRect(0, 0, GW, GH);
    body(b, P);
    if (top) top(OY + P.dy);
  }

  // ---------------------------------------------------------------- behaviour
  function hop(b, v) { if (b.y === 0 && !reduce) b.vy = v; }
  function speak(b, text, life) { b.sayT = life || Math.max(2.8, text.length * 0.085); b.say.textContent = text; }
  const clampX = (x) => Math.max(EDGE, Math.min(W - BW - EDGE, x));
  function walkTo(b, tx) { b.tx = clampX(tx); b.dir = b.tx >= b.x ? 1 : -1; b.act = 'walk'; }
  function place(b) {
    const x = Math.round(b.x), y = Math.round(b.y);
    b.a.style.transform = 'translate3d(' + x + 'px,' + (-y) + 'px,0)';
    const on = b.sayT > 0;
    b.say.classList.toggle('on', on);
    if (on) {
      const w = b.say.offsetWidth;
      const sx = Math.max(4, Math.min(W - w - 4, x + BW / 2 - w / 2));
      b.say.style.transform = 'translate3d(' + Math.round(sx) + 'px,' + (-(BH + b.tall * S + 6 + y)) + 'px,0)';
    }
  }

  function begin(b, id, quiet) {
    const A = ACTS[id];
    if (!A || (A.who && A.who !== b.id)) return false;
    b.todo = id; b.t = 0; b.dur = A.dur ? rnd(A.dur[0], A.dur[1]) : 0; b.tall = A.tall || 0;
    b.last = id; b.since = 0; b.act = 'idle'; b.look = 0; b.wave = 0; b.series = [0]; b.q = -1;
    if (A.move) walkTo(b, b.x < (W - BW) / 2 ? W : 0);
    const lines = A.say && (A.say[b.id] || A.say);
    if (!quiet && lines && !b.hot) speak(b, pick(lines));
    return true;
  }
  function finish(b) {
    const id = b.todo, s = b.series;
    b.todo = null; b.tall = 0; b.act = 'idle'; b.actT = rnd(1.2, 2.6); b.q = -1;
    if (b.hot) return;
    if (id === 'phone') { const up = s[s.length - 1] >= s[0]; speak(b, up ? 'green candle. nice.' : 'red candle. next window.'); if (up) hop(b, 140); }
    else if (id === 'coin') speak(b, Math.random() < 0.5 ? "heads. I'm in." : 'tails. I wait.');
    else if (id === 'flower') { speak(b, 'see? sure things grow.'); hop(b, 110); }
    else if (id === 'sleep') speak(b, pick(['good nap.', 'back to work.']));
    else if (id === 'charge') speak(b, '100%.');
  }
  function choose(b) {
    const night = isNight();
    const bag = [];
    for (const id of LIST) {
      const A = ACTS[id];
      if ((A.who && A.who !== b.id) || id === b.last) continue;
      const n = id === 'sleep' ? (night ? 7 : 1) : A.who ? 2 : 1;      // their own hobbies come up more often
      for (let i = 0; i < n; i++) bag.push(id);
    }
    return pick(bag);
  }

  function tick(dt) {
    meetT -= dt;
    for (const b of bots) {
      b.blink -= dt; if (b.blink < -0.1) b.blink = rnd(2, 5);
      if (b.wave > 0) b.wave -= dt;
      if (b.five > 0) b.five -= dt;
      if (b.sayT > 0 && !(b.hot && b.sayT > 50)) b.sayT -= dt;
      if (b.y > 0 || b.vy > 0) {                       // hopping
        b.y += b.vy * dt; b.vy -= 700 * dt;
        if (b.y <= 0) { b.y = 0; b.vy = 0; }
      }
      if (b.todo) {
        b.t += dt;
        if (b.todo === 'phone') {
          b.seriesT -= dt;
          if (b.seriesT < 0) { b.seriesT = 0.3; b.series.push(b.series[b.series.length - 1] + rnd(-1, 1)); if (b.series.length > 9) b.series.shift(); }
        }
        if (!ACTS[b.todo].move && b.t > b.dur) finish(b);
      }
      if (b.hot) continue;                             // stand still under the pointer
      if (b.act === 'walk') {
        const d = b.tx - b.x, sp = b.speed * dt * ((b.todo && ACTS[b.todo].move) || 1);
        b.step += dt * 6;
        if (Math.abs(d) <= sp) {
          b.x = b.tx; b.act = 'idle'; b.actT = rnd(1.5, 5); b.look = 0;
          if (b.todo && ACTS[b.todo].move) finish(b);
        } else b.x += Math.sign(d) * sp;
      } else if (!b.todo) {
        b.actT -= dt;
        if (b.actT < 0) {
          const r = Math.random();
          if (r < Math.min(0.75, 0.22 + 0.2 * b.since)) begin(b, choose(b));
          else {
            b.since++;
            if (r > 0.92) { b.look = pick([-1, 1]); b.actT = rnd(1, 2.2); }       // look around
            else if (r > 0.86) { hop(b, 130); b.actT = rnd(0.8, 1.6); }           // little hop
            else walkTo(b, Math.random() < 0.25 ? b.x + rnd(-120, 120) : rnd(EDGE, W - BW - EDGE));
          }
        }
      }
      b.talkT -= dt;
      if (b.talkT < 0 && b.sayT <= 0 && !b.todo) { speak(b, pick(b.lines)); b.talkT = rnd(20, 40); }
    }
    // when they come close with nothing else on, they stop and do something together
    const gap = Math.abs(kal.x - poly.x);
    if (meetT < 0 && !kal.hot && !poly.hot && !kal.todo && !poly.todo && gap < BW * 2.2 && gap > BW * 1.3) {
      meetT = rnd(30, 55);
      const r = Math.random();
      for (const b of bots) {
        const o = b === kal ? poly : kal;
        b.side = o.x > b.x ? 1 : -1; b.act = 'idle'; b.actT = rnd(2.6, 3.6); b.look = b.side; b.talkT = Math.max(b.talkT, 8);
      }
      if (r < 0.4) {
        kal.wave = poly.wave = 1.6;
        speak(kal, pick(['hi poly!', "how's the weather?", 'hey poly.']), 2.2);
        setTimeout(() => { if (!poly.hot) speak(poly, pick(['hey kal!', "how's bitcoin?", 'hi kal.']), 2.2); }, 900);
      } else if (r < 0.7) {
        kal.five = poly.five = 1.3; hop(kal, 120); hop(poly, 120);
        speak(kal, 'up top!', 1.8);
        setTimeout(() => { if (!poly.hot) speak(poly, 'nice one.', 1.8); }, 700);
      } else {
        begin(kal, 'jungle', true); begin(poly, 'twostep', true); kal.dur = poly.dur = 7;
        speak(kal, 'back to back?', 2.2);
        setTimeout(() => { if (!poly.hot) speak(poly, "you take jungle, I'll take garage.", 3); }, 900);
      }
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
    for (const b of bots) { b.x = clampX(b.x); b.tx = clampX(b.tx); if (reduce) place(b); }
  }

  W = document.documentElement.clientWidth || window.innerWidth;
  kal.x = clampX(W * 0.18 - BW / 2); poly.x = clampX(W * 0.78 - BW / 2);
  // room at the very end of the page, so the last lines are never under a bot
  const pad = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
  document.body.style.paddingBottom = (pad + BH + 8) + 'px';
  for (const b of bots) { draw(b); place(b); }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  // coming back with the browser's Back button: clear the hover state the click left behind
  window.addEventListener('pageshow', () => { for (const b of bots) { b.hot = false; b.sayT = 0; b.q = -1; } start(); });
  window.Walkers = {
    list: LIST,
    act(who, id) { const b = who === 'poly' ? poly : kal; if (b.todo) finish(b); return begin(b, id); },
  };
  start();
})();
