// Morning Buddy mini games: twelve short one-level games, each drawn on a
// canvas. Written in plain ES5 so it runs on an iPhone 6 (iOS 12 Safari).
// Every game works in a logical space whose short side is 360 units.
(function () {
  'use strict';

  var LIST = [];
  function def(o) { LIST.push(o); }
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var FONT = '-apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif';

  // ------------------------------------------------------------ helpers
  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function text(g, s, x, y, size, color, align, weight) {
    g.font = (weight || '700') + ' ' + size + 'px ' + FONT;
    g.fillStyle = color || '#fff';
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
  }
  function circle(g, x, y, r, color) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = randInt(i + 1), t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function hearts(n) { var s = ''; for (var i = 0; i < n; i++) s += '❤️'; return s; }

  // Emoji are drawn once into small canvases, then copied: much faster on old phones.
  function makeEmoji(scale) {
    var cache = {};
    return function (g, ch, x, y, size, flip, rot) {
      var key = ch + '|' + Math.round(size);
      var c = cache[key];
      if (!c) {
        var px = Math.max(4, Math.ceil(size * 1.3 * scale * DPR));
        c = document.createElement('canvas');
        c.width = c.height = px;
        var cg = c.getContext('2d');
        cg.font = Math.round(size * scale * DPR) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        cg.textAlign = 'center';
        cg.textBaseline = 'middle';
        cg.fillText(ch, px / 2, px / 2 + px * 0.04);
        cache[key] = c;
      }
      var s = size * 1.3;
      if (flip || rot) {
        g.save();
        g.translate(x, y);
        if (rot) g.rotate(rot);
        if (flip) g.scale(-1, 1);
        g.drawImage(c, -s / 2, -s / 2, s, s);
        g.restore();
      } else {
        g.drawImage(c, x - s / 2, y - s / 2, s, s);
      }
    };
  }

  // ------------------------------------------------------------ styles
  var css = [
    '.gm{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;background:#111;}',
    '.gmBar{flex-shrink:0;-webkit-flex-shrink:0;height:46px;display:flex;align-items:center;padding:0 10px 0 74px;background:#1f2937;color:#fff;font-size:16px;font-weight:700;}',
    '.gmTitle{white-space:nowrap;overflow:hidden;}',
    '@media (max-width:520px){.gmName{display:none;}}',
    '.gmScore{flex:1;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fde68a;padding:0 6px;}',
    '.gmTime{white-space:nowrap;color:#a5f3fc;margin-right:8px;}',
    '.gmExit{white-space:nowrap;padding:7px 12px;border-radius:99px;background:#374151;color:#fff;font-size:14px;}',
    '.gmExit.sure{background:#dc2626;}',
    '.gmField{position:relative;flex:1;min-height:0;overflow:hidden;}',
    '.gmField canvas{position:absolute;top:0;left:0;display:block;}',
    '.gmOver{position:absolute;top:0;left:0;right:0;bottom:0;display:none;flex-direction:column;align-items:center;justify-content:center;',
    'background:rgba(0,0,0,0.62);color:#fff;text-align:center;padding:20px;box-sizing:border-box;}',
    '.gmOver.on{display:flex;}',
    '.gmBig{font-size:64px;line-height:1.1;}',
    '.gmHead{font-size:30px;font-weight:800;margin-top:8px;}',
    '.gmMsg{font-size:19px;margin-top:10px;max-width:420px;line-height:1.35;color:#e5e7eb;}',
    '.gmBtn{margin-top:22px;padding:16px 44px;border-radius:99px;background:#22c55e;color:#fff;font-size:24px;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,0.4);}',
    '.gmMenu{position:absolute;top:0;left:0;right:0;bottom:0;overflow-y:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#4c1d95,#7c3aed);',
    'padding:16px 12px 30px;box-sizing:border-box;color:#fff;text-align:center;}',
    '.gmMenu h1{font-size:26px;margin:8px 0 4px;}',
    '.gmMenu p{margin:0 0 12px;color:#ddd6fe;font-size:15px;}',
    '.gmGrid{display:flex;flex-wrap:wrap;justify-content:center;}',
    '.gmTile{width:140px;margin:6px;padding:14px 6px;border-radius:16px;background:rgba(255,255,255,0.16);font-size:17px;font-weight:700;}',
    '.gmTile b{display:block;font-size:44px;line-height:1.2;margin-bottom:4px;}',
    '.gmClose{display:inline-block;margin-top:18px;padding:12px 34px;border-radius:99px;background:#fff;color:#4c1d95;font-size:18px;font-weight:800;}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  // ------------------------------------------------------------ engine
  // opts: { onExit: fn, exitLabel: text, confirmExit: bool }
  function run(host, game, opts) {
    opts = opts || {};
    var root = el('div', 'gm');
    var bar = el('div', 'gmBar');
    var title = el('div', 'gmTitle', game.emoji);
    title.appendChild(el('span', 'gmName', ' ' + game.name));
    var scoreEl = el('div', 'gmScore', '');
    var timeEl = el('div', 'gmTime', '');
    bar.appendChild(title);
    bar.appendChild(scoreEl);
    bar.appendChild(timeEl);
    if (opts.onExit) {
      var exit = el('div', 'gmExit', opts.exitLabel || '✕ Back');
      var sureUntil = 0;
      exit.addEventListener('click', function () {
        if (opts.confirmExit && Date.now() > sureUntil) {
          sureUntil = Date.now() + 3000;
          exit.className = 'gmExit sure';
          exit.textContent = 'Tap again to stop';
          setTimeout(function () {
            if (!dead) { exit.className = 'gmExit'; exit.textContent = opts.exitLabel || '✕ Back'; }
          }, 3000);
          return;
        }
        opts.onExit();
      });
      bar.appendChild(exit);
    }
    var field = el('div', 'gmField');
    var cv = document.createElement('canvas');
    var over = el('div', 'gmOver');
    field.appendChild(cv);
    field.appendChild(over);
    root.appendChild(bar);
    root.appendChild(field);
    host.appendChild(root);

    var g = cv.getContext('2d');
    var W, H, S, cw, ch, inst, state, raf, dead = false, last = 0, emoji, token = 0, frozen = false;

    function measure() {
      cw = field.clientWidth || window.innerWidth;
      ch = field.clientHeight || (window.innerHeight - 46);
      S = Math.min(cw, ch) / 360;
      W = cw / S;
      H = ch / S;
      cv.width = Math.round(cw * DPR);
      cv.height = Math.round(ch * DPR);
      cv.style.width = cw + 'px';
      cv.style.height = ch + 'px';
      emoji = makeEmoji(S);
    }

    function overlay(big, head, msg, btn, onBtn) {
      over.innerHTML = '';
      over.appendChild(el('div', 'gmBig', big));
      over.appendChild(el('div', 'gmHead', head));
      if (msg) over.appendChild(el('div', 'gmMsg', msg));
      if (btn) {
        var b = el('div', 'gmBtn', btn);
        b.addEventListener('click', function (e) { e.stopPropagation(); onBtn(); });
        over.appendChild(b);
      }
      over.className = 'gmOver on';
    }

    function newGame() {
      token++;
      var my = token;
      scoreEl.textContent = '';
      var api = {
        W: W, H: H, scale: S, rr: rr, text: text, circle: circle, rand: rand, randInt: randInt,
        shuffle: shuffle, clamp: clamp, hearts: hearts,
        emoji: function (gg, c, x, y, s, f, r) { emoji(gg, c, x, y, s, f, r); },
        score: function (t) { if (my === token) scoreEl.textContent = t; },
        win: function (msg) { if (my === token) end(true, msg); },
        lose: function (msg) { if (my === token) end(false, msg); }
      };
      inst = game.make(api);
      state = 'ready';
      overlay(game.emoji, game.name, game.how, '▶ Play', function () {
        over.className = 'gmOver';
        state = 'play';
        if (inst.start) inst.start();
      });
    }

    function end(won, msg) {
      if (state !== 'play') return;
      state = 'over';
      setTimeout(function () {
        if (dead || frozen) return;
        overlay(won ? '🎉' : '💥', won ? 'You did it!' : 'Oh no!', msg || '', won ? 'Play again' : 'Try again', newGame);
      }, 700);
    }

    function frame(t) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      if (state === 'play' && inst.update) inst.update(dt);
      g.setTransform(DPR, 0, 0, DPR, 0, 0);
      g.clearRect(0, 0, cw, ch);
      g.setTransform(S * DPR, 0, 0, S * DPR, 0, 0);
      inst.draw(g);
    }

    // ---- input
    var sx = 0, sy = 0, isDown = false;
    function pt(e) {
      var t = e.changedTouches ? e.changedTouches[0] : e;
      var r = cv.getBoundingClientRect();
      return { x: (t.clientX - r.left) / S, y: (t.clientY - r.top) / S };
    }
    function down(e) {
      e.preventDefault();
      if (state !== 'play') return;
      var p = pt(e);
      isDown = true;
      sx = p.x;
      sy = p.y;
      if (inst.down) inst.down(p.x, p.y);
    }
    function move(e) {
      e.preventDefault();
      if (state !== 'play' || !isDown) return;
      var p = pt(e);
      if (inst.move) inst.move(p.x, p.y);
    }
    function up(e) {
      e.preventDefault();
      if (!isDown) return;
      isDown = false;
      if (state !== 'play') return;
      var p = pt(e);
      if (inst.up) inst.up(p.x, p.y);
      var dx = p.x - sx, dy = p.y - sy;
      if (Math.sqrt(dx * dx + dy * dy) > 26) {
        if (inst.swipe) inst.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      } else if (inst.tap) {
        inst.tap(sx, sy);
      }
    }
    var KEYS = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 32: 'space' };
    function key(e) {
      var k = KEYS[e.keyCode];
      if (!k || state !== 'play') return;
      e.preventDefault();
      if (inst.key) inst.key(k);
      else if (inst.swipe && k !== 'space') inst.swipe(k);
    }
    function mmove(e) { if (isDown) move(e); }
    cv.addEventListener('touchstart', down);
    cv.addEventListener('touchmove', move);
    cv.addEventListener('touchend', up);
    cv.addEventListener('touchcancel', up);
    cv.addEventListener('mousedown', down);
    window.addEventListener('mousemove', mmove);
    window.addEventListener('mouseup', up);
    document.addEventListener('keydown', key);

    var lastW = 0, lastH = 0;
    function resized() {
      if (dead) return;
      var nw = field.clientWidth, nh = field.clientHeight;
      if (Math.abs(nw - lastW) < 2 && Math.abs(nh - lastH) < 2) return;
      lastW = nw;
      lastH = nh;
      measure();
      if (!frozen) newGame();
    }
    window.addEventListener('resize', resized);

    measure();
    lastW = field.clientWidth;
    lastH = field.clientHeight;
    newGame();
    raf = requestAnimationFrame(frame);

    return {
      setTime: function (t) { timeEl.textContent = t; },
      // shows a final message and stops the game (used when play time is over)
      finish: function (big, head, msg) {
        frozen = true;
        state = 'over';
        overlay(big, head, msg);
      },
      destroy: function () {
        dead = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('mousemove', mmove);
        window.removeEventListener('mouseup', up);
        window.removeEventListener('resize', resized);
        document.removeEventListener('keydown', key);
        if (root.parentNode) root.parentNode.removeChild(root);
      },
      _inst: function () { return inst; },
      _state: function () { return state; }
    };
  }

  function menu(host, onPick, onClose) {
    var m = el('div', 'gmMenu');
    m.appendChild(el('h1', null, '🎮 Mini games'));
    m.appendChild(el('p', null, 'Grown-up preview: try any game. One of these is picked each day after the checklist.'));
    var grid = el('div', 'gmGrid');
    LIST.forEach(function (gm) {
      var t = el('div', 'gmTile');
      t.appendChild(el('b', null, gm.emoji));
      t.appendChild(document.createTextNode(gm.name));
      t.addEventListener('click', function () { onPick(gm.id); });
      grid.appendChild(t);
    });
    m.appendChild(grid);
    var c = el('div', 'gmClose', 'Back to Morning Buddy');
    c.addEventListener('click', onClose);
    m.appendChild(c);
    host.appendChild(m);
  }

  function find(id) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i];
    return null;
  }

  // ================================================================ GAMES

  // ------------------------------------------------------------ 1. Word Rescue (letter guessing)
  def({
    id: 'words', name: 'Word Rescue', emoji: '🎈',
    how: 'Guess the secret word one letter at a time. Each wrong letter pops a balloon! Solve 5 words to finish.',
    make: function (A) {
      var W = A.W, H = A.H;
      var BANK = {
        'an animal': ['TIGER', 'RABBIT', 'TURTLE', 'MONKEY', 'PENGUIN', 'ZEBRA', 'DOLPHIN', 'GIRAFFE', 'PARROT',
                      'HAMSTER', 'SHARK', 'KOALA', 'LIZARD', 'OCTOPUS', 'CHEETAH', 'SQUIRREL'],
        'a food': ['PIZZA', 'BANANA', 'PANCAKE', 'COOKIE', 'TACO', 'APPLE', 'CARROT', 'WAFFLE', 'NOODLES',
                   'CHEESE', 'POPCORN', 'BURRITO', 'MUFFIN', 'PRETZEL', 'SANDWICH'],
        'a thing': ['ROCKET', 'BICYCLE', 'CASTLE', 'ROBOT', 'PLANET', 'BALLOON', 'PIRATE', 'DRAGON', 'JUNGLE',
                    'VOLCANO', 'RAINBOW', 'TRAIN', 'TREASURE', 'LIGHTNING', 'SNOWMAN', 'BACKPACK'],
        'a sport': ['SOCCER', 'TENNIS', 'HOCKEY', 'KARATE', 'BASEBALL', 'SKATING', 'BOWLING', 'SWIMMING']
      };
      var cats = Object.keys(BANK), rounds = [], used = {};
      while (rounds.length < 5) {
        var c = cats[A.randInt(cats.length)], w = BANK[c][A.randInt(BANK[c].length)];
        if (!used[w]) { used[w] = 1; rounds.push([c, w]); }
      }
      var r = 0, guessed = {}, wrong = 0, saved = 0, pause = 0, status = '', MAXW = 6;
      var KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      var cols = 7, gap = 6, kw = (W - 16 - gap * (cols - 1)) / cols, kh = Math.min(kw * 1.1, H * 0.085);
      var kbTop = H - 10 - 4 * kh - 3 * gap;
      var wordY = kbTop - Math.max(34, H * 0.08);
      var hintY = wordY - 38;
      function keyRect(i) {
        var row = Math.floor(i / cols), col = i % cols, n = row === 3 ? 5 : cols;
        var off = (W - (n * kw + (n - 1) * gap)) / 2;
        return { x: off + col * (kw + gap), y: kbTop + row * (kh + gap), w: kw, h: kh };
      }
      function word() { return rounds[Math.min(r, 4)][1]; }
      function solved() {
        var w = word();
        for (var i = 0; i < w.length; i++) if (!guessed[w.charAt(i)]) return false;
        return true;
      }
      function guess(L) {
        if (pause > 0 || guessed[L]) return;
        guessed[L] = true;
        if (word().indexOf(L) < 0) {
          wrong++;
          if (wrong >= MAXW) { status = 'pop'; pause = 2.4; }
        } else if (solved()) { status = 'yay'; saved++; pause = 1.8; }
      }
      A.score('Word 1 of 5');
      return {
        tap: function (x, y) {
          for (var i = 0; i < 26; i++) {
            var k = keyRect(i);
            if (x >= k.x - 2 && x <= k.x + k.w + 2 && y >= k.y - 2 && y <= k.y + k.h + 2) { guess(KEYS[i]); return; }
          }
        },
        key: function () {},
        update: function (dt) {
          if (pause <= 0) return;
          pause -= dt;
          if (pause > 0) return;
          r++;
          if (r >= rounds.length) {
            A.win('You solved ' + saved + ' out of 5 words!');
            return;
          }
          guessed = {};
          wrong = 0;
          status = '';
          A.score('Word ' + (r + 1) + ' of 5');
        },
        draw: function (g) {
          var grd = g.createLinearGradient(0, 0, 0, H);
          grd.addColorStop(0, '#7dd3fc');
          grd.addColorStop(1, '#e0f2fe');
          g.fillStyle = grd;
          g.fillRect(0, 0, W, H);
          // balloons and the bear
          var sceneTop = 14, sceneBot = hintY - 26, sh = sceneBot - sceneTop;
          var bs = Math.min(46, sh * 0.32), bearY = sceneTop + sh * 0.78, bx = W / 2;
          var left = MAXW - wrong;
          if (status === 'pop') {
            A.emoji(g, '🐻', bx, sceneBot - bs * 0.4, bs);
            A.emoji(g, '💥', bx + bs * 0.8, sceneBot - bs * 0.9, bs * 0.7);
          } else {
            var lift = status === 'yay' ? -10 * (1.8 - pause) * 8 : 0;
            for (var i = 0; i < left; i++) {
              var ang = (i - (left - 1) / 2) * 0.32;
              var lx = bx + Math.sin(ang) * sh * 0.55, ly = bearY + lift - Math.cos(ang) * sh * 0.55;
              g.strokeStyle = '#475569';
              g.lineWidth = 1.2;
              g.beginPath();
              g.moveTo(bx, bearY + lift - bs * 0.3);
              g.lineTo(lx, ly + bs * 0.35);
              g.stroke();
              A.emoji(g, '🎈', lx, ly, bs * 0.8);
            }
            A.emoji(g, '🐻', bx, bearY + lift, bs);
            if (status === 'yay') A.text(g, 'Yay! 🎉', bx, sceneTop + 16, 24, '#15803d', 'center', '800');
          }
          // hint and word
          A.text(g, 'Hint: it\'s ' + rounds[Math.min(r, 4)][0], W / 2, hintY, 17, '#1e3a8a', 'center', '600');
          var w = word(), n = w.length, slot = Math.min(36, (W - 20) / n), x0 = (W - slot * n) / 2;
          for (var j = 0; j < n; j++) {
            var L = w.charAt(j), cx = x0 + slot * j + slot / 2;
            g.fillStyle = '#1e3a8a';
            g.fillRect(cx - slot * 0.38, wordY + slot * 0.45, slot * 0.76, 3);
            if (guessed[L]) A.text(g, L, cx, wordY, slot * 0.8, '#0f172a', 'center', '800');
            else if (status === 'pop') A.text(g, L, cx, wordY, slot * 0.8, '#dc2626', 'center', '800');
          }
          // keyboard
          for (var i2 = 0; i2 < 26; i2++) {
            var k = keyRect(i2), K = KEYS[i2], col = '#ffffff', tc = '#1f2937';
            if (guessed[K]) { if (w.indexOf(K) >= 0) { col = '#22c55e'; tc = '#fff'; } else { col = '#94a3b8'; tc = '#e2e8f0'; } }
            A.rr(g, k.x, k.y, k.w, k.h, 8);
            g.fillStyle = col;
            g.fill();
            A.text(g, K, k.x + k.w / 2, k.y + k.h / 2 + 1, Math.min(k.h * 0.55, 24), tc, 'center', '800');
          }
        }
      };
    }
  });

  // ------------------------------------------------------------ 2. Mouse Maze (maze chase)
  def({
    id: 'maze', name: 'Mouse Maze', emoji: '🐭',
    how: 'Swipe to steer the mouse. Eat every crumb, and stay away from the cats! Grab the big cheese and the cats get scared, so you can chase them.',
    make: function (A) {
      var MAP = [
        '#############',
        '#o....#....o#',
        '#.###.#.###.#',
        '#...........#',
        '#.#.#####.#.#',
        '#.#...G...#.#',
        '#.###.#.###.#',
        '#.....G.....#',
        '#.###.#.###.#',
        '#.#...G...#.#',
        '#.#.#####.#.#',
        '#...........#',
        '#.###.#.###.#',
        '#o....P....o#',
        '#############'
      ];
      var R = MAP.length, C = MAP[0].length;
      var cs = Math.min((A.W - 8) / C, (A.H - 8) / R), ox = (A.W - cs * C) / 2, oy = (A.H - cs * R) / 2;
      var wall = [], food = [], left = 0, total, homes = [], pStart = [6, 13];
      for (var r = 0; r < R; r++) {
        wall.push([]);
        food.push([]);
        for (var c = 0; c < C; c++) {
          var ch = MAP[r].charAt(c);
          wall[r].push(ch === '#');
          food[r].push(ch === '.' ? 1 : ch === 'o' ? 2 : 0);
          if (ch === '.' || ch === 'o') left++;
          if (ch === 'G') homes.push([c, r]);
          if (ch === 'P') pStart = [c, r];
        }
      }
      total = left;
      var D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      var REV = { up: 'down', down: 'up', left: 'right', right: 'left' };
      function open(c, r) { return r >= 0 && r < R && c >= 0 && c < C && !wall[r][c]; }
      function canGo(e, d) { return d && open(e.c + D[d][0], e.r + D[d][1]); }
      var me, cats, lives = 3, scared = 0, want = null, dying = 0, eaten = 0, clock = 0;
      function reset() {
        me = { c: pStart[0], r: pStart[1], d: null, t: 0, speed: 4.4 };
        want = null;
        cats = homes.map(function (h, i) { return { c: h[0], r: h[1], d: null, t: 0, wait: 1 + i * 2, home: h }; });
        scared = 0;
      }
      reset();
      function pos(e) {
        var d = e.d ? D[e.d] : [0, 0];
        return { x: e.c + d[0] * e.t, y: e.r + d[1] * e.t };
      }
      function arriveMe() {
        var f = food[me.r][me.c];
        if (!f) return;
        food[me.r][me.c] = 0;
        left--;
        eaten++;
        if (f === 2) scared = 7;
        if (left === 0) A.win('You ate all ' + total + ' crumbs!');
      }
      function chooseMe(e) {
        if (canGo(e, want)) return want;
        if (canGo(e, e.d)) return e.d;
        return null;
      }
      function chooseCat(e) {
        var opts = [], k;
        for (k in D) if (canGo(e, k) && k !== REV[e.d]) opts.push(k);
        if (!opts.length) return REV[e.d];
        if (Math.random() < (scared > 0 ? 0.5 : 0.62)) {
          var best = null, bd = 0, p = pos(me);
          for (var i = 0; i < opts.length; i++) {
            var dd = Math.abs(e.c + D[opts[i]][0] - p.x) + Math.abs(e.r + D[opts[i]][1] - p.y);
            if (scared > 0) dd = -dd;
            if (best === null || dd < bd) { best = opts[i]; bd = dd; }
          }
          return best;
        }
        return opts[A.randInt(opts.length)];
      }
      function step(e, dt, speed, chooser, onArrive) {
        if (!e.d) {
          var nd = chooser(e);
          if (!canGo(e, nd)) return;
          e.d = nd;
          e.t = 0;
        }
        e.t += speed * dt;
        while (e.t >= 1) {
          e.c += D[e.d][0];
          e.r += D[e.d][1];
          e.t -= 1;
          if (onArrive) onArrive();
          var n2 = chooser(e);
          if (canGo(e, n2)) e.d = n2;
          else { e.d = null; e.t = 0; break; }
        }
      }
      function turn(d) {
        want = d;
        if (me.d && d === REV[me.d] && me.t > 0) {
          me.c += D[me.d][0];
          me.r += D[me.d][1];
          me.t = 1 - me.t;
          me.d = d;
        }
      }
      function hud() { A.score('🧀 ' + eaten + '/' + total + '  ' + A.hearts(lives)); }
      hud();
      return {
        swipe: turn,
        update: function (dt) {
          clock += dt;
          if (dying > 0) {
            dying -= dt;
            if (dying <= 0) { if (lives <= 0) A.lose('The cats caught you. Try again!'); else reset(); }
            return;
          }
          if (scared > 0) scared -= dt;
          step(me, dt, me.speed, chooseMe, arriveMe);
          for (var i = 0; i < cats.length; i++) {
            var k = cats[i];
            if (k.wait > 0) { k.wait -= dt; continue; }
            step(k, dt, scared > 0 ? 2.3 : 3.1, chooseCat);
            var a = pos(me), b = pos(k);
            if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 0.7) {
              if (scared > 0) {
                k.c = k.home[0]; k.r = k.home[1]; k.d = null; k.t = 0; k.wait = 3;
              } else {
                lives--;
                dying = 1.3;
              }
            }
          }
          hud();
        },
        draw: function (g) {
          g.fillStyle = '#0b1030';
          g.fillRect(0, 0, A.W, A.H);
          for (var r = 0; r < R; r++) {
            for (var c = 0; c < C; c++) {
              var x = ox + c * cs, y = oy + r * cs;
              if (wall[r][c]) {
                A.rr(g, x + 1, y + 1, cs - 2, cs - 2, cs * 0.25);
                g.fillStyle = '#4f6bed';
                g.fill();
              } else if (food[r][c] === 1) {
                A.circle(g, x + cs / 2, y + cs / 2, cs * 0.11, '#fde68a');
              } else if (food[r][c] === 2) {
                A.emoji(g, '🧀', x + cs / 2, y + cs / 2, cs * (0.62 + 0.08 * Math.sin(clock * 6)));
              }
            }
          }
          var p = pos(me);
          if (!(dying > 0 && Math.floor(dying * 8) % 2)) {
            A.emoji(g, '🐭', ox + (p.x + 0.5) * cs, oy + (p.y + 0.5) * cs, cs * 0.9, me.d === 'right');
          }
          for (var i = 0; i < cats.length; i++) {
            var q = pos(cats[i]);
            var face = scared > 0 && (scared > 2 || Math.floor(scared * 6) % 2) ? '🙀' : '🐱';
            A.emoji(g, face, ox + (q.x + 0.5) * cs, oy + (q.y + 0.5) * cs, cs * 0.9);
          }
        }
      };
    }
  });

  // ------------------------------------------------------------ 3. Block Drop (falling blocks)
  def({
    id: 'blocks', name: 'Block Drop', emoji: '🧱',
    how: 'Fit the falling blocks together. Fill a whole row to clear it. Clear 15 rows to win! Tap the board to turn a block.',
    make: function (A) {
      var W = A.W, H = A.H, COLS = 10, ROWS = 18, GOAL = 15;
      var land = W > H * 1.25;
      var cs, ox, oy, btns = [];
      if (land) {
        cs = Math.floor((H - 12) / ROWS);
        ox = (W - cs * COLS) / 2;
        oy = 6;
        var bw = Math.min(110, ox - 20), bh = (H - 40) / 2;
        btns.push({ a: 'left', l: '◀', x: 10, y: 14, w: bw, h: bh });
        btns.push({ a: 'down', l: '▼', x: 10, y: 26 + bh, w: bw, h: bh });
        btns.push({ a: 'rot', l: '⟳', x: W - 10 - bw, y: 14, w: bw, h: bh });
        btns.push({ a: 'right', l: '▶', x: W - 10 - bw, y: 26 + bh, w: bw, h: bh });
      } else {
        var bH = Math.min(70, H * 0.12);
        cs = Math.floor(Math.min((W - 16) / COLS, (H - bH - 26) / ROWS));
        ox = (W - cs * COLS) / 2;
        oy = 8;
        var y = H - bH - 8, w4 = (W - 16 - 18) / 4;
        ['left', 'rot', 'down', 'right'].forEach(function (a, i) {
          btns.push({ a: a, l: { left: '◀', rot: '⟳', down: '▼', right: '▶' }[a], x: 8 + i * (w4 + 6), y: y, w: w4, h: bH });
        });
      }
      var SH = [
        [4, [[0, 1], [1, 1], [2, 1], [3, 1]], '#22d3ee'],
        [2, [[0, 0], [1, 0], [0, 1], [1, 1]], '#facc15'],
        [3, [[1, 0], [0, 1], [1, 1], [2, 1]], '#a855f7'],
        [3, [[1, 0], [2, 0], [0, 1], [1, 1]], '#22c55e'],
        [3, [[0, 0], [1, 0], [1, 1], [2, 1]], '#ef4444'],
        [3, [[0, 0], [0, 1], [1, 1], [2, 1]], '#3b82f6'],
        [3, [[2, 0], [0, 1], [1, 1], [2, 1]], '#f97316']
      ];
      var board = [], lines = 0, piece, fallT = 0, held = null, bag = [], flash = 0;
      for (var r = 0; r < ROWS; r++) { board.push([]); for (var c = 0; c < COLS; c++) board[r].push(null); }
      function fits(cells, px, py) {
        for (var i = 0; i < cells.length; i++) {
          var x = px + cells[i][0], y = py + cells[i][1];
          if (x < 0 || x >= COLS || y >= ROWS) return false;
          if (y >= 0 && board[y][x]) return false;
        }
        return true;
      }
      function spawn() {
        if (!bag.length) bag = A.shuffle([0, 1, 2, 3, 4, 5, 6]);
        var s = SH[bag.pop()];
        piece = { n: s[0], cells: s[1].map(function (p) { return [p[0], p[1]]; }), color: s[2], x: Math.floor((COLS - s[0]) / 2), y: -1 };
        if (!fits(piece.cells, piece.x, piece.y)) { piece = null; A.lose('The blocks reached the top. You cleared ' + lines + ' rows.'); }
      }
      function lock() {
        for (var i = 0; i < piece.cells.length; i++) {
          var y = piece.y + piece.cells[i][1];
          if (y < 0) { piece = null; A.lose('The blocks reached the top. You cleared ' + lines + ' rows.'); return; }
          board[y][piece.x + piece.cells[i][0]] = piece.color;
        }
        var cleared = 0;
        for (var r = ROWS - 1; r >= 0; r--) {
          var full = true;
          for (var c = 0; c < COLS; c++) if (!board[r][c]) full = false;
          if (full) {
            board.splice(r, 1);
            var row = [];
            for (c = 0; c < COLS; c++) row.push(null);
            board.unshift(row);
            r++;
            cleared++;
          }
        }
        if (cleared) { lines += cleared; flash = 0.25; }
        A.score('Rows ' + Math.min(lines, GOAL) + ' / ' + GOAL);
        if (lines >= GOAL) { piece = null; A.win('You cleared ' + GOAL + ' rows!'); return; }
        spawn();
      }
      function act(a) {
        if (!piece) return;
        if (a === 'left' || a === 'right') {
          var dx = a === 'left' ? -1 : 1;
          if (fits(piece.cells, piece.x + dx, piece.y)) piece.x += dx;
        } else if (a === 'down') {
          if (fits(piece.cells, piece.x, piece.y + 1)) { piece.y++; fallT = 0; } else lock();
        } else if (a === 'rot') {
          var n = piece.n, rot = piece.cells.map(function (p) { return [n - 1 - p[1], p[0]]; });
          var kicks = [0, -1, 1, -2, 2];
          for (var i = 0; i < kicks.length; i++) {
            if (fits(rot, piece.x + kicks[i], piece.y)) { piece.cells = rot; piece.x += kicks[i]; return; }
          }
        } else if (a === 'drop') {
          while (fits(piece.cells, piece.x, piece.y + 1)) piece.y++;
          lock();
        }
      }
      function hit(x, y) {
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
        }
        return null;
      }
      spawn();
      A.score('Rows 0 / ' + GOAL);
      function cell(g, x, y, color, ghost) {
        var px = ox + x * cs, py = oy + y * cs;
        if (ghost) {
          g.strokeStyle = color;
          g.lineWidth = 2;
          g.strokeRect(px + 2, py + 2, cs - 4, cs - 4);
          return;
        }
        A.rr(g, px + 1, py + 1, cs - 2, cs - 2, cs * 0.2);
        g.fillStyle = color;
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.fillRect(px + 3, py + 3, cs - 6, cs * 0.22);
      }
      return {
        down: function (x, y) {
          var b = hit(x, y);
          if (b) { act(b.a); held = b.a === 'rot' ? null : { a: b.a, t: 0.28 }; }
        },
        up: function () { held = null; },
        tap: function (x, y) {
          if (!hit(x, y) && x >= ox && x <= ox + cs * COLS && y >= oy && y <= oy + cs * ROWS) act('rot');
        },
        key: function (k) { act(k === 'up' ? 'rot' : k === 'space' ? 'drop' : k); },
        update: function (dt) {
          if (flash > 0) flash -= dt;
          if (!piece) return;
          if (held) {
            held.t -= dt;
            if (held.t <= 0) { act(held.a); held.t = held.a === 'down' ? 0.05 : 0.09; }
          }
          fallT += dt;
          var speed = Math.max(0.16, 0.75 - lines * 0.035);
          if (fallT >= speed) { fallT = 0; act('down'); }
        },
        draw: function (g) {
          g.fillStyle = '#0f172a';
          g.fillRect(0, 0, W, H);
          g.fillStyle = flash > 0 ? '#334155' : '#1e293b';
          g.fillRect(ox, oy, cs * COLS, cs * ROWS);
          g.strokeStyle = 'rgba(255,255,255,0.05)';
          g.lineWidth = 1;
          for (var c = 1; c < COLS; c++) { g.beginPath(); g.moveTo(ox + c * cs, oy); g.lineTo(ox + c * cs, oy + ROWS * cs); g.stroke(); }
          for (var r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) if (board[r][c]) cell(g, c, r, board[r][c]);
          if (piece) {
            var gy = piece.y;
            while (fits(piece.cells, piece.x, gy + 1)) gy++;
            for (var i = 0; i < 4; i++) {
              var p = piece.cells[i];
              if (gy + p[1] >= 0) cell(g, piece.x + p[0], gy + p[1], piece.color, true);
            }
            for (i = 0; i < 4; i++) {
              var q = piece.cells[i];
              if (piece.y + q[1] >= 0) cell(g, piece.x + q[0], piece.y + q[1], piece.color);
            }
          }
          for (var b = 0; b < btns.length; b++) {
            var bt = btns[b];
            A.rr(g, bt.x, bt.y, bt.w, bt.h, 14);
            g.fillStyle = held && held.a === bt.a ? '#64748b' : '#334155';
            g.fill();
            A.text(g, bt.l, bt.x + bt.w / 2, bt.y + bt.h / 2, Math.min(bt.h, bt.w) * 0.5, '#fff');
          }
        }
      };
    }
  });

  // ------------------------------------------------------------ 4. Paddle Rally (paddle game)
  def({
    id: 'paddle', name: 'Paddle Rally', emoji: '🏓',
    how: 'Slide your finger to move your paddle at the bottom. Get the ball past the robot. First to 7 points wins!',
    make: function (A) {
      var W = A.W, H = A.H, GOAL = 7;
      var pw = Math.max(70, W * 0.24), ph = 12, br = 9;
      var me = { x: W / 2 }, cpu = { x: W / 2 };
      var ball, my = 0, them = 0, wait = 1, target = W / 2, serveDown = true;
      function serve() {
        var sp = 230, ang = A.rand(-0.5, 0.5);
        ball = { x: W / 2, y: H / 2, vx: Math.sin(ang) * sp, vy: (serveDown ? 1 : -1) * Math.cos(ang) * sp, sp: sp };
        wait = 1;
      }
      serve();
      function hud() { A.score('You ' + my + ' – ' + them + ' Robot'); }
      hud();
      function bounce(px, dir) {
        var off = A.clamp((ball.x - px) / (pw / 2), -1, 1);
        ball.sp = Math.min(520, ball.sp * 1.05);
        var ang = off * 1.0;
        ball.vx = Math.sin(ang) * ball.sp;
        ball.vy = dir * Math.cos(ang) * ball.sp;
      }
      function point(mine) {
        if (mine) my++; else them++;
        hud();
        serveDown = !mine;
        if (my >= GOAL) { A.win('You beat the robot ' + my + ' to ' + them + '!'); return; }
        if (them >= GOAL) { A.lose('The robot won ' + them + ' to ' + my + '.'); return; }
        serve();
      }
      return {
        down: function (x) { target = x; },
        move: function (x) { target = x; },
        key: function (k) { if (k === 'left') target = me.x - 40; if (k === 'right') target = me.x + 40; },
        update: function (dt) {
          me.x += (A.clamp(target, pw / 2, W - pw / 2) - me.x) * Math.min(1, dt * 18);
          var aim = ball.vy < 0 ? ball.x : W / 2;
          var cs = 150 + Math.min(my, them + 1) * 18;
          var d = aim - cpu.x;
          cpu.x += A.clamp(d, -cs * dt, cs * dt);
          cpu.x = A.clamp(cpu.x, pw / 2, W - pw / 2);
          if (wait > 0) { wait -= dt; return; }
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;
          if (ball.x < br) { ball.x = br; ball.vx = Math.abs(ball.vx); }
          if (ball.x > W - br) { ball.x = W - br; ball.vx = -Math.abs(ball.vx); }
          var myY = H - 34, cpuY = 34;
          if (ball.vy > 0 && ball.y + br >= myY && ball.y + br <= myY + ph + 14 && Math.abs(ball.x - me.x) < pw / 2 + br) bounce(me.x, -1);
          if (ball.vy < 0 && ball.y - br <= cpuY + ph && ball.y - br >= cpuY - 14 && Math.abs(ball.x - cpu.x) < pw / 2 + br) bounce(cpu.x, 1);
          if (ball.y > H + 20) point(false);
          else if (ball.y < -20) point(true);
        },
        draw: function (g) {
          g.fillStyle = '#065f46';
          g.fillRect(0, 0, W, H);
          g.strokeStyle = 'rgba(255,255,255,0.35)';
          g.lineWidth = 3;
          g.setLineDash([12, 10]);
          g.beginPath();
          g.moveTo(0, H / 2);
          g.lineTo(W, H / 2);
          g.stroke();
          g.setLineDash([]);
          A.text(g, String(them), W - 30, H / 2 - 30, 34, 'rgba(255,255,255,0.4)');
          A.text(g, String(my), W - 30, H / 2 + 30, 34, 'rgba(255,255,255,0.4)');
          A.rr(g, cpu.x - pw / 2, 34, pw, ph, 6);
          g.fillStyle = '#f87171';
          g.fill();
          A.rr(g, me.x - pw / 2, H - 34, pw, ph, 6);
          g.fillStyle = '#facc15';
          g.fill();
          A.emoji(g, '🤖', cpu.x, 16, 18);
          A.circle(g, ball.x, ball.y, br, '#fff');
        }
      };
    }
  });

  // ------------------------------------------------------------ 5. Sky Hopper (tap to fly)
  def({
    id: 'hopper', name: 'Sky Hopper', emoji: '🐤',
    how: 'Tap to flap! Fly the little bird through the gaps between the candy towers. Get through 25 gaps to win.',
    make: function (A) {
      var W = A.W, H = A.H, GOAL = 25, GROUND = 34;
      var bird = { x: W * 0.28, y: H * 0.45, vy: 0 }, R = 13;
      var gap = Math.max(130, (H - GROUND) * 0.3), pw = 58, spacing = Math.max(200, W * 0.55), speed = 120;
      var towers = [], passed = 0, nextX = W + 40, hitT = 0, scroll = 0;
      function addTower(x) {
        var top = 40 + gap / 2, bot = H - GROUND - 40 - gap / 2;
        towers.push({ x: x, cy: A.rand(top, bot), done: false });
      }
      while (nextX < W * 2.5) { addTower(nextX); nextX += spacing; }
      A.score('Gaps 0 / ' + GOAL);
      function flap() { if (!hitT) bird.vy = -285; }
      return {
        start: function () { bird.vy = -200; },
        down: flap,
        key: function (k) { if (k === 'space' || k === 'up') flap(); },
        update: function (dt) {
          bird.vy += 820 * dt;
          bird.y += bird.vy * dt;
          if (bird.y < R) { bird.y = R; bird.vy = 0; }
          if (hitT) {
            hitT += dt;
            if (bird.y > H - GROUND - R) bird.y = H - GROUND - R;
            return;
          }
          var mv = speed * dt;
          scroll += mv;
          for (var i = 0; i < towers.length; i++) {
            var t = towers[i];
            t.x -= mv;
            if (!t.done && t.x + pw / 2 < bird.x - R) {
              t.done = true;
              passed++;
              A.score('Gaps ' + passed + ' / ' + GOAL);
              if (passed >= GOAL) { A.win('You flew through all ' + GOAL + ' gaps!'); return; }
            }
            var inX = Math.abs(bird.x - t.x) < pw / 2 + R - 3;
            if (inX && (bird.y - R + 3 < t.cy - gap / 2 || bird.y + R - 3 > t.cy + gap / 2)) hitT = 0.01;
          }
          if (towers.length && towers[0].x < -pw) towers.shift();
          var lastX = towers.length ? towers[towers.length - 1].x : W;
          if (lastX < W * 1.6) addTower(lastX + spacing);
          if (bird.y > H - GROUND - R) { bird.y = H - GROUND - R; hitT = 0.01; }
          if (hitT) A.lose('Bonk! You made it through ' + passed + ' gaps.');
        },
        draw: function (g) {
          var grd = g.createLinearGradient(0, 0, 0, H);
          grd.addColorStop(0, '#38bdf8');
          grd.addColorStop(1, '#bae6fd');
          g.fillStyle = grd;
          g.fillRect(0, 0, W, H);
          g.fillStyle = 'rgba(255,255,255,0.8)';
          for (var c = 0; c < 4; c++) {
            var cx = ((c * 170 - scroll * 0.3) % (W + 160) + W + 160) % (W + 160) - 80, cy = 50 + c * 37 % 120;
            A.circle(g, cx, cy, 22, 'rgba(255,255,255,0.8)');
            A.circle(g, cx + 22, cy + 4, 18, 'rgba(255,255,255,0.8)');
            A.circle(g, cx - 22, cy + 6, 15, 'rgba(255,255,255,0.8)');
          }
          for (var i = 0; i < towers.length; i++) {
            var t = towers[i], x = t.x - pw / 2, top = t.cy - gap / 2, bot = t.cy + gap / 2;
            g.fillStyle = '#f9a8d4';
            g.fillRect(x, 0, pw, top);
            g.fillRect(x, bot, pw, H - GROUND - bot);
            g.fillStyle = '#ffffff';
            for (var s = 0; s < 3; s++) {
              g.fillRect(x + 8 + s * 18, 0, 6, top);
              g.fillRect(x + 8 + s * 18, bot, 6, H - GROUND - bot);
            }
            A.rr(g, x - 5, top - 16, pw + 10, 16, 8);
            g.fillStyle = '#db2777';
            g.fill();
            A.rr(g, x - 5, bot, pw + 10, 16, 8);
            g.fill();
          }
          g.fillStyle = '#84cc16';
          g.fillRect(0, H - GROUND, W, GROUND);
          g.fillStyle = '#65a30d';
          for (var k = -1; k < W / 24 + 1; k++) g.fillRect(k * 24 - (scroll % 24), H - GROUND, 12, 6);
          A.emoji(g, '🐤', bird.x, bird.y, 30, true, A.clamp(bird.vy / 600, -0.5, 0.9));
        }
      };
    }
  });

  // ------------------------------------------------------------ 6. Rock Launcher (slingshot physics)
  def({
    id: 'launcher', name: 'Rock Launcher', emoji: '🤖',
    how: 'Pull back on the slingshot and let go to fling a rock. Knock the robots off their towers! You have 10 rocks.',
    make: function (A) {
      var W = A.W, H = A.H, GY = H - 34, GRAV = 600, SHOTS = 10;
      var b = Math.round(Math.min(W, H) / 15);
      var sling = { x: Math.max(60, W * 0.14), y: GY - Math.min(110, H * 0.28) };
      var maxPull = 80, maxV = Math.sqrt(GRAV * (W - sling.x)) * 1.12;
      var bodies = [], booms = [], shots = SHOTS, rock = null, aim = null, robotsLeft = 0, endT = 0, ended = false;
      function box(x, y, kind) {
        bodies.push({ x: x, y: y, w: b, h: b, vx: 0, vy: 0, kind: kind, alive: true, high: y < GY - b - 1 });
        if (kind === 'bot') robotsLeft++;
      }
      // a robot sits on top of each tower; knocking it to the ground counts as a bonk
      function tower(cx, cols, rows) {
        var x0 = cx - (cols * (b + 2)) / 2;
        for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) box(x0 + c * (b + 2), GY - (r + 1) * b, 'wood');
        box(cx - b / 2, GY - (rows + 1) * b, 'bot');
      }
      var span = W - sling.x - 40;
      tower(sling.x + span * 0.36, 1, 2);
      tower(sling.x + span * 0.58, 2, 3);
      tower(sling.x + span * 0.78, 1, 3);
      tower(sling.x + span * 0.96, 1, 2);
      function hud() { A.score('🤖 ' + robotsLeft + '  Rocks ' + shots); }
      hud();
      function pop(o) {
        if (!o.alive || o.kind !== 'bot') return;
        o.alive = false;
        robotsLeft--;
        booms.push({ x: o.x + o.w / 2, y: o.y + o.h / 2, t: 0.6 });
        hud();
      }
      function physics(dt) {
        var i, j, o, p;
        for (i = 0; i < bodies.length; i++) {
          o = bodies[i];
          if (!o.alive) continue;
          o.vy += GRAV * dt;
          o.x += o.vx * dt;
          o.y += o.vy * dt;
        }
        for (var it = 0; it < 4; it++) {
          for (i = 0; i < bodies.length; i++) {
            o = bodies[i];
            if (!o.alive) continue;
            if (o.y + o.h > GY) {
              if (o.vy > 330 || (o.high && o.kind === 'bot')) pop(o);
              o.y = GY - o.h;
              if (o.vy > 0) o.vy = 0;
              o.vx *= 0.92;
            }
            if (o.x > W + 40 || o.x < -60) { if (o.kind === 'bot') pop(o); o.alive = false; }
            for (j = i + 1; j < bodies.length; j++) {
              p = bodies[j];
              if (!p.alive) continue;
              var ox = Math.min(o.x + o.w, p.x + p.w) - Math.max(o.x, p.x);
              var oy = Math.min(o.y + o.h, p.y + p.h) - Math.max(o.y, p.y);
              if (ox <= 0 || oy <= 0) continue;
              if (ox < oy) {
                var s = o.x < p.x ? -1 : 1;
                o.x += s * ox / 2;
                p.x -= s * ox / 2;
                if (Math.abs(o.vx - p.vx) > 140) { pop(o); pop(p); }
                var avg = (o.vx + p.vx) / 2;
                o.vx = avg;
                p.vx = avg;
              } else {
                var top = o.y < p.y ? o : p, bot = top === o ? p : o;
                top.y -= oy;
                if (top.vy - bot.vy > 200) { pop(top); pop(bot); }
                if (top.vy > bot.vy) top.vy = bot.vy;
                top.vx += (bot.vx - top.vx) * 0.25;
              }
            }
          }
        }
        for (i = 0; i < bodies.length; i++) {
          o = bodies[i];
          if (Math.abs(o.vx) < 4) o.vx = 0;
        }
      }
      function rockStep(dt) {
        if (!rock) return;
        rock.vy += GRAV * dt;
        rock.x += rock.vx * dt;
        rock.y += rock.vy * dt;
        rock.t += dt;
        var R = 11;
        if (rock.y + R > GY) { rock.y = GY - R; rock.vy *= -0.3; rock.vx *= 0.8; }
        for (var i = 0; i < bodies.length; i++) {
          var o = bodies[i];
          if (!o.alive) continue;
          var nx = A.clamp(rock.x, o.x, o.x + o.w), ny = A.clamp(rock.y, o.y, o.y + o.h);
          var dx = rock.x - nx, dy = rock.y - ny, d = Math.sqrt(dx * dx + dy * dy);
          if (d >= R) continue;
          var sp = Math.sqrt(rock.vx * rock.vx + rock.vy * rock.vy);
          if (o.kind === 'bot' && sp > 40) { pop(o); continue; }
          o.vx += rock.vx * 0.8;
          o.vy += Math.min(0, rock.vy * 0.3);
          if (d > 0.001) { rock.x = nx + dx / d * R; rock.y = ny + dy / d * R; }
          else rock.x = o.x - R;
          rock.vx *= 0.45;
          rock.vy *= 0.45;
        }
        var spd = Math.abs(rock.vx) + Math.abs(rock.vy);
        if (rock.x > W + 30 || rock.x < -30 || rock.t > 6 || (spd < 20 && rock.t > 1)) rock = null;
      }
      function pullVec(x, y) {
        var dx = x - sling.x, dy = y - sling.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > maxPull) { dx = dx / d * maxPull; dy = dy / d * maxPull; }
        return { x: dx, y: dy };
      }
      return {
        _bots: function () { return bodies.filter(function (o) { return o.alive && o.kind === 'bot'; }).map(function (o) { return [o.x + o.w / 2, o.y + o.h / 2]; }); },
        down: function (x, y) {
          if (rock || shots <= 0 || ended) return;
          if (Math.abs(x - sling.x) < 90 && Math.abs(y - sling.y) < 110) aim = pullVec(x, y);
        },
        move: function (x, y) { if (aim) aim = pullVec(x, y); },
        up: function () {
          if (!aim) return;
          var k = maxV / maxPull;
          if (Math.abs(aim.x) + Math.abs(aim.y) > 12) {
            rock = { x: sling.x, y: sling.y, vx: -aim.x * k, vy: -aim.y * k, t: 0 };
            shots--;
            hud();
          }
          aim = null;
        },
        update: function (dt) {
          var steps = 3;
          for (var s = 0; s < steps; s++) { physics(dt / steps); rockStep(dt / steps); }
          for (var i = booms.length - 1; i >= 0; i--) { booms[i].t -= dt; if (booms[i].t <= 0) booms.splice(i, 1); }
          if (ended) return;
          if (robotsLeft <= 0) { ended = true; A.win('All robots bonked with ' + shots + ' rocks to spare!'); return; }
          if (!rock && shots <= 0) {
            endT += dt;
            if (endT > 2) { ended = true; A.lose('Out of rocks! ' + robotsLeft + ' robots left.'); }
          }
        },
        draw: function (g) {
          var grd = g.createLinearGradient(0, 0, 0, H);
          grd.addColorStop(0, '#fde68a');
          grd.addColorStop(1, '#fdba74');
          g.fillStyle = grd;
          g.fillRect(0, 0, W, H);
          g.fillStyle = '#65a30d';
          g.fillRect(0, GY, W, H - GY);
          // slingshot
          g.strokeStyle = '#78350f';
          g.lineWidth = 8;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(sling.x, GY);
          g.lineTo(sling.x, sling.y + 26);
          g.lineTo(sling.x - 14, sling.y);
          g.moveTo(sling.x, sling.y + 26);
          g.lineTo(sling.x + 14, sling.y);
          g.stroke();
          var rx = sling.x, ry = sling.y;
          if (aim) { rx = sling.x + aim.x; ry = sling.y + aim.y; }
          if (!rock && shots > 0 && !ended) {
            g.strokeStyle = '#451a03';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(sling.x - 14, sling.y);
            g.lineTo(rx, ry);
            g.lineTo(sling.x + 14, sling.y);
            g.stroke();
            A.circle(g, rx, ry, 11, '#6b7280');
          }
          if (aim) {
            var k = maxV / maxPull, vx = -aim.x * k, vy = -aim.y * k, px = sling.x, py = sling.y;
            for (var d = 0; d < 16; d++) {
              for (var q = 0; q < 4; q++) { vy += GRAV * 0.02; px += vx * 0.02; py += vy * 0.02; }
              if (py > GY) break;
              A.circle(g, px, py, 3, 'rgba(0,0,0,0.35)');
            }
          }
          g.lineCap = 'butt';
          for (var i = 0; i < bodies.length; i++) {
            var o = bodies[i];
            if (!o.alive) continue;
            if (o.kind === 'wood') {
              A.rr(g, o.x, o.y, o.w, o.h, 3);
              g.fillStyle = '#b45309';
              g.fill();
              g.strokeStyle = '#78350f';
              g.lineWidth = 2;
              g.stroke();
            } else {
              A.emoji(g, '🤖', o.x + o.w / 2, o.y + o.h / 2, o.w * 0.95);
            }
          }
          if (rock) A.circle(g, rock.x, rock.y, 11, '#6b7280');
          for (var j = 0; j < booms.length; j++) A.emoji(g, '💥', booms[j].x, booms[j].y, 30 + (0.6 - booms[j].t) * 30);
          for (var s = 0; s < shots - (rock || aim || shots <= 0 ? 0 : 1); s++) A.circle(g, 16 + s * 16, GY + 17, 6, '#6b7280');
        }
      };
    }
  });

  // ------------------------------------------------------------ 7. Snack Snake
  // The snake still lives on a grid, but it is drawn sliding smoothly between
  // squares, and a swipe turns it as soon as the finger moves (no need to lift).
  def({
    id: 'snake', name: 'Snack Snake', emoji: '🐍',
    how: 'Swipe to turn the snake. Eat 25 apples to win! Don\'t bump into the walls or your own tail.',
    make: function (A) {
      var W = A.W, H = A.H, GOAL = 25;
      var cs = Math.floor(Math.min(W, H) / 13), cols = Math.floor((W - 8) / cs), rows = Math.floor((H - 8) / cs);
      var ox = (W - cols * cs) / 2, oy = (H - rows * cs) / 2;
      var cy = Math.floor(rows / 2), snake = [[3, cy], [2, cy], [1, cy]], dir = 'right', queue = [], t = 0, apple, eaten = 0, grow = 0;
      var prev = snake.map(function (s) { return [s[0] - 1, s[1]]; });
      var bitten = null, bittenT = 0, over = false;
      var D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      var REV = { up: 'down', down: 'up', left: 'right', right: 'left' };
      // touch tracking for turning mid-swipe
      var ax = 0, ay = 0, turned = false, skipSwipe = false;

      // the grass never changes, so draw it once
      var bg = document.createElement('canvas');
      (function () {
        var k = Math.min(2, window.devicePixelRatio || 1) * (A.scale || 1);
        bg.width = Math.ceil(W * k);
        bg.height = Math.ceil(H * k);
        var b = bg.getContext('2d');
        b.scale(k, k);
        b.fillStyle = '#365314';
        b.fillRect(0, 0, W, H);
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
          b.fillStyle = (r + c) % 2 ? '#84cc16' : '#a3e635';
          b.fillRect(ox + c * cs, oy + r * cs, cs, cs);
        }
      })();

      function speed() { return Math.max(0.12, 0.2 - eaten * 0.003); }
      function placeApple() {
        while (true) {
          var a = [A.randInt(cols), A.randInt(rows)], ok = true;
          for (var i = 0; i < snake.length; i++) if (snake[i][0] === a[0] && snake[i][1] === a[1]) ok = false;
          if (ok) { apple = a; return; }
        }
      }
      function turn(d) {
        var lastD = queue.length ? queue[queue.length - 1] : dir;
        if (d !== lastD && d !== REV[lastD] && queue.length < 2) queue.push(d);
      }
      function step() {
        if (queue.length) dir = queue.shift();
        var h = snake[0], nx = h[0] + D[dir][0], ny = h[1] + D[dir][1];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) { over = true; A.lose('Bonk! You ate ' + eaten + ' apples.'); return; }
        for (var i = 0; i < snake.length - (grow ? 0 : 1); i++) {
          if (snake[i][0] === nx && snake[i][1] === ny) { over = true; A.lose('Oops, you bit your tail! You ate ' + eaten + ' apples.'); return; }
        }
        prev = snake.map(function (s) { return [s[0], s[1]]; });
        snake.unshift([nx, ny]);
        if (grow) grow--; else snake.pop();
        if (nx === apple[0] && ny === apple[1]) {
          eaten++;
          grow += 2;
          A.score('🍎 ' + eaten + ' / ' + GOAL);
          if (eaten >= GOAL) { A.win('You ate all ' + GOAL + ' apples!'); return; }
          // keep showing the eaten apple until the head slides onto it
          bitten = apple;
          bittenT = 0;
          placeApple();
        }
      }
      function cx(c) { return ox + (c + 0.5) * cs; }
      function cyy(r) { return oy + (r + 0.5) * cs; }

      placeApple();
      A.score('🍎 0 / ' + GOAL);
      return {
        down: function (x, y) { ax = x; ay = y; turned = false; skipSwipe = false; },
        move: function (x, y) {
          var dx = x - ax, dy = y - ay;
          if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
          turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
          ax = x;
          ay = y;
          turned = true;
        },
        up: function () { skipSwipe = turned; },
        tap: function () { skipSwipe = false; },
        swipe: function (d) {
          if (skipSwipe) { skipSwipe = false; return; }
          turn(d);
        },
        update: function (dt) {
          if (over) return;
          t += dt;
          if (bitten) { bittenT += dt; if (bittenT > speed() * 0.6) bitten = null; }
          var spd = speed();
          while (t >= spd && !over) {
            t -= spd;
            step();
          }
        },
        draw: function (g) {
          g.drawImage(bg, 0, 0, W, H);
          A.emoji(g, '🍎', cx(apple[0]), cyy(apple[1]), cs * 0.85);
          if (bitten) A.emoji(g, '🍎', cx(bitten[0]), cyy(bitten[1]), cs * 0.85);

          // how far through the current step we are (0 to 1), so it glides between squares
          var f = over ? 1 : Math.min(1, t / speed());
          var n = snake.length, pt = prev[prev.length - 1];
          var hx = cx(prev[0][0] + (snake[0][0] - prev[0][0]) * f), hy = cyy(prev[0][1] + (snake[0][1] - prev[0][1]) * f);
          var tl = snake[n - 1];
          var tx = cx(pt[0] + (tl[0] - pt[0]) * f), ty = cyy(pt[1] + (tl[1] - pt[1]) * f);
          var pts = [[hx, hy]];
          for (var i = 1; i < n - 1; i++) pts.push([cx(snake[i][0]), cyy(snake[i][1])]);
          pts.push([tx, ty]);

          g.lineCap = 'round';
          g.lineJoin = 'round';
          function body(w, color) {
            g.beginPath();
            g.moveTo(pts[0][0], pts[0][1]);
            for (var j = 1; j < pts.length; j++) g.lineTo(pts[j][0], pts[j][1]);
            g.lineWidth = w;
            g.strokeStyle = color;
            g.stroke();
          }
          body(cs * 0.86, '#1d4ed8');
          body(cs * 0.66, '#3b82f6');
          body(cs * 0.22, '#93c5fd');

          // head and eyes, facing the way it is moving
          var d = [snake[0][0] - prev[0][0], snake[0][1] - prev[0][1]];
          if (!d[0] && !d[1]) d = D[dir];
          A.circle(g, hx, hy, cs * 0.47, '#1d4ed8');
          A.circle(g, hx, hy, cs * 0.37, '#2563eb');
          var px = -d[1], py = d[0];
          for (var e = -1; e <= 1; e += 2) {
            A.circle(g, hx + d[0] * cs * 0.15 + px * e * cs * 0.2, hy + d[1] * cs * 0.15 + py * e * cs * 0.2, cs * 0.13, '#fff');
            A.circle(g, hx + d[0] * cs * 0.2 + px * e * cs * 0.2, hy + d[1] * cs * 0.2 + py * e * cs * 0.2, cs * 0.06, '#000');
          }
        }
      };
    }
  });

  // ------------------------------------------------------------ 8. Brick Smash (bricks and ball, with power-ups)
  def({
    id: 'bricks', name: 'Brick Smash', emoji: '🎱',
    how: 'Slide your finger to move the paddle and bounce the ball. Smash every brick to win! Bricks with a ⭐ drop a prize: catch it with your paddle. Silver bricks take two hits. You have 3 balls.',
    make: function (A) {
      var W = A.W, H = A.H, COLS = 8, ROWS = 6;
      var basePw = Math.max(70, W * 0.22), pw = basePw, ph = 12, py = H - 40, br = 8;
      var px = W / 2, target = W / 2, lives = 3, balls = [], bricks = [], left = 0, drops = [], notes = [];
      var bigT = 0, fireT = 0, slowT = 0, clock = 0;
      var bw = (W - 16) / COLS, bh = Math.min(22, H * 0.045), top = Math.max(30, H * 0.08);
      var COLORS = ['#cbd5e1', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
      // prizes: big paddle, three balls, fireball, slow ball, extra life
      var PRIZES = [
        { k: 'big', label: 'BIG', color: '#22c55e', msg: 'Big paddle!' },
        { k: 'multi', label: 'x3', color: '#3b82f6', msg: 'Three balls!' },
        { k: 'fire', label: '🔥', color: '#ef4444', msg: 'Fireball!' },
        { k: 'slow', label: '🐢', color: '#a855f7', msg: 'Slow ball!' },
        { k: 'life', label: '❤️', color: '#ec4899', msg: 'Extra ball!' }
      ];
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        bricks.push({ x: 8 + c * bw, y: top + r * (bh + 4), alive: true, color: COLORS[r], hits: r === 0 ? 2 : 1, prize: null });
        left++;
      }
      // 10 prize bricks, at least two of each kind, never in the silver row
      var spots = A.shuffle(bricks.filter(function (b) { return b.hits === 1; })).slice(0, 10);
      spots.forEach(function (b, i) { b.prize = PRIZES[i % PRIZES.length]; });
      var baseSp = Math.max(260, H * 0.5);
      function speedNow() { return slowT > 0 ? baseSp * 0.65 : baseSp; }
      function newBall() { balls = [{ x: px, y: py - br - 1, vx: 0, vy: 0, stuck: true, sp: baseSp }]; }
      newBall();
      function hud() { A.score('Bricks ' + left + '  ' + A.hearts(lives)); }
      hud();
      function note(t) { notes.push({ t: t, life: 1.6 }); }
      function launch() {
        for (var i = 0; i < balls.length; i++) {
          var b = balls[i];
          if (!b.stuck) continue;
          b.stuck = false;
          var ang = A.rand(-0.4, 0.4);
          b.vx = Math.sin(ang) * b.sp;
          b.vy = -Math.cos(ang) * b.sp;
        }
      }
      function setSpeed(b, sp) {
        var cur = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
        b.vx = b.vx / cur * sp;
        b.vy = b.vy / cur * sp;
        b.sp = sp;
      }
      function catchPrize(p) {
        note(p.msg);
        if (p.k === 'big') bigT = 15;
        else if (p.k === 'fire') fireT = 8;
        else if (p.k === 'life') { lives = Math.min(lives + 1, 5); hud(); }
        else if (p.k === 'slow') { slowT = 10; balls.forEach(function (b) { if (!b.stuck) setSpeed(b, baseSp * 0.65); }); }
        else if (p.k === 'multi') {
          var src = null;
          for (var i = 0; i < balls.length; i++) if (!balls[i].stuck) src = balls[i];
          if (!src) { launch(); src = balls[0]; }
          for (var k = -1; k <= 1; k += 2) {
            var ang = Math.atan2(src.vx, -src.vy) + k * 0.5, sp = src.sp;
            balls.push({ x: src.x, y: src.y, vx: Math.sin(ang) * sp, vy: -Math.abs(Math.cos(ang) * sp), stuck: false, sp: sp });
          }
        }
      }
      function smash(b) {
        b.hits--;
        if (b.hits > 0) return;
        b.alive = false;
        left--;
        if (b.prize) drops.push({ x: b.x + bw / 2, y: b.y + bh / 2, p: b.prize });
        hud();
      }
      function moveBall(ball, d) {
        ball.x += ball.vx * d;
        ball.y += ball.vy * d;
        if (ball.x < br) { ball.x = br; ball.vx = Math.abs(ball.vx); }
        if (ball.x > W - br) { ball.x = W - br; ball.vx = -Math.abs(ball.vx); }
        if (ball.y < br) { ball.y = br; ball.vy = Math.abs(ball.vy); }
        if (ball.vy > 0 && ball.y + br >= py && ball.y + br <= py + ph + 12 && Math.abs(ball.x - px) < pw / 2 + br) {
          var off = A.clamp((ball.x - px) / (pw / 2), -1, 1) * 1.05;
          ball.sp = Math.min(speedNow() * 1.6, Math.max(ball.sp, speedNow()) * 1.02);
          if (slowT > 0) ball.sp = Math.min(ball.sp, baseSp * 0.75);
          ball.vx = Math.sin(off) * ball.sp;
          ball.vy = -Math.cos(off) * ball.sp;
        }
        for (var i = 0; i < bricks.length; i++) {
          var b = bricks[i];
          if (!b.alive) continue;
          var nx = A.clamp(ball.x, b.x + 1, b.x + bw - 1), ny = A.clamp(ball.y, b.y, b.y + bh);
          var dx = ball.x - nx, dy = ball.y - ny;
          if (dx * dx + dy * dy > br * br) continue;
          if (fireT > 0) { b.hits = 1; smash(b); continue; } // fireball plows straight through
          smash(b);
          if (Math.abs(dx) > Math.abs(dy)) ball.vx = dx > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx);
          else ball.vy = dy > 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy);
          break;
        }
      }
      return {
        down: function (x) { target = x; },
        move: function (x) { target = x; },
        _peek: function () { return { balls: balls, drops: drops, left: left, pw: pw, fire: fireT, slow: slowT, big: bigT, lives: lives }; },
        tap: function () { launch(); },
        up: function () { launch(); },
        key: function (k) { if (k === 'left') target = px - 50; else if (k === 'right') target = px + 50; else launch(); },
        update: function (dt) {
          clock += dt;
          if (bigT > 0) bigT -= dt;
          if (fireT > 0) fireT -= dt;
          if (slowT > 0) slowT -= dt;
          var wantPw = bigT > 0 ? basePw * 1.7 : basePw;
          pw += (wantPw - pw) * Math.min(1, dt * 8);
          px += (A.clamp(target, pw / 2, W - pw / 2) - px) * Math.min(1, dt * 18);
          for (var n = notes.length - 1; n >= 0; n--) { notes[n].life -= dt; if (notes[n].life <= 0) notes.splice(n, 1); }
          for (var i = drops.length - 1; i >= 0; i--) {
            var dr = drops[i];
            dr.y += 120 * dt;
            if (dr.y > py - 8 && dr.y < py + ph + 8 && Math.abs(dr.x - px) < pw / 2 + 14) { catchPrize(dr.p); drops.splice(i, 1); }
            else if (dr.y > H + 20) drops.splice(i, 1);
          }
          for (var j = balls.length - 1; j >= 0; j--) {
            var ball = balls[j];
            if (ball.stuck) { ball.x = px; ball.y = py - br - 1; continue; }
            for (var s = 0; s < 2; s++) moveBall(ball, dt / 2);
            if (left === 0) { A.win('Every brick smashed!'); return; }
            if (ball.y > H + 20) balls.splice(j, 1);
          }
          if (!balls.length) {
            lives--;
            hud();
            if (lives <= 0) { A.lose(left + ' bricks were left. Try again!'); return; }
            bigT = fireT = slowT = 0;
            drops = [];
            newBall();
          }
        },
        draw: function (g) {
          g.fillStyle = '#1e1b4b';
          g.fillRect(0, 0, W, H);
          for (var i = 0; i < bricks.length; i++) {
            var b = bricks[i];
            if (!b.alive) continue;
            A.rr(g, b.x + 2, b.y, bw - 4, bh, 5);
            g.fillStyle = b.hits > 1 ? '#e2e8f0' : (b.color === '#cbd5e1' ? '#94a3b8' : b.color);
            g.fill();
            if (b.hits > 1) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(b.x + 6, b.y + 3, bw - 12, 3); }
            if (b.prize) A.emoji(g, '⭐', b.x + bw / 2, b.y + bh / 2, bh * 0.7);
          }
          for (var d = 0; d < drops.length; d++) {
            var dr = drops[d];
            A.rr(g, dr.x - 20, dr.y - 11, 40, 22, 11);
            g.fillStyle = dr.p.color;
            g.fill();
            g.strokeStyle = '#fff';
            g.lineWidth = 2;
            g.stroke();
            if (dr.p.label.length > 2) A.text(g, dr.p.label, dr.x, dr.y + 1, 13, '#fff', 'center', '800');
            else if (dr.p.k === 'multi') A.text(g, dr.p.label, dr.x, dr.y + 1, 14, '#fff', 'center', '800');
            else A.emoji(g, dr.p.label, dr.x, dr.y, 15);
          }
          A.rr(g, px - pw / 2, py, pw, ph, 6);
          g.fillStyle = bigT > 0 && (bigT > 2 || Math.floor(bigT * 6) % 2) ? '#86efac' : '#e5e7eb';
          g.fill();
          for (var k = 0; k < balls.length; k++) {
            var bl = balls[k];
            if (fireT > 0) {
              A.circle(g, bl.x, bl.y, br + 4 + Math.sin(clock * 20) * 1.5, 'rgba(249,115,22,0.5)');
              A.circle(g, bl.x, bl.y, br, '#f97316');
            } else A.circle(g, bl.x, bl.y, br, slowT > 0 ? '#c4b5fd' : '#fde047');
          }
          if (balls.length && balls[0].stuck) A.text(g, 'Tap to launch!', W / 2, H * 0.62, 22, '#fff');
          for (var n = 0; n < notes.length; n++) {
            var nt = notes[n];
            g.globalAlpha = Math.min(1, nt.life);
            A.text(g, nt.t, W / 2, H * 0.55 - (1.6 - nt.life) * 30 - n * 28, 26, '#fde047', 'center', '800');
            g.globalAlpha = 1;
          }
        }
      };
    }
  });

  // ------------------------------------------------------------ 9. Memory Match
  def({
    id: 'memory', name: 'Memory Match', emoji: '🃏',
    how: 'Tap two cards to flip them over. Find all 12 matching pairs!',
    make: function (A) {
      var W = A.W, H = A.H;
      var PICS = ['🐶', '🐱', '🦊', '🐸', '🐵', '🐼', '🦁', '🐷', '🐙', '🦄', '🐢', '🐝'];
      var cols = W > H ? 6 : 4, rows = 24 / cols, gap = 8;
      var cw = Math.min((W - 16 - gap * (cols - 1)) / cols, ((H - 16 - gap * (rows - 1)) / rows) * 0.8);
      var chh = cw * 1.25;
      var ox = (W - cols * cw - gap * (cols - 1)) / 2, oy = (H - rows * chh - gap * (rows - 1)) / 2;
      var deck = A.shuffle(PICS.concat(PICS)).map(function (p, i) {
        return { p: p, x: ox + (i % cols) * (cw + gap), y: oy + Math.floor(i / cols) * (chh + gap), up: false, done: false };
      });
      var open = [], wait = 0, tries = 0, pairs = 0;
      A.score('Pairs 0 / 12');
      return {
        tap: function (x, y) {
          if (wait > 0 || open.length >= 2) return;
          for (var i = 0; i < deck.length; i++) {
            var c = deck[i];
            if (x >= c.x && x <= c.x + cw && y >= c.y && y <= c.y + chh) {
              if (c.up || c.done) return;
              c.up = true;
              open.push(c);
              if (open.length === 2) {
                tries++;
                if (open[0].p === open[1].p) {
                  open[0].done = open[1].done = true;
                  open = [];
                  pairs++;
                  A.score('Pairs ' + pairs + ' / 12');
                  if (pairs === 12) A.win('You found all 12 pairs in ' + tries + ' tries!');
                } else wait = 0.9;
              }
              return;
            }
          }
        },
        update: function (dt) {
          if (wait > 0) {
            wait -= dt;
            if (wait <= 0) { open[0].up = open[1].up = false; open = []; }
          }
        },
        draw: function (g) {
          g.fillStyle = '#0e7490';
          g.fillRect(0, 0, W, H);
          for (var i = 0; i < deck.length; i++) {
            var c = deck[i];
            A.rr(g, c.x, c.y, cw, chh, 10);
            if (c.up || c.done) {
              g.fillStyle = c.done ? '#bbf7d0' : '#ffffff';
              g.fill();
              A.emoji(g, c.p, c.x + cw / 2, c.y + chh / 2, cw * 0.6);
            } else {
              g.fillStyle = '#f59e0b';
              g.fill();
              A.text(g, '?', c.x + cw / 2, c.y + chh / 2 + 2, cw * 0.5, '#fff7ed', 'center', '800');
            }
          }
        }
      };
    }
  });

  // ------------------------------------------------------------ 10. Star Defender (shoot the invaders)
  def({
    id: 'space', name: 'Star Defender', emoji: '🚀',
    how: 'Slide your finger to move the rocket. It shoots by itself! Clear every space critter before they land. You have 3 lives.',
    make: function (A) {
      var W = A.W, H = A.H, COLS = 7, ROWS = 4;
      var ship = { x: W / 2, y: H - 36 }, target = W / 2, shots = [], bombs = [], aliens = [], left = 0;
      var lives = 3, hurt = 0, fireT = 0, dir = 1, bombT = 1.5;
      var sp = Math.min(46, (W - 40) / (COLS + 1)), size = sp * 0.75;
      var FACES = ['👾', '👽', '🐙', '👾'];
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        aliens.push({ x: 20 + sp * 0.5 + c * sp, y: 40 + r * sp * 0.9, alive: true, f: FACES[r] });
        left++;
      }
      function hud() { A.score('Critters ' + left + '  ' + A.hearts(lives)); }
      hud();
      return {
        down: function (x) { target = x; },
        move: function (x) { target = x; },
        key: function (k) { if (k === 'left') target = ship.x - 40; if (k === 'right') target = ship.x + 40; },
        update: function (dt) {
          ship.x += (A.clamp(target, 20, W - 20) - ship.x) * Math.min(1, dt * 14);
          if (hurt > 0) hurt -= dt;
          fireT -= dt;
          if (fireT <= 0) { shots.push({ x: ship.x, y: ship.y - 18 }); fireT = 0.42; }
          var i, a;
          for (i = shots.length - 1; i >= 0; i--) { shots[i].y -= 430 * dt; if (shots[i].y < -10) shots.splice(i, 1); }
          var speed = 22 + (COLS * ROWS - left) * 2.4, minX = 1e9, maxX = -1e9, maxY = 0;
          for (i = 0; i < aliens.length; i++) {
            a = aliens[i];
            if (!a.alive) continue;
            a.x += dir * speed * dt;
            minX = Math.min(minX, a.x);
            maxX = Math.max(maxX, a.x);
            maxY = Math.max(maxY, a.y);
          }
          if ((dir > 0 && maxX > W - size * 0.7) || (dir < 0 && minX < size * 0.7)) {
            dir = -dir;
            for (i = 0; i < aliens.length; i++) aliens[i].y += 12;
          }
          if (maxY > ship.y - 30) { A.lose('The critters landed! ' + left + ' were left.'); return; }
          for (var s = shots.length - 1; s >= 0; s--) {
            for (i = 0; i < aliens.length; i++) {
              a = aliens[i];
              if (a.alive && Math.abs(a.x - shots[s].x) < size * 0.55 && Math.abs(a.y - shots[s].y) < size * 0.55) {
                a.alive = false;
                left--;
                shots.splice(s, 1);
                hud();
                if (left === 0) { A.win('You saved the galaxy!'); return; }
                break;
              }
            }
          }
          bombT -= dt;
          if (bombT <= 0) {
            var live = aliens.filter(function (q) { return q.alive; });
            var who = live[A.randInt(live.length)];
            bombs.push({ x: who.x, y: who.y + 10 });
            bombT = A.rand(0.8, 1.6);
          }
          for (i = bombs.length - 1; i >= 0; i--) {
            var b = bombs[i];
            b.y += 150 * dt;
            if (b.y > H + 10) { bombs.splice(i, 1); continue; }
            if (hurt <= 0 && Math.abs(b.x - ship.x) < 18 && Math.abs(b.y - ship.y) < 18) {
              bombs.splice(i, 1);
              lives--;
              hurt = 1.5;
              hud();
              if (lives <= 0) { A.lose('Your rocket got zapped. ' + left + ' critters were left.'); return; }
            }
          }
        },
        draw: function (g) {
          g.fillStyle = '#020617';
          g.fillRect(0, 0, W, H);
          for (var k = 0; k < 40; k++) A.circle(g, (k * 97) % W, (k * 61) % H, k % 3 ? 1 : 1.6, 'rgba(255,255,255,0.6)');
          for (var i = 0; i < aliens.length; i++) if (aliens[i].alive) A.emoji(g, aliens[i].f, aliens[i].x, aliens[i].y, size);
          for (i = 0; i < shots.length; i++) { g.fillStyle = '#facc15'; g.fillRect(shots[i].x - 2, shots[i].y - 8, 4, 14); }
          for (i = 0; i < bombs.length; i++) A.circle(g, bombs[i].x, bombs[i].y, 5, '#f87171');
          if (!(hurt > 0 && Math.floor(hurt * 10) % 2)) A.emoji(g, '🚀', ship.x, ship.y, 30, false, -Math.PI / 4);
        }
      };
    }
  });

  // ------------------------------------------------------------ 11. Chick Crossing (road and river)
  def({
    id: 'crossing', name: 'Chick Crossing', emoji: '🐥',
    how: 'Help the chick get to the flowers at the top! Tap to hop forward, or swipe to hop any way. Dodge cars and ride the logs across the river. Make it 5 times!',
    make: function (A) {
      var W = A.W, H = A.H, COLS = 9, ROWS = 12, GOAL = 5;
      var cs = Math.min(W / COLS, (H - 6) / ROWS), ox = (W - cs * COLS) / 2, oy = (H - cs * ROWS) / 2;
      // lanes from top: 0 goal, 1-4 river, 5 grass, 6-10 road, 11 start
      var lanes = [];
      for (var r = 0; r < ROWS; r++) lanes.push({ kind: r === 0 ? 'goal' : r <= 4 ? 'river' : r === 5 || r === 11 ? 'grass' : 'road', items: [], v: 0 });
      var RIVER = [[1.1, 3, 3], [-1.5, 2, 3], [0.9, 3, 2], [-1.3, 2, 3]];
      var ROAD = [[-1.6, 1, 3], [2.0, 1, 2], [-1.2, 2, 2], [2.4, 1, 2], [-1.8, 1, 3]];
      var CARS = ['🚗', '🚙', '🚕', '🚓'];
      function fill(lane, spec) {
        lane.v = spec[0];
        var len = spec[1], n = spec[2], stride = (COLS + 3) / n;
        for (var i = 0; i < n; i++) lane.items.push({ x: i * stride + A.rand(0, stride - len - 0.5), len: len, car: CARS[A.randInt(CARS.length)] });
      }
      for (r = 1; r <= 4; r++) fill(lanes[r], RIVER[r - 1]);
      for (r = 6; r <= 10; r++) fill(lanes[r], ROAD[r - 6]);
      var me, lives = 5, made = 0, hurt = 0, home = [];
      function reset() { me = { x: 4, r: 11 }; }
      reset();
      function hud() { A.score('🌻 ' + made + ' / ' + GOAL + '  ' + A.hearts(lives)); }
      hud();
      function ouch(msg) {
        lives--;
        hurt = 0.8;
        hud();
        if (lives <= 0) { A.lose(msg + ' You made it across ' + made + ' times.'); return; }
        reset();
      }
      function hop(d) {
        if (hurt > 0) return;
        if (d === 'up') me.r--;
        else if (d === 'down') me.r = Math.min(11, me.r + 1);
        else if (d === 'left') me.x = Math.max(0, Math.round(me.x) - 1);
        else if (d === 'right') me.x = Math.min(COLS - 1, Math.round(me.x) + 1);
        if (d === 'up' || d === 'down') { if (lanes[me.r].kind !== 'river') me.x = Math.round(me.x); }
        if (me.r === 0) {
          made++;
          home.push(me.x);
          hud();
          if (made >= GOAL) { A.win('The chick crossed ' + GOAL + ' times!'); return; }
          reset();
        }
      }
      return {
        tap: function () { hop('up'); },
        swipe: hop,
        key: function (k) { hop(k === 'space' ? 'up' : k); },
        update: function (dt) {
          if (hurt > 0) { hurt -= dt; }
          var span = COLS + 3;
          for (var r = 1; r <= 10; r++) {
            var L = lanes[r];
            for (var i = 0; i < L.items.length; i++) {
              var it = L.items[i];
              it.x += L.v * dt;
              if (L.v > 0 && it.x > COLS + 1) it.x -= span;
              if (L.v < 0 && it.x + it.len < -1) it.x += span;
            }
          }
          if (hurt > 0) return;
          var lane = lanes[me.r];
          if (lane.kind === 'road') {
            for (var j = 0; j < lane.items.length; j++) {
              var c = lane.items[j];
              if (me.x + 0.8 > c.x && me.x + 0.2 < c.x + c.len) { ouch('Beep beep!'); return; }
            }
          } else if (lane.kind === 'river') {
            var on = null;
            for (var k = 0; k < lane.items.length; k++) {
              var lg = lane.items[k];
              if (me.x + 0.5 > lg.x && me.x + 0.5 < lg.x + lg.len) on = lg;
            }
            if (!on) { ouch('Splash!'); return; }
            me.x += lane.v * dt;
            if (me.x < -0.4 || me.x > COLS - 0.6) { ouch('Splash!'); return; }
          }
        },
        draw: function (g) {
          g.fillStyle = '#14532d';
          g.fillRect(0, 0, W, H);
          for (var r = 0; r < ROWS; r++) {
            var L = lanes[r], y = oy + r * cs;
            g.fillStyle = L.kind === 'river' ? '#0ea5e9' : L.kind === 'road' ? '#374151' : L.kind === 'goal' ? '#4ade80' : '#86efac';
            g.fillRect(ox, y, cs * COLS, cs);
            if (L.kind === 'road' && r < 10) {
              g.fillStyle = 'rgba(255,255,255,0.5)';
              for (var d = 0; d < COLS; d++) g.fillRect(ox + d * cs + cs * 0.25, y + cs - 2, cs * 0.5, 3);
            }
            if (L.kind === 'goal') for (var f = 0; f < COLS; f += 2) A.emoji(g, '🌻', ox + (f + 0.5) * cs, y + cs / 2, cs * 0.6);
            for (var i = 0; i < L.items.length; i++) {
              var it = L.items[i], ix = ox + it.x * cs;
              if (L.kind === 'river') {
                A.rr(g, ix + 2, y + cs * 0.15, it.len * cs - 4, cs * 0.7, cs * 0.3);
                g.fillStyle = '#92400e';
                g.fill();
                g.fillStyle = '#78350f';
                g.fillRect(ix + cs * 0.4, y + cs * 0.45, it.len * cs - cs * 0.8, 2);
              } else if (it.len === 1) {
                A.emoji(g, it.car, ix + cs / 2, y + cs / 2, cs * 0.8, L.v > 0);
              } else {
                A.rr(g, ix + 2, y + cs * 0.12, it.len * cs - 4, cs * 0.76, 6);
                g.fillStyle = '#eab308';
                g.fill();
                g.fillStyle = '#bae6fd';
                for (var w = 0; w < it.len * 2 - 1; w++) g.fillRect(ix + 6 + w * cs * 0.48, y + cs * 0.25, cs * 0.3, cs * 0.25);
              }
            }
          }
          for (var h = 0; h < home.length; h++) A.emoji(g, '🐤', ox + (home[h] + 0.5) * cs, oy + cs / 2, cs * 0.55);
          g.fillStyle = '#14532d';
          g.fillRect(0, 0, ox, H);
          g.fillRect(ox + cs * COLS, 0, W, H);
          if (hurt > 0) A.emoji(g, '💫', W / 2, H / 2, 60);
          else A.emoji(g, '🐥', ox + (me.x + 0.5) * cs, oy + (me.r + 0.5) * cs, cs * 0.8);
        }
      };
    }
  });

  // ------------------------------------------------------------ 12. Hamster Bop (tap the pop-ups)
  def({
    id: 'bop', name: 'Hamster Bop', emoji: '🐹',
    how: 'Hamsters pop out of their holes. Tap them fast to bop them! Don\'t tap the bees. Bop 50 hamsters to win. If 10 get away, try again.',
    make: function (A) {
      var W = A.W, H = A.H, GOAL = 50, MISS = 10;
      var cols = W > H ? 4 : 3, rows = W > H ? 3 : 4;
      var cw = Math.min((W - 20) / cols, (H - 20) / rows), ox = (W - cw * cols) / 2, oy = (H - cw * rows) / 2;
      var holes = [], bops = 0, missed = 0, spawnT = 0.6, stings = 0, clock = 0;
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        holes.push({ x: ox + (c + 0.5) * cw, y: oy + (r + 0.6) * cw, who: null, t: 0, life: 0, hit: 0 });
      }
      function hud() { A.score('🐹 ' + bops + ' / ' + GOAL + '   Missed ' + missed + ' / ' + MISS); }
      hud();
      function spawn() {
        var free = holes.filter(function (h) { return !h.who && h.hit <= 0; });
        if (!free.length) return;
        var h = free[A.randInt(free.length)];
        h.who = Math.random() < 0.18 + bops * 0.002 ? 'bee' : 'ham';
        h.life = Math.max(0.75, 1.6 - bops * 0.017);
        h.t = 0;
      }
      return {
        down: function (x, y) {
          for (var i = 0; i < holes.length; i++) {
            var h = holes[i];
            if (!h.who || Math.abs(x - h.x) > cw * 0.45 || y < h.y - cw * 0.6 || y > h.y + cw * 0.3) continue;
            if (h.who === 'ham') {
              bops++;
              h.hit = 0.35;
              hud();
              if (bops >= GOAL) A.win('You bopped ' + GOAL + ' hamsters!');
            } else {
              stings = 0.5;
              missed++;
              h.hit = 0.35;
              hud();
              if (missed >= MISS) A.lose('Ouch, a bee! You bopped ' + bops + ' hamsters.');
            }
            h.who = null;
            return;
          }
        },
        update: function (dt) {
          clock += dt;
          if (stings > 0) stings -= dt;
          spawnT -= dt;
          if (spawnT <= 0) {
            spawn();
            if (bops > 15 && Math.random() < 0.35) spawn();
            spawnT = Math.max(0.45, 1.0 - bops * 0.012);
          }
          for (var i = 0; i < holes.length; i++) {
            var h = holes[i];
            if (h.hit > 0) h.hit -= dt;
            if (!h.who) continue;
            h.t += dt;
            if (h.t >= h.life) {
              if (h.who === 'ham') {
                missed++;
                hud();
                if (missed >= MISS) { A.lose('Too many hamsters got away! You bopped ' + bops + '.'); return; }
              }
              h.who = null;
            }
          }
        },
        draw: function (g) {
          g.fillStyle = stings > 0 ? '#fca5a5' : '#86efac';
          g.fillRect(0, 0, W, H);
          for (var i = 0; i < holes.length; i++) {
            var h = holes[i], rw = cw * 0.38;
            g.save();
            g.beginPath();
            g.rect(h.x - cw / 2, h.y - cw, cw, cw);
            g.clip();
            if (h.who) {
              var up = Math.min(1, h.t / 0.12, (h.life - h.t) / 0.12);
              A.emoji(g, h.who === 'ham' ? '🐹' : '🐝', h.x, h.y + cw * 0.2 - up * cw * 0.45, cw * 0.5);
            }
            g.restore();
            g.fillStyle = '#4d2c19';
            g.beginPath();
            g.ellipse ? g.ellipse(h.x, h.y + 4, rw, rw * 0.35, 0, 0, Math.PI * 2) : g.arc(h.x, h.y + 4, rw, 0, Math.PI * 2);
            g.fill();
            if (h.hit > 0) A.emoji(g, '💥', h.x, h.y - cw * 0.3, cw * 0.4);
          }
        }
      };
    }
  });

  window.MBGames = { list: LIST, run: run, menu: menu, find: find };
})();
