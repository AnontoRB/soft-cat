// buddy.js: everything about the cat
// Part 1: the cat's things (bed, bowl, yarn, scratching post)
// Part 2: the cat itself (drawing, moving, sounds and settings)

// ================= PART 1: THE CAT'S THINGS =================
(() => {
  // SETUP: the play area and the saved cat size
  const box = document.getElementById('house');
  let cat = 22;
  try {
    cat = JSON.parse(localStorage.getItem('home-cat')).size || 22;
  } catch {}

  // DRAWINGS: the bed, bowl, yarn ball and scratching post
  const shadow = (cx, cy, rx) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx / 4}" fill="#000" opacity=".22"/>`;
  // a slab seen from a corner: top, left and right faces
  const slab = (x, y, w, h) =>
    `<path d="M${x - w} ${y}l${w} ${w * 0.4}v${h}l${-w} ${-w * 0.4}z" fill="#8a5a3b"/><path d="M${x} ${y + w * 0.4}l${w} ${-w * 0.4}v${h}l${-w} ${w * 0.4}z" fill="#6f452b"/><path d="M${x - w} ${y}l${w} ${-w * 0.4}l${w} ${w * 0.4}l${-w} ${w * 0.4}z" fill="#ad7a55"/>`;
  // [name, across, nearness, picture]: all stand along the bottom; 'left' means tucked into the corner
  const THINGS = [
    [
      'bed',
      'left',
      1.1,
      shadow(3, 10, 64) +
        '<path d="M-62-14v12c0 12 28 22 62 22s62-10 62-22v-12z" fill="#5662b4"/><ellipse cy="-14" rx="62" ry="24" fill="#97a3ea"/><ellipse cy="-13" rx="46" ry="16" fill="#4f5aa8"/><ellipse cy="-8" rx="42" ry="11" fill="#7683d6"/>',
    ],
    [
      'bowl',
      0.43,
      1.15,
      shadow(2, 3, 28) +
        '<path d="M-27-20l7 16c4 9 36 9 40 0l7-16z" fill="#e8913a"/><path d="M0 3c10 0 18-2 20-7l7-16c-4 6-14 10-27 10z" fill="#c46f1e"/><ellipse cy="-20" rx="27" ry="11" fill="#ffb466"/><ellipse cy="-20" rx="21" ry="7.500" fill="#8a4f22"/><g fill="#b9773d"><circle cx="-8" cy="-20" r="3.500"/><circle cy="-23" r="3.500"/><circle cx="7" cy="-19" r="3.500"/></g>',
    ],
    [
      'yarn',
      0.62,
      1.15,
      shadow(2, 1, 18) +
        '<path class="thread" d="M6-3q10 9 24 2" fill="none" stroke="#3f9d6a" stroke-width="2.500" stroke-linecap="round"/><g class="ball"><circle cy="-16" r="17" fill="#3f9d6a"/><path d="M5-32a17 17 0 01-9 33 22 22 0 009-33" fill="#2c7a4f"/><path d="M-14-24q18 2 26 18M-16-14q14-16 30-15M-5-32q-9 18 6 31" fill="none" stroke="#bfe8cf" stroke-width="2"/></g><ellipse cx="-7" cy="-25" rx="5" ry="3" fill="#fff" opacity=".35"/>',
    ],
    [
      'post',
      0.84,
      1.1,
      shadow(4, 9, 36) +
        slab(0, -8, 30, 9) +
        '<path d="M-10-90v84c4 5 16 5 20 0v-84z" fill="#dcbd90"/><path d="M2-90v88c4 0 7-2 8-4v-84z" fill="#b8956a"/><path d="M-10-74q10 8 20 0M-10-58q10 8 20 0M-10-42q10 8 20 0M-10-26q10 8 20 0" fill="none" stroke="#97754c" stroke-width="3"/>' +
        slab(0, -98, 27, 10) +
        '<path d="M20-86v24" stroke="#999"/><circle cx="20" cy="-57" r="7" fill="#e0568a"/>',
    ],
  ];
  box.setAttribute('aria-label', "The cat's things");
  // where you have put each thing, as fractions of the area, and how tall you made the area (percent)
  let places = {},
    drag = null,
    W = 0,
    H = 0;
  try {
    places = JSON.parse(localStorage.getItem('home-places')) || {};
  } catch {}
  const area = () => {
    try {
      return JSON.parse(localStorage.getItem('home-cat')).area || 100;
    } catch {
      return 100;
    }
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // moves a thing to (x, y), keeping all of it inside the area
  function move(outer, x, y, n) {
    const b = outer.firstElementChild.getBBox();
    x = clamp(x, -b.x * n, W - (b.x + b.width) * n);
    y = clamp(y, -b.y * n, H - (b.y + b.height) * n);
    outer.setAttribute('transform', `translate(${Math.round(x)} ${Math.round(y)}) scale(${n.toFixed(3)})`);
    return [x, y];
  }

  // LAYOUT: sizes the area and puts each thing in its place
  function draw() {
    if (drag) return;
    // 1 is the normal cat; a little bigger on large screens
    const s = (cat / 22) * Math.max(1, Math.min(2, Math.min(innerWidth, innerHeight) / 700));
    const list = document.getElementById('list');
    W = Math.round(box.clientWidth || 960);
    // the same space the house had
    const total = Math.round(
      Math.max(list.offsetHeight || 0, Math.min(W * 0.62, innerHeight * 0.8), 280) *
        Math.max(1, Math.sqrt(s)),
    );
    // the bottom stays on the first screen, so the cat can reach everything
    const room = innerHeight - (box.getBoundingClientRect().top + scrollY) - 16;
    H = Math.round(
      Math.max(
        150 * Math.max(1, s),
        (Math.max(240, Math.min(total, room, W < 520 ? Math.round(W * 1.2) : total)) * area()) / 100,
      ),
    );
    const k = Math.min(s, W / 360); // the same scale as the cat, so they always match it
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${THINGS.map(
      ([name, x, near, art]) => {
        const n = k * near,
          across = x === 'left' ? 66 * n : W * x;
        return `<g transform="translate(${Math.round(across)} ${Math.round(H - 16 * n)}) scale(${n.toFixed(3)})"><g class="item" data-item="${name}">${art}</g></g>`;
      },
    ).join('')}</svg>`;
    THINGS.forEach(([name, x, near]) => {
      const outer = box.querySelector(`[data-item="${name}"]`).parentNode,
        n = k * near,
        at = places[name];
      move(outer, at ? at[0] * W : x === 'left' ? 66 * n : W * x, at ? at[1] * H : H - 16 * n, n);
    });
  }

  // the ball: it is hit, rolls, hops, slows down, and trails its loose thread

  // YARN BALL: rolling, bouncing and the loose thread
  let roll = null,
    spin = 0;
  const ball = () => box.querySelector('[data-item="yarn"]');
  function kick(dir) {
    const item = ball();
    if (!item || drag) return;
    const m = item.parentNode.transform.baseVal.consolidate().matrix,
      going = roll;
    roll = {
      outer: item.parentNode,
      x: m.e,
      y: m.f,
      n: m.a,
      v: dir * 165 * m.a,
      h: going?.h || 0,
      vh: 110,
      last: performance.now(),
    };
    if (!going) requestAnimationFrame(step);
  }
  function step(now) {
    if (!roll || !roll.outer.isConnected) {
      roll = null;
      return;
    }
    const r = roll,
      dt = Math.max(0, Math.min(0.05, (now - r.last) / 1000));
    r.last = now;
    r.v *= Math.exp(-dt * 1.7);
    const want = r.x + r.v * dt;
    r.x = move(r.outer, want, r.y, r.n)[0];
    if (Math.abs(r.x - want) > 0.5) r.v *= -0.6; // bounces off the edge of the area
    r.vh -= 520 * dt;
    r.h += r.vh * dt;
    if (r.h < 0) {
      r.h = 0;
      r.vh = -r.vh > 25 ? -r.vh * 0.5 : 0;
    }
    spin += (((r.v * dt) / (17 * r.n)) * 180) / Math.PI; // turns exactly as far as it travels
    const speed = Math.min(1, Math.abs(r.v) / (120 * r.n)),
      back = -Math.sign(r.v) || 1,
      wave = Math.sin(now / 70) * 6 * speed;
    const item = r.outer.firstElementChild;
    item
      .querySelector('.ball')
      .setAttribute('transform', `translate(0 ${-r.h.toFixed(1)}) rotate(${spin.toFixed(1)} 0 -16)`);
    item
      .querySelector('.thread')
      .setAttribute(
        'd',
        `M${back * 6}-3q${back * (10 + 8 * speed)} ${9 - wave} ${back * (24 + 18 * speed)} 2`,
      );
    places.yarn = [r.x / W, r.y / H];
    if (Math.abs(r.v) < 5 && !r.h && !r.vh) roll = null;
    else requestAnimationFrame(step);
  }
  addEventListener('catplay', (e) => {
    if (e.detail === 'yarn') kick(+box.dataset.dir || 1);
  });
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-item="yarn"]')) kick(Math.random() < 0.5 ? -1 : 1);
  });

  // hold a thing and drag it anywhere in the area
  // on touch screens, stop the page scrolling while a thing is held
  box.addEventListener(
    'touchmove',
    (e) => {
      if (drag) e.preventDefault();
    },
    { passive: false },
  );

  // MOVING THINGS: hold and drag; places are remembered
  let swallow = false,
    showing = 0;
  box.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('[data-item]');
    swallow = false;
    if (!item || e.button || e.defaultPrevented || drag) return; // defaultPrevented: you picked up the cat
    e.preventDefault();
    roll = null;
    const m = item.parentNode.transform.baseVal.consolidate().matrix;
    drag = {
      id: e.pointerId,
      outer: item.parentNode,
      name: item.dataset.item,
      n: m.a,
      x: e.clientX,
      y: e.clientY,
      fromX: m.e,
      fromY: m.f,
      moved: false,
    };
    drag.timer = setTimeout(() => box.classList.add('editing'), 250);
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    box.classList.add('editing', 'dragging');
    const [x, y] = move(drag.outer, drag.fromX + dx, drag.fromY + dy, drag.n);
    places[drag.name] = [x / W, y / H];
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    clearTimeout(drag.timer);
    // a long hold or a drag is not a click
    if (drag.moved || box.classList.contains('editing')) {
      swallow = true;
      setTimeout(() => {
        swallow = false;
      }, 350);
    }
    if (drag.moved)
      try {
        localStorage.setItem('home-places', JSON.stringify(places));
      } catch {}
    drag = null;
    box.classList.remove('editing', 'dragging');
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('contextmenu', (e) => {
    if (drag) e.preventDefault();
  });
  addEventListener(
    'click',
    (e) => {
      if (swallow) {
        swallow = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  // the area also shows while you change its height
  addEventListener('catarea', () => {
    draw();
    box.classList.add('editing');
    clearTimeout(showing);
    showing = setTimeout(() => box.classList.remove('editing'), 1200);
  });
  addEventListener('catplaces', () => {
    places = {};
    try {
      localStorage.removeItem('home-places');
    } catch {}
    draw();
  });

  // every item answers a click from you, and the cat when it plays with it

  // REACTIONS: hop or shake, with a small emoji
  const say = { bed: '💤', bowl: '🐟', yarn: '🧶', post: '✨' };
  function react(name, byYou) {
    const item = box.querySelector(`[data-item="${name}"]`);
    if (!item) return;
    item.classList.remove('go');
    item.getBoundingClientRect();
    item.classList.add('go');
    const r = item.getBoundingClientRect(),
      pop = document.body.appendChild(document.createElement('span'));
    pop.className = 'pop-up';
    pop.textContent = say[name];
    pop.style.left = r.left + scrollX + r.width / 2 + 'px';
    pop.style.top = r.top + scrollY + 'px';
    setTimeout(() => pop.remove(), 1100);
    if (byYou) window.sfx?.(name === 'bowl' ? 'meow' : 'pop');
  }
  box.addEventListener('click', (e) => {
    const item = e.target.closest('[data-item]');
    if (item) react(item.dataset.item, true);
  });
  addEventListener('catplay', (e) => react(e.detail, false));
  addEventListener('catsize', (e) => {
    cat = e.detail;
    draw();
  });
  // phones resize the page while scrolling (the address bar), so only a new width redraws there
  let width = innerWidth;
  addEventListener('resize', () => {
    if (matchMedia('(hover: none)').matches && innerWidth === width) return;
    width = innerWidth;
    draw();
  });
  if (window.ResizeObserver) new ResizeObserver(draw).observe(document.getElementById('list'));
  // draw again when the pet is switched on, now that the area can be measured
  addEventListener('catmode', (e) => e.detail && draw());
  draw();
})();

// ================= PART 2: THE CAT =================
(() => {
  // SETTINGS: defaults, then whatever the visitor saved earlier
  const defaults = {
    on: false,
    color: '#ff9a5c',
    coat: 'plain',
    size: 22,
    speed: 260,
    area: 100,
    delay: 1,
    trail: true,
    react: true,
    wait: true,
    sleep: true,
    idle: true,
    sound: true,
    volume: 50,
  };
  let o = { ...defaults };
  try {
    Object.assign(o, JSON.parse(localStorage.getItem('home-cat')));
  } catch {}
  o.on = false; // the page opens on Classic; the switch turns the pet on and off
  const save = () => {
    try {
      localStorage.setItem('home-cat', JSON.stringify(o));
    } catch {}
  };
  const add = (html) => {
    document.body.insertAdjacentHTML('beforeend', html);
    return document.body.lastElementChild;
  };

  // sounds are made in the browser, so there are no audio files to upload

  // SOUNDS
  let audio;
  function tone(from, to, length, type = 'sine', wait = 0, loud = 1) {
    const at = audio.currentTime + wait,
      osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, (o.volume / 100) * 0.3 * loud), at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + length);
  }
  const SOUNDS = {
    tap: () => tone(220, 70, 0.12, 'triangle'),
    meow: () => {
      tone(520, 900, 0.18, 'triangle', 0.08, 0.7);
      tone(900, 480, 0.3, 'triangle', 0.26, 0.7);
    },
    purr: () => {
      for (let i = 0; i < 14; i++) tone(70, 55, 0.06, 'sawtooth', i * 0.07, 0.35);
    },
    pop: () => tone(420, 780, 0.09),
    slash: () => {
      tone(1800, 120, 0.28, 'sawtooth', 0, 0.6);
      tone(140, 45, 0.3, 'square', 0.28, 0.5);
    },
    join: () => tone(300, 600, 0.25, 'sine', 0, 0.7),
  };
  // browsers only allow sound after a click or a key press
  const wake = () => {
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
    } catch {}
  };
  // iPhones only count the end of a touch, so listen for that too
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(type, wake, true);
  window.sfx = (name) => {
    if (o.on && o.sound && audio) SOUNDS[name]();
  };

  // SETTINGS PANEL: the cat button at the top right and its controls
  const gear = add(
    '<button id="gear" aria-label="Cat settings" aria-expanded="false" aria-controls="panel">🐈</button>',
  );
  const panel = add(`<div id="panel" hidden>
    <div id="switch" role="group" aria-label="Version"><button type="button" data-mode="classic" aria-pressed="true">Classic</button><button type="button" data-mode="pet" aria-pressed="false">Pet</button></div>
    <label>Fur color <input type="color" data-k="color"></label>
    <label>Coat <select data-k="coat"><option value="plain">Plain</option><option value="stripes">Stripes</option><option value="patches">Patches</option><option value="socks">White socks</option></select></label>
    <label>Size <input type="range" data-k="size" min="14" max="40"></label>
    <label>Speed <input type="range" data-k="speed" min="120" max="600"></label>
    <label>Area height <input type="range" data-k="area" min="40" max="200" step="5"></label>
    <label><span style="white-space:nowrap">Cursor delay: <output id="secs"></output></span><input type="range" data-k="delay" min="0" max="5" step="0.5"></label>
    <label>Paw prints <input type="checkbox" data-k="trail"></label>
    <label>Tap where I click <input type="checkbox" data-k="react"></label>
    <label>Buttons wait for the tap <input type="checkbox" data-k="wait"></label>
    <label>Does things on its own <input type="checkbox" data-k="idle"></label>
    <label>Nap when bored <input type="checkbox" data-k="sleep"></label>
    <label>Sounds <input type="checkbox" data-k="sound"></label>
    <label>Volume <input type="range" data-k="volume" min="0" max="100"></label>
    <div id="tricks">${['Eat', 'Play', 'Scratch', 'Sit', 'Groom', 'Jump', 'Stretch', 'Meow', 'Sleep'].map((n) => `<button type="button" data-trick="${n}">${n}</button>`).join('')}</div>
    <button id="reset">Reset cat</button> <button type="button" id="replace">Reset places</button></div>`);
  const secs = () => (panel.querySelector('#secs').textContent = o.delay + ' s');
  const fill = () => {
    panel
      .querySelectorAll('[data-k]')
      .forEach((i) => (i.type === 'checkbox' ? (i.checked = o[i.dataset.k]) : (i.value = o[i.dataset.k])));
    secs();
  };
  panel.oninput = (e) => {
    const i = e.target,
      k = i.dataset.k;
    if (!k) return;
    o[k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value;
    save();
    if (k === 'delay') secs();
    if (k === 'area') dispatchEvent(new Event('catarea'));
    if (k === 'size') dispatchEvent(new CustomEvent('catsize', { detail: o.size }));
  };
  panel.querySelector('#reset').onclick = () => {
    o = { ...defaults, on: true };
    save();
    fill();
    dispatchEvent(new CustomEvent('catsize', { detail: o.size }));
  };
  panel.querySelector('#replace').onclick = () => dispatchEvent(new Event('catplaces'));
  panel.querySelector('#switch').onclick = (e) => {
    const mode = e.target.dataset.mode;
    if (!mode) return;
    const on = mode === 'pet';
    document.body.classList.toggle('pet', on);
    panel.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b === e.target));
    show(false);
    dispatchEvent(new CustomEvent('catmode', { detail: on }));
  };
  const show = (open) => {
    panel.hidden = !open;
    gear.setAttribute('aria-expanded', open);
  };
  gear.onclick = () => {
    fill();
    show(panel.hidden);
  };
  addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#panel, #gear')) show(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      show(false);
      gear.focus();
    }
  });
  // using the settings must not join the split button again
  for (const el of [gear, panel]) el.addEventListener('click', (e) => e.stopPropagation());

  // DRAWING SURFACE: a see-through layer over the whole page
  const canvas = add(
    '<canvas aria-hidden="true" style="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6"></canvas>',
  );
  const page = canvas.getContext('2d');
  if (!page) return;
  const resize = () => {
    const k = devicePixelRatio || 1;
    canvas.width = innerWidth * k;
    canvas.height = innerHeight * k;
    page.setTransform(k, 0, 0, k, 0, 0);
  };
  addEventListener('resize', resize);
  resize();

  // ───── the cat is drawn on its own small canvas (160 x 100 units), then placed on the page ─────

  // DRAWING: the cat is drawn on a small hidden canvas, then copied to the page
  const little = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  };
  const g = little(1, 1),
    lay = little(1, 1),
    tmp = little(1, 1),
    half = little(160, 100),
    small = little(80, 50);
  let K = 0,
    F = '',
    D = '',
    face = 1;
  function fit(scale) {
    const k = (scale * (devicePixelRatio || 1)) / 4;
    if (k === K) return;
    K = k;
    for (const c of [g, lay, tmp]) {
      c.canvas.width = Math.round(640 * K);
      c.canvas.height = Math.round(400 * K);
    }
  }
  const place = (c) => c.setTransform(4 * K, 0, 0, 4 * K, 310 * K, 350 * K);

  // Basic shapes: mix blends two numbers, oval and line draw, wipe clears
  const mix = (a, b, k) => a + (b - a) * k;
  const oval = (c, x, y, rx, ry, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
  };
  const line = (c, p, w, col) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.quadraticCurveTo(p[2], p[3], p[4], p[5]);
    c.stroke();
  };
  const wipe = (c) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  };

  // Draws one body part with soft shading on its edges
  function part(draw) {
    wipe(lay);
    place(lay);
    draw(lay);
    const edge = (color, dx, dy) => {
      wipe(tmp);
      tmp.globalCompositeOperation = 'source-over';
      tmp.drawImage(lay.canvas, 0, 0);
      tmp.globalCompositeOperation = 'source-in';
      tmp.fillStyle = color;
      tmp.fillRect(0, 0, g.canvas.width, g.canvas.height);
      // shrinking the shape and stretching it back gives a cheap soft edge in every browser
      half.clearRect(0, 0, 160, 100);
      half.drawImage(lay.canvas, dx / 4, dy / 4, 160, 100);
      small.clearRect(0, 0, 80, 50);
      small.drawImage(half.canvas, 0, 0, 80, 50);
      half.clearRect(0, 0, 160, 100);
      half.drawImage(small.canvas, 0, 0, 160, 100);
      tmp.globalCompositeOperation = 'destination-out';
      tmp.drawImage(half.canvas, 0, 0, g.canvas.width, g.canvas.height);
      lay.save();
      lay.setTransform(1, 0, 0, 1, 0, 0);
      lay.globalCompositeOperation = 'source-atop';
      lay.globalAlpha = 0.25;
      lay.drawImage(tmp.canvas, 0, 0);
      lay.restore();
    };
    edge('#7a2c10', -15, -22);
    edge('#fff', 13, 18);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(lay.canvas, 0, 0);
  }

  // COAT: stripes and patches
  const shade = (hex, k) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(hex.slice(i, i + 2), 16) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  // coat patterns are painted only where the cat already is
  function bodyCoat(c, x1, y1, x2, y2) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const at = (k) => [mix(x1, x2, k), mix(y1, y2, k)];
    if (o.coat === 'stripes')
      for (const k of [0.15, 0.45, 0.75]) {
        const [x, y] = at(k);
        line(c, [x, y - 17, x + 5, y - 9, x + 2, y - 1], 4, 'rgba(0,0,0,.2)');
      }
    if (o.coat === 'patches') {
      const [a, b] = at(0.2),
        [x, y] = at(0.65);
      oval(c, a, b - 7, 11, 8, 'rgba(60,35,25,.55)');
      oval(c, x, y + 4, 8, 6, 'rgba(255,255,255,.9)');
    }
    c.restore();
  }
  function headCoat(c, x, y, h) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    if (o.coat === 'stripes')
      for (const i of [-5, 0, 5])
        line(c, [x + i, y - h, x + i, y - h + 4, x + i, y - h + 8], 2.5, 'rgba(0,0,0,.2)');
    if (o.coat === 'patches') oval(c, x - 10, y - 8, 9, 8, 'rgba(60,35,25,.55)');
    c.restore();
  }
  // words must stay readable when the cat faces left
  const word = (text, x, y) => {
    g.save();
    g.translate(x, y);
    g.scale(face, 1);
    g.fillText(text, 0, 0);
    g.restore();
  };

  // ───── moves ─────

  // ANIMATION STATE
  // POSE: moves done sitting or lying. A: current position of each body part.
  // SPRING: the parts that bounce a little instead of easing.
  const POSE = { Sit: 'sit', Groom: 'sit', Tap: 'sit', Meow: 'sit', Sleep: 'lie' };
  const ACTS = ['Stand', 'Eat', 'Play', 'Scratch', 'Jump', 'Stretch', 'Held', 'Fall', 'Land']; // done on the standing body
  const W = { sit: 0, lie: 0 };
  const A = {
    pawX: 0,
    pawY: 0,
    hx: 0,
    hy: 0,
    tilt: 0,
    back: 0,
    tongue: 0,
    mouth: 0,
    still: 0,
    hipX: 0,
    hipY: 0,
    shX: 0,
    shY: 0,
    fpX: 0,
    fpY: 0,
    hpX: 0,
    hpY: 0,
    arch: 0,
    tail: 0,
    ears: 0,
    pupil: 0,
    happy: 0,
    squash: 0,
    lid: 0,
    tx: 0,
    ty: 0,
  };
  const SPRING = ['tx', 'ty', 'hipX', 'hipY', 'shX', 'shY', 'arch', 'tail', 'ears', 'squash'],
    vel = {};
  const hearts = [];
  let move = 'Sit',
    v = 0,
    ph = 0,
    actT = 0,
    swayPh = 0,
    purr = 0,
    time = 0;
  const toward = (a, b, step) => a + Math.max(-step, Math.min(step, b - a));

  // eases through a list of [time, value] keys
  const kf = (x, keys) => {
    let i = 1;
    while (i < keys.length - 1 && x > keys[i][0]) i++;
    const [a, va] = keys[i - 1],
      [b, vb] = keys[i],
      k = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return va + (vb - va) * k * k * (3 - 2 * k);
  };
  // where the head and paws want to be for the current move

  // BODY POSITIONS for each move (groom, jump, stretch, eat, sleep and so on).
  // In the tables, each row is a time in seconds followed by one value per body part.
  function targets() {
    const T = {
      pawX: 0,
      pawY: 0,
      hx: 0,
      hy: 0,
      tilt: 0,
      back: 0,
      tongue: 0,
      mouth: 0,
      still: 0,
      hipX: 0,
      hipY: 0,
      shX: 0,
      shY: 0,
      fpX: 0,
      fpY: 0,
      hpX: 0,
      hpY: 0,
      arch: 0,
      tail: 0,
      ears: 0,
      pupil: 0,
      happy: 0,
      squash: 0,
      lid: 0,
      tx: 0,
      ty: 0,
    };
    let shut = false,
      ring = 0;
    const ready = !POSE[move] || W[POSE[move]] > 0.98;
    if (move === 'Tap' && ready) {
      const k = actT % 2.6;
      T.pawX = kf(k, [
        [0, 0],
        [0.4, 0],
        [0.95, 11],
        [1.2, 13],
        [1.34, 21],
        [1.8, 21],
        [2.5, 0],
      ]);
      T.pawY = kf(k, [
        [0, 0],
        [0.4, 0],
        [0.95, -23],
        [1.2, -27],
        [1.34, 0],
        [1.8, 0],
        [2.1, -6],
        [2.5, 0],
      ]);
      T.hy = kf(k, [
        [0, 0],
        [0.4, 3],
        [1.2, 1],
        [1.34, 5],
        [1.8, 4],
        [2.5, 0],
      ]);
      T.tilt = kf(k, [
        [0, 0],
        [0.4, 0.15],
        [1.2, 0.08],
        [1.34, 0.22],
        [1.8, 0.18],
        [2.5, 0],
      ]);
      if (k > 1.34 && k < 1.85) ring = (k - 1.34) / 0.5;
    }
    if (move === 'Groom' && ready) {
      const k = actT % 9.5,
        lick = Math.max(0, Math.sin(time * 13));
      T.pawX = kf(k, [
        [0, 0],
        [0.6, 4],
        [3, 4],
        [3.4, 12],
        [4.6, 12],
        [5.2, 0],
      ]);
      T.pawY = kf(k, [
        [0, 0],
        [0.6, -29],
        [3, -29],
        [3.4, -41],
        [4.6, -41],
        [5.2, 0],
      ]);
      if (k > 0.6 && k < 3) {
        T.pawY += lick * 2;
        T.hy = 5 - lick * 2.5;
        T.tilt = 0.25;
        T.tongue = lick;
        shut = true;
      }
      if (k > 3.4 && k < 4.6) {
        T.pawX += Math.cos(k * 11) * 3;
        T.pawY += Math.sin(k * 11) * 5;
        T.tilt = 0.18;
        shut = true;
      }
      T.back = kf(k, [
        [5.2, 0],
        [6, 1],
        [8.4, 1],
        [9.2, 0],
      ]);
      if (k > 6.1 && k < 8.3) {
        T.hy += 4 - lick * 4;
        T.hx = -lick * 2;
        T.tongue = lick;
        shut = true;
      }
    }
    const standing = v < 0.05 && Math.max(W.sit, W.lie) < 0.02;
    if (ACTS.includes(move)) T.still = 1;
    // fills every listed part of the body from [time, value, value, ...] rows
    const act = (k, names, rows) =>
      names.forEach(
        (n, i) =>
          (T[n] = kf(
            k,
            rows.map((row) => [row[0], row[i + 1]]),
          )),
      );
    if (move === 'Jump' && standing) {
      const k = actT % 4.4;
      //  time  hipX hipY shX shY fpX fpY  hpX  hpY  head tail ears squash pupil
      act(
        k,
        ['hipX', 'hipY', 'shX', 'shY', 'fpX', 'fpY', 'hpX', 'hpY', 'hy', 'tail', 'ears', 'squash', 'pupil'],
        [
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          [0.6, -5, 12, -1, 15, 6, 0, 4, 0, 7, -10, 0.2, -0.14, 1], // sinks down, pupils wide
          [1.4, -7, 10, -2, 16, 6, 0, 4, 0, 8, -9, 0.3, -0.16, 1], // wiggles, locked on
          [1.6, -4, 5, 5, -15, 4, -17, -7, 0, -4, 0, 0.5, 0.18, 1], // springs open
          [1.85, 0, -13, 9, -17, 18, -17, -23, -7, -2, 8, 0.7, 0.14, 0.6], // longest, in flight
          [2.08, 5, -16, 9, -5, 22, -4, -4, -19, 3, 12, 0.4, 0.04, 0.3],
          [2.24, 7, -10, 5, 10, 14, 0, 10, -14, 7, 13, 0.2, -0.12, 0], // front paws take the weight
          [2.45, 0, 13, 1, 9, 8, 0, 10, 0, 8, 2, 0, -0.16, 0], // body squashes
          [2.9, 0, -3, 0, -4, 0, 0, 0, 0, -4, 9, 0, 0.08, 0], // bounces up, proud
          [3.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 0, 0, 0],
          [4.4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        ],
      );
      if (k > 0.75 && k < 1.45) {
        const w = Math.sin((k - 0.75) * 26);
        T.hipX += w * 4.5;
        T.hipY += Math.abs(w) * -2;
        T.tail += w * 7;
      }
      if (k > 2.85 && k < 3.8) T.happy = 1;
    }
    if (move === 'Stretch' && standing) {
      const k = actT % 10;
      //  time hipX hipY shX shY fpX hpX arch  head tilt tail mouth ears squash happy
      act(
        k,
        [
          'hipX',
          'hipY',
          'shX',
          'shY',
          'fpX',
          'hpX',
          'arch',
          'hy',
          'tilt',
          'tail',
          'mouth',
          'ears',
          'squash',
          'happy',
        ],
        [
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          [0.5, 2, 3, 2, -3, 0, 0, 3, -2, 0, 0, 0, 0, -0.06, 0], // little wind up
          [1.8, -9, -6, -2, 15, 27, 0, -6, 3, -0.1, 9, 0, 0.2, 0, 1], // sinks into the bow
          [2.9, -13, -8, -3, 18, 32, 0, -8, -6, -0.32, 11, 1, 0.9, 0.14, 0], // huge yawn, all the way
          [3.6, -11, -7, -3, 17, 31, 0, -7, -3, -0.22, 10, 0.2, 0.4, 0, 1], // ahh
          [4.9, 11, 5, 8, -6, 10, -14, -5, -9, -0.28, 6, 0, 0.1, 0.08, 1], // flows forward
          [6.0, 14, 6, 9, -7, 9, -30, -7, -12, -0.36, 0, 0, 0, 0.12, 1], // back legs, toes reaching
          [7.0, 8, -3, -7, -2, 0, 0, 15, 10, 0.2, 3, 0, 0.2, -0.08, 0],
          [7.9, 9, -6, -10, -3, -2, 0, 25, 14, 0.26, 5, 0, 0.3, -0.12, 1], // high arch
          [8.8, 0, 1, 0, 1, 0, 0, -3, -2, 0, 8, 0, 0, 0.05, 1], // melts back, content
          [10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        ],
      );
      // muscles tremble at the far end of each stretch
      if ((k > 2.6 && k < 3.2) || (k > 5.7 && k < 6.4) || (k > 7.6 && k < 8.1)) {
        const w = Math.sin(k * 48);
        T.hipX += w * 0.7;
        T.tail += w * 2.5;
        T.hy += w * 0.5;
      }
      shut = T.mouth > 0.3;
    }
    // head down in the bowl, chewing; now and then it looks up and licks its lips
    if (move === 'Eat' && standing) {
      const k = actT,
        down = kf(k, [
          [0, 0],
          [0.7, 1],
        ]),
        chew = Math.sin(k * 13),
        up = k % 4 > 3.1 ? 1 : 0;
      Object.assign(T, {
        hy: down * (up ? 2 : 15 + chew * 2.5),
        hx: down * (up ? 0 : 5),
        tilt: down * (up ? -0.08 : 0.2 + chew * 0.03),
        shY: down * (up ? 1 : 7),
        hipY: -down * 2,
        tail: 9 + Math.sin(k * 3) * 5,
        ears: 0.15,
        tongue: up ? Math.max(0, Math.sin(k * 18)) : 0,
        happy: up,
      });
      shut = !up && down > 0.9;
    }
    // crouch, wiggle, then bat the ball with a front paw
    if (move === 'Play' && standing) {
      const k = actT % 1.6;
      act(
        k,
        ['pawX', 'pawY', 'shY', 'hipY', 'hy', 'tail', 'pupil', 'squash'],
        [
          [0, 0, 0, 4, 0, 3, 8, 1, 0],
          [0.45, -5, -24, 10, -3, 7, 14, 1, -0.08],
          [0.7, 22, -13, 6, 1, 5, 4, 1, 0.08],
          [0.95, 17, -2, 7, 1, 6, 6, 1, 0],
          [1.6, 0, 0, 4, 0, 3, 8, 1, 0],
        ],
      );
      if (k < 0.5) T.tail += Math.sin(k * 30) * 5;
    }
    // stretched up the post, raking it with one paw and then the other
    if (move === 'Scratch' && standing) {
      const up = kf(actT, [
          [0, 0],
          [0.6, 1],
        ]),
        rake = Math.sin(actT * 9) * up;
      Object.assign(T, {
        shY: -15 * up,
        shX: -5 * up,
        hipY: 4 * up,
        fpX: 13 * up,
        fpY: (-37 + rake * 9) * up,
        pawY: -rake * 18,
        hx: -5 * up,
        hy: -7 * up + rake,
        tilt: -0.12 * up,
        tail: 14 * up + rake * 3,
        happy: up > 0.9 ? 1 : 0,
      });
    }
    if (move === 'Meow' && ready) {
      const k = actT % 2.4,
        m = kf(k, [
          [0.3, 0],
          [0.55, 1],
          [1.05, 1],
          [1.3, 0],
        ]);
      T.mouth = m * 0.75;
      T.hy = -m * 3;
      T.tilt = -m * 0.1;
    }
    if (move === 'Sleep' && ready) {
      const k = actT;
      // yawn, grow drowsy, rest the chin, then dream
      T.mouth = kf(k, [
        [0.3, 0],
        [0.9, 1],
        [1.5, 1],
        [2, 0],
      ]);
      T.lid = kf(k, [
        [0, 0],
        [0.6, 0.5],
        [1.5, 0.9],
        [2.2, 0.25],
        [3, 0.7],
        [3.6, 1],
      ]);
      T.hy = kf(k, [
        [0, -3],
        [0.9, -8],
        [2, -3],
        [2.6, 0],
        [3.8, 6],
      ]);
      T.tilt = kf(k, [
        [0, 0],
        [2.6, 0],
        [3.8, 0.2],
      ]);
      T.hx = kf(k, [
        [2.6, 0],
        [3.8, 2],
      ]);
      if (k > 3.6 || T.mouth > 0.3) shut = true;
      const d = (k - 4) % 11; // paws paddle while chasing the dream fish
      if (k > 4 && d > 3 && d < 4.6) {
        T.pawX = Math.sin(k * 19) * 2.5;
        T.pawY = -Math.abs(Math.sin(k * 19)) * 2;
      }
    }
    if (move === 'Held') {
      // limp like a kitten in its mother's mouth: paws and tail hang down
      const kick = actT % 3.2 < 0.6 ? Math.sin(actT * 22) * 3 : 0;
      Object.assign(T, {
        fpX: -20 + kick,
        fpY: -15,
        hpX: -21 - kick,
        hpY: -13,
        hx: 2,
        hy: 19,
        tilt: 1.15,
        ears: 0.8,
        tail: 0,
        tx: -16,
        ty: 44,
      });
      T.pupil = actT < 0.8 ? 1 : 0;
      T.mouth = actT > 0.15 && actT < 0.6 ? 0.6 : 0;
      T.lid = actT > 0.8 ? 0.35 : 0;
    }
    if (move === 'Fall')
      Object.assign(T, {
        fpX: 10,
        fpY: -2,
        hpX: -10,
        hpY: -2,
        arch: 9,
        tail: 22,
        pupil: 1,
        ears: 0.6,
        mouth: 0.35,
      });
    if (move === 'Land') {
      const k = actT;
      const low = kf(k, [
        [0, 1],
        [0.14, 1],
        [0.34, -0.25],
        [0.5, 0],
      ]);
      Object.assign(T, {
        hipY: low * 12,
        shY: low * 14,
        hy: low * 5,
        squash: -low * 0.18,
        fpX: low * 7,
        hpX: -low * 5,
        ears: low,
      });
      if (k < 0.3) shut = true;
      if (k > 0.55 && k < 1) {
        T.tilt = Math.sin(k * 38) * 0.3;
        T.tail = 10;
        shut = true;
      } // shakes it off
      if (k > 1.05) T.happy = 1;
    }
    if (purr > 0) {
      T.happy = 1;
      T.tilt += 0.12;
    }
    return { T, shut, ring };
  }

  // PAINTING: legs, tail, body, head, face, dream bubble and hearts
  function cat(t, shut, ring) {
    const trot = Math.min(1, v),
      r = Math.max(0, v - 1); // r: 0 trotting, 1 full gallop
    const smooth = (x) => x * x * (3 - 2 * x),
      S = smooth(W.sit),
      L = smooth(W.lie);
    const up = (1 - S) * (1 - L),
      move_ = 1 - A.still; // move_: how much the legs are stepping
    const e = Math.sin(ph),
      gather = Math.max(0, -e) * r;
    const air = r * Math.max(0, Math.abs(e) - 0.5) * 10,
      bob = Math.abs(e) * mix(1.5, 4, trot) * (1 - r) * up * move_ + air;
    const breath = Math.sin(t * 2.2) * L,
      lift = Math.max(0, -Math.max(A.hipY, A.shY));
    const half = 26 * (1 + 0.14 * e * r),
      by = -28 - bob + 4 * r * up,
      hip = -half + 9,
      sh = half - 9;
    // blends a standing value toward the sitting, stretching and lying ones
    const pose = (stand, sit, lie) => mix(mix(stand, sit, S), lie, L);
    const hipX = pose(hip, -8, -15) + A.hipX,
      hipY = pose(by, -13, -12 - breath * 0.6) + A.hipY;
    const shX = pose(sh, 9, 11) + A.shX,
      shY = pose(by, -32, -13 - breath) + A.shY;
    let hx = pose(half + 1 + 5 * r, 15, 23) + A.hx + A.shX,
      hy = pose(by - 15 + 9 * r * up, -50, -22 - breath) + A.hy + A.shY;
    const h = 17,
      pawX = A.pawX,
      pawY = A.pawY,
      back = A.back;
    hx = mix(hx, -3, back);
    hy = mix(hy, -37, back);
    const dir = 1 - 2 * back,
      tilt = A.tilt * dir - 0.5 * back; // dir: face slides left to look back
    const asleep = move === 'Sleep' && actT > 3.6 && W.lie > 0.98;
    // now and then one ear and the tail tip flick
    const twitch = asleep && actT % 5 < 0.35 ? Math.sin(((actT % 5) / 0.35) * Math.PI * 2) : 0;
    // tilts everything on the head together
    const headed = (c, draw) => {
      c.save();
      c.translate(hx, hy);
      c.rotate(tilt);
      c.scale(1 - A.squash * 0.6, 1 + A.squash);
      c.translate(-hx, -hy);
      draw();
      c.restore();
    };
    // one leg: an ordinary step blended into the gallop, where each pair moves together
    const leg = (c, front, far, col, forearm) => {
      const x = front ? shX + (far ? 3 : -1) : hipX + (far ? 3 : -1),
        top = front ? shY : hipY;
      // walking moves diagonal pairs together: left front with right back, and the reverse
      const q = ph + (far ? (front ? mix(0, 0.4, trot) : Math.PI) : front ? Math.PI : 0);
      const sx = x + Math.sin(q) * mix(7, 13, trot) * move_,
        sy = -5.5 - Math.max(0, Math.cos(q)) * mix(5, 10, trot) * move_;
      const p2 = ph + (far ? 0.35 : 0),
        reach = (front ? 1 : -1) * Math.sin(p2);
      const gx = x + reach * (front ? 28 : 23) + (front ? 6 : -4),
        gy = -5.5 - Math.max(0, (front ? 1 : -1) * Math.cos(p2)) * 13 - air;
      const o = far ? 4 : 0,
        ax = front ? A.fpX : A.hpX,
        ay = front ? A.fpY : A.hpY;
      const px =
        pose(
          mix(sx, gx, r),
          front ? shX + (far ? 7 : 2) : hipX + (far ? 17 : 12),
          front ? 32 + o : hipX + 13 + o,
        ) +
        ax +
        (front && !far ? pawX : 0);
      const py = pose(mix(sy, gy, r), -5.5, -4.5) + ay + (front && !far ? pawY : 0);
      const bend =
        pose(front ? mix(2, -reach * 5, r) : mix(-5, -7 - gather * 6, r), front ? 0 : -11, front ? 0 : -4) +
        (front ? 0 : -Math.max(0, A.hipY) * 0.8);
      const cx = (x + px) / 2 + bend,
        cy = (top + py) / 2 + 4;
      // forearm: just the lower half of the same curve, so it lines up exactly with the arm
      line(
        c,
        forearm
          ? [(x + 2 * cx + px) / 4, (top + 2 + 2 * cy + py) / 4, (cx + px) / 2, (cy + py) / 2, px, py]
          : [x, top + 2, cx, cy, px, py],
        11,
        col,
      );
      oval(c, px + 2, py + 1, 7.5, 5.5, o.coat === 'socks' ? '#fff' : col);
    };
    wipe(g);
    place(g);
    g.globalAlpha = move === 'Held' || move === 'Fall' ? 0 : Math.max(0, 1 - Math.abs(lean) * 3);
    oval(g, 0, 4, Math.max(20, 40 - (air + lift) * 0.6), 3.5, 'rgba(30,40,70,.18)');
    g.globalAlpha = 1;
    if (L > 0.01) {
      g.globalAlpha = L;
      oval(g, -58, -70, 8, 8, '#f2c14e');
      g.globalCompositeOperation = 'destination-out';
      oval(g, -54, -73, 7, 7, '#000');
      g.globalCompositeOperation = 'source-over';
      [
        [-40, -78],
        [-68, -52],
        [-24, -70],
        [52, -76],
        [66, -52],
        [34, -82],
      ].forEach(([x, y], i) => {
        g.globalAlpha = L * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i * 1.7)));
        line(g, [x - 2, y, x, y, x + 2, y], 0.8, '#f2c14e');
        line(g, [x, y - 2, x, y, x, y + 2], 0.8, '#f2c14e');
      });
      if (spot?.name !== 'bed') {
        g.globalAlpha = L;
        oval(g, 3, 3, 50, 8.5, '#6774c9');
        oval(g, 3, 1, 45, 6, '#8f9be3');
      }
      g.globalAlpha = 1;
    }
    const sway = Math.sin(swayPh) * 7 * (1 - r * 0.6);
    part((c) => {
      leg(c, false, true, D);
      leg(c, true, true, D);
    });
    part((c) =>
      line(
        c,
        [
          hipX - 4,
          hipY - 2,
          pose(-half - 22, -44, -38) + A.hipX,
          pose(mix(by - 4, by - 8 + e * 8, r), 2, 3) + A.hipY - A.tail * 0.5,
          pose(mix(-half - 10 + sway, -half - 34, r), -22 + sway * 0.6, 4 + sway * 0.3) + A.hipX + A.tx,
          pose(mix(by - 30, by - 10 - e * 7, r), -3, -2) + A.hipY - A.tail + A.ty,
        ],
        9,
        F,
      ),
    );
    part((c) => {
      leg(c, false, false, F);
      leg(c, true, false, F);
      line(
        c,
        [
          hipX,
          hipY,
          pose(0, -3, -2) + (A.hipX + A.shX) / 2,
          pose(by - gather * 20 + r * e * 3, -27, -22 - breath * 2) + (A.hipY + A.shY) / 2 - A.arch,
          shX,
          shY,
        ],
        (29 - 3 * r * Math.max(0, e)) *
          Math.max(
            0.84,
            Math.min(1.12, 1 - (Math.hypot(shX - hipX, shY - hipY) / (half * 2 - 18) - 1) * 0.35 * A.still),
          ),
        F,
      );
      oval(c, hipX, hipY + 2, pose(13, 15, 16), pose(14, 13, 12), F);
      oval(c, shX + 1, shY + 1, 12, 13, F);
      line(c, [shX - 3, shY, shX + 4, shY - 5, hx - 3 * dir, hy + 4], 17, F);
      bodyCoat(c, hipX, hipY, shX, shY);
    });
    if (L > 0.5) {
      // the tail wraps round in front, with a lazy tip
      g.globalAlpha = Math.min(1, (L - 0.5) * 2);
      part((c) => {
        line(c, [hipX - 9, hipY + 1, -36, 6, -4, -3], 10, F);
        line(c, [-4, -3, 5, -6, 13, -4 - Math.abs(twitch) * 5 - breath * 0.5], 9, F);
      });
      place(g);
      line(g, [9, -4.6, 11, -4.6, 13, -4 - Math.abs(twitch) * 5 - breath * 0.5], 6, '#ffe9d8');
      g.globalAlpha = 1;
    }
    const raised = move === 'Groom' && pawY < -16; // a paw washing the face goes in front of the head
    part((c) =>
      headed(c, () => {
        for (const k of [-1, 1]) {
          c.fillStyle = c.strokeStyle = F;
          c.lineJoin = 'round';
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(hx + k * h * 0.95, hy - h * 0.2);
          c.lineTo(
            hx + k * h * (0.75 + A.ears * 0.35) - r * 9 + (k < 0 ? twitch * 5 : 0),
            hy - h * (1.3 - 0.3 * r - A.ears * 0.45),
          );
          c.lineTo(hx + k * h * 0.15, hy - h * 0.8);
          c.closePath();
          c.fill();
          c.stroke();
        }
        oval(c, hx, hy, h * 1.1, h * 0.95, F);
        headCoat(c, hx, hy, h);
      }),
    );
    place(g);
    headed(g, () => {
      const fx = hx + 3 * dir;
      oval(g, fx, hy + h * 0.42, h * 0.55, h * 0.36, '#ffe9d8');
      for (const k of [-1, 1]) {
        const x = fx + k * h * 0.42;
        oval(g, fx + k * h * 0.78, hy + h * 0.3, 3.5 + A.happy, 2 + A.happy * 0.6, 'rgba(255,130,150,.45)');
        if (A.happy > 0.5) line(g, [x - 4, hy + 1, x, hy - 6, x + 4, hy + 1], 1.7, '#2b1c22');
        else if (shut || t % 3.5 < 0.12) line(g, [x - 4, hy - 1, x, hy + 1, x + 4, hy - 1], 1.5, '#2b1c22');
        else {
          oval(
            g,
            x,
            hy - 1,
            3 + A.pupil * 1.4,
            (mix(3.8, 2.8, r) + A.pupil * 1.1) * Math.max(0.15, 1 - A.lid),
            '#2b1c22',
          );
          if (A.lid < 0.4) oval(g, x + 1, hy - 2.2, 1.1, 1.1, '#fff');
        }
        for (const j of [0, 4])
          line(
            g,
            [
              fx + k * h * 0.5,
              hy + h * 0.4 + j / 2,
              fx + k * h,
              hy + h * 0.3 + j / 2,
              fx + k * h * 1.4 - r * 5,
              hy + h * 0.25 + j,
            ],
            0.5,
            'rgba(130,110,100,.8)',
          );
      }
      oval(g, fx, hy + h * 0.28, 2.4, 1.7, '#d9566f');
      if (A.mouth > 0.08) {
        oval(g, fx, hy + h * 0.55 + A.mouth * 1.5, 1.5 + A.mouth * 2, A.mouth * 4, '#7a2e3c');
        oval(g, fx, hy + h * 0.55 + A.mouth * 3.5, 1 + A.mouth * 1.3, A.mouth * 1.5, '#f2708c');
      } else {
        line(g, [fx - 4, hy + h * 0.45, fx - 2, hy + h * 0.57, fx, hy + h * 0.42], 1, '#6b4048');
        line(g, [fx, hy + h * 0.42, fx + 2, hy + h * 0.57, fx + 4, hy + h * 0.45], 1, '#6b4048');
      }
      if (A.tongue > 0.2) oval(g, fx, hy + h * 0.56 + A.tongue * 2, 2.4, 1.5 + A.tongue * 2, '#f2708c');
    });
    if (raised) part((c) => leg(c, true, false, F, true));
    if (ring) {
      place(g);
      g.strokeStyle = `rgba(255,120,60,${1 - ring})`;
      g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(shX + 25, 0, 4 + ring * 14, 1.5 + ring * 4, 0, 0, 7);
      g.stroke();
    }
    place(g);
    g.textAlign = 'center';
    if (asleep)
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.35 + i / 3) % 1;
        g.globalAlpha = Math.sin(k * Math.PI);
        g.fillStyle = '#6f7fd8';
        g.font = `bold ${5 + k * 6}px system-ui,sans-serif`;
        word('z', hx + 14 + k * 14, hy - 18 - k * 26);
      }
    const d = (actT - 4) % 11;
    if (asleep && actT > 4 && d > 1 && d < 7) {
      g.globalAlpha = Math.min(1, (d - 1) * 2, (7 - d) * 2);
      const y = -58 + Math.sin(t * 1.6) * 1.5;
      oval(g, 6, -42, 2, 2, '#fff');
      oval(g, 0, -47, 3.2, 3, '#fff');
      oval(g, -18, y, 19, 13, '#fff');
      const x = -19 + Math.sin(t * 3) * 3,
        wag = Math.sin(t * 9) * 2;
      oval(g, x, y, 8, 5, '#5aa9d6');
      g.fillStyle = '#5aa9d6';
      g.beginPath();
      g.moveTo(x - 6, y);
      g.lineTo(x - 13, y - 5 + wag);
      g.lineTo(x - 13, y + 5 + wag);
      g.closePath();
      g.fill();
      oval(g, x + 4, y - 1, 1.2, 1.2, '#1d2433');
      g.globalAlpha = 1;
    }
    if (move === 'Meow' && A.mouth > 0.2) {
      g.globalAlpha = Math.min(1, A.mouth * 1.8);
      g.fillStyle = '#d9566f';
      g.font = 'bold 9px system-ui,sans-serif';
      word('meow!', hx + 30, hy - 18);
    }
    for (const p of hearts) {
      if (p.age < 0) continue;
      g.globalAlpha = Math.max(0, 1 - p.age / 1.4);
      const x = p.x + Math.sin(p.age * 6) * 3,
        y = p.y - p.age * 14;
      g.fillStyle = '#f2607f';
      g.beginPath();
      g.moveTo(x, y + 4);
      g.bezierCurveTo(x - 8, y - 1, x - 3, y - 7, x, y - 2);
      g.bezierCurveTo(x + 3, y - 7, x + 8, y - 1, x, y + 4);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // ───── following the pointer ─────

  // FOLLOWING THE POINTER: where the cat and the cursor are
  const mouse = { x: 0, y: 0 },
    me = { x: 0, y: 0 };
  let seen = false,
    moving = false,
    tap = null,
    trick = null,
    rest = 0,
    fast = 0,
    bits = [],
    stepped = 0;
  let last = performance.now(),
    moved = last;
  const FINISH = { Eat: 8, Play: 6.4, Scratch: 6, Groom: 9.5, Stretch: 10, Meow: 2.4, Jump: 4.4 };
  const DURATION = {
    Eat: 8,
    Play: 6.4,
    Scratch: 6,
    Sit: 5,
    Groom: 9.5,
    Jump: 4.4,
    Stretch: 10,
    Meow: 2.4,
    Sleep: Infinity,
  };
  // a little bigger on large screens
  const size = () => (o.size / 22) * Math.max(1, Math.min(2, Math.min(innerWidth, innerHeight) / 700));
  let heading = 0,
    lean = 0; // where it is running, and how far the body is turned that way
  // the cat comes in from just past the bottom left corner
  const appear = () => {
    me.x = -60 * size();
    me.y = innerHeight - 12;
    seen = true;
    spot = null;
  };
  const away = () =>
    !seen || me.x < -20 || me.x > innerWidth + 20 || me.y < 0 || me.y - 60 * size() > innerHeight;

  // ───── life in the house ─────

  // LIFE WITH ITS THINGS: what the cat does when you are not moving
  let outside = false,
    spot = null,
    playAt = 0;
  let called = false; // you asked for it while it was busy, so it comes when it is done
  let since = null,
    arrive = 0; // when the cursor came onto the page
  const pointer = { x: 0, y: 0 };
  // a napping cat gets up where it is (a nap you asked for with the Sleep button goes on)
  function rouse() {
    if (move !== 'Sleep' || trick) return;
    called = true;
    stay = spot = null;
    use('Stand');
  }
  // once you have been here long enough, the cat comes to you from whatever it was doing
  function come() {
    if (since === null || pointer.busy || !o.on || trick || tap || carry || fall || land) return;
    if (!seen)
      appear(); // only the first time does it walk in from the side
    else if (onCat({ clientX: pointer.x, clientY: pointer.y }))
      return; // you are reaching to pet it
    else rouse();
    outside = false;
    if (actT < (FINISH[move] || 0)) called = true;
    mouse.x = pointer.x;
    mouse.y = pointer.y;
    moved = performance.now();
  }
  document.documentElement.addEventListener('mouseleave', () => {
    since = null;
    outside = true;
    moved = performance.now();
  });
  addEventListener('blur', () => {
    since = null;
    outside = true;
    moved = performance.now();
  });
  const itemBox = (name) => {
    const r = document.querySelector(`#house [data-item="${name}"]`)?.getBoundingClientRect();
    return r && r.bottom > HEAD * size() && r.bottom < innerHeight + 10 ? r : null; // only things the cat can reach on screen
  };
  const ROUTINE = [
    ['post', 'Scratch', 10],
    ['bowl', 'Eat', 9],
    ['yarn', 'Play', 8],
    ['bed', 'Sleep', Infinity],
  ];
  const PLAY = { bed: 'Sleep', bowl: 'Eat', yarn: 'Play', post: 'Scratch' };
  const PLACE = { Sleep: 'bed', Eat: 'bowl', Play: 'yarn', Scratch: 'post' };
  // where the cat's feet go: [across, in cat units; up or down, in the thing's own units]
  const AT = { bed: [-3, -5], bowl: [-37, 3], yarn: [-43, 2], post: [-36, 3] };
  // goes to a thing and does something with it
  function visit(name, act, dt) {
    if (act === 'Sleep' && !o.sleep && !trick) act = 'Sit'; // a nap you ask for still happens
    const s = size();
    const attached = spot?.name === name && spot.there;
    if (!attached && !itemBox(name)) {
      moving = false;
      spot = null;
      if (trick) trick = null;
      use('Sit');
      return;
    }
    // measured from the thing's own origin, so its hop or roll does not move the cat
    const m = document.querySelector(`#house [data-item="${name}"]`).parentNode.getScreenCTM();
    const house = document.getElementById('house'),
      across = m.e - house.getBoundingClientRect().left;
    let dir = 1;
    if (name === 'yarn') {
      dir = +house.dataset.dir || 1;
      if (across > house.clientWidth * 0.65) dir = -1;
      else if (across < house.clientWidth * 0.35) dir = 1;
      house.dataset.dir = dir;
    }
    const x = m.e + AT[name][0] * s * dir,
      y = m.f + AT[name][1] * m.d;
    if (spot?.name !== name) spot = { name, there: false };
    if (spot.there && Math.hypot(x - me.x, y - me.y) > 3 && name === 'yarn') spot.there = false; // it rolled away: chase it
    if (!spot.there) {
      moving = travel(x, y - MID * s, 0, 0, dt);
      if (moving) return;
      spot.there = true;
    }
    moving = false;
    me.x = x;
    me.y = y;
    face = dir;
    use(act);
  }
  function live(dt) {
    const quiet = (performance.now() - moved) / 1000;
    const follow = () => {
      spot = null;
      moving = travel(mouse.x, mouse.y, 62, 85, dt);
      if (!moving) {
        rest += dt;
        use('Stand');
      }
    };
    if (!outside && quiet < 1.2) return follow();
    // cursor resting on something in the house: play with that thing first
    const over =
      !outside && document.elementFromPoint(mouse.x, mouse.y)?.closest('#house [data-item]')?.dataset.item;
    if (over && quiet < 10) return visit(over, PLAY[over], dt);
    if (!outside && quiet < 7) {
      // play with the cursor
      spot = null;
      moving = travel(mouse.x, mouse.y, 62, 85, dt);
      if (!moving) {
        face = Math.sign(mouse.x - me.x) || face;
        use('Sit');
      }
      return;
    }
    let t = quiet - (outside ? 0 : 7);
    for (const [name, act, time] of ROUTINE) {
      if (t < time) return visit(name, act, dt);
      t -= time;
    }
  }
  const inSettings = (e) => e.target.closest?.('#panel, #gear, #theme, #menu');
  // on the buttons, or in the corner around them
  const onButtons = (e) => inSettings(e) || (e.clientY < 70 && e.clientX > innerWidth - 150);

  // ───── carried by the scruff ─────

  // CARRYING: pick the cat up by the scruff, then drop it
  const HANG = -1.25,
    NECK = { x: 13, y: -39 }; // how far the body hangs, and where it is held
  let press = null,
    carry = null,
    fall = null,
    land = false,
    stay = null,
    swing = 0,
    swingV = 0,
    swallow = false;
  // where the middle of the body is, seen from the held neck
  function middle(angle) {
    const s = size(),
      x = -NECK.x * s,
      y = (-MID - NECK.y) * s;
    return {
      x: face * (x * Math.cos(angle) - y * Math.sin(angle)),
      y: x * Math.sin(angle) + y * Math.cos(angle),
    };
  }
  function grab() {
    if (!press || carry) return;
    clearTimeout(press.timer);
    const s = size();
    // start from where the neck is now, then glide into the pointer
    carry = {
      x: press.x,
      y: press.y,
      vx: 0,
      lastX: press.x,
      offX: me.x + face * NECK.x * s - press.x,
      offY: me.y + NECK.y * s - press.y,
    };
    tap = trick = fall = stay = null;
    land = false;
    swing = swingV = 0;
    purr = 0;
    rest = 0;
    use('Held');
    sfx('meow');
    document.documentElement.style.cursor = 'grabbing';
  }
  function drop() {
    const m = middle(lean + swing * face);
    me.x = carry.x + carry.offX + m.x;
    me.y = carry.y + carry.offY + m.y + MID * size();
    const floor = Math.max(me.y, Math.min(innerHeight - 8, me.y + 150));
    fall = { vy: -60, floor };
    lean += swing * face;
    swing = swingV = 0;
    carry = null;
    use('Fall');
    document.documentElement.style.cursor = '';
  }
  addEventListener(
    'pointerdown',
    (e) => {
      swallow = false;
      if (!o.on || !seen || e.button || inSettings(e) || !onCat(e)) return;
      e.preventDefault();
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: setTimeout(grab, 280) };
    },
    true,
  );
  addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    if (!carry && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) {
      press.x = e.clientX;
      press.y = e.clientY;
      grab();
    }
    if (carry) {
      carry.x = e.clientX;
      carry.y = e.clientY;
    }
  });
  function letGo(e) {
    if (!press || e.pointerId !== press.id) return;
    clearTimeout(press.timer);
    if (carry) {
      drop();
      swallow = true;
    } else if (e.type === 'pointerup') {
      pet();
      swallow = true;
    }
    press = null;
    if (swallow)
      setTimeout(() => {
        swallow = false;
      }, 350);
  }
  addEventListener('pointerup', letGo);
  addEventListener('pointercancel', letGo);
  addEventListener('blur', () => {
    if (press) letGo({ type: 'pointercancel', pointerId: press.id });
  });
  // holding the cat must not also scroll, select text or drag a link
  addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (o.on && seen && !inSettings(e) && onCat(t)) e.preventDefault();
    },
    { passive: false },
  );
  for (const type of ['mousedown', 'dragstart', 'selectstart', 'contextmenu'])
    addEventListener(
      type,
      (e) => {
        if (press) e.preventDefault();
      },
      true,
    );

  // CLICKS: a click can wait until the cat has tapped that spot
  let pending = null; // { el }: the click that waits for the cat's tap
  function fire() {
    if (!pending) return;
    const { el } = pending;
    pending = null;
    // detail 0 marks it as ours, so it is not caught a second time
    if (el.isConnected) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  }
  function pet() {
    purr = 2;
    rest = 0;
    sfx('purr');
    if (move === 'Sleep') {
      trick = { name: 'Stretch' };
      tap = stay = null;
      moved = performance.now();
      use('Stand');
    }
    for (let i = 0; i < 4; i++)
      hearts.push({ x: -12 + i * 10 + Math.random() * 5, y: -58 - Math.random() * 8, age: -i * 0.18 });
  }

  // the mouse or a finger is at a new place
  function point(e, finger) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.busy = onButtons(e);
    if (pointer.busy) {
      stay = { x: mouse.x, y: mouse.y, buttons: true };
      return;
    } // it sits where it is
    if (stay?.buttons) stay = null;
    const now = performance.now(),
      d = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (finger) since = -Infinity; // a finger on the screen is always meant
    if (since === null) {
      since = now;
      clearTimeout(arrive);
      arrive = setTimeout(come, o.delay * 1000);
    }
    if (now - since < o.delay * 1000) return; // passing through, or parked there: the cat takes no notice
    outside = false;
    if (actT < (FINISH[move] || 0)) called = true;
    if (!seen) appear();
    else {
      if (!onCat(e)) rouse();
      if (d / Math.max(8, now - moved) > 1.4) fast = 0.6; // a quick flick makes it run
    }
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    moved = now;
  }
  addEventListener('pointermove', (e) => {
    if (o.on && e.pointerType !== 'touch') point(e, false);
  });
  // touch screens: the cat follows your finger, and the page can still scroll
  for (const type of ['touchstart', 'touchmove'])
    addEventListener(
      type,
      (e) => {
        const t = e.touches[0];
        // not while you hold the cat or one of its things
        if (!o.on || press || e.target.closest?.('#house [data-item]') || onCat(t)) return;
        point({ clientX: t.clientX, clientY: t.clientY, target: e.target }, true);
      },
      { passive: true },
    );
  // a touch screen has no cursor to wait for, so the cat walks in soon after the page opens
  let entrance = 0;
  addEventListener('catmode', (e) => {
    o.on = e.detail;
    clearTimeout(entrance);
    if (!o.on || !matchMedia('(hover: none)').matches) return;
    entrance = setTimeout(() => {
      if (!o.on || seen) return;
      appear();
      mouse.x = innerWidth / 2;
      mouse.y = innerHeight * 0.8;
      moved = performance.now();
    }, o.delay * 1000);
  });
  const onCat = (e) =>
    Math.abs(e.clientX - me.x) < 45 * size() &&
    e.clientY > me.y - 75 * size() &&
    e.clientY < me.y + 10 * size();
  let lastTap = null; // to notice a double click or double tap
  // capture: the page stops some clicks before they would reach us
  addEventListener(
    'click',
    (e) => {
      if (swallow) {
        swallow = false;
        e.stopPropagation();
        e.preventDefault();
        return;
      } // that click was for the cat
      if (!o.on || !e.detail || inSettings(e)) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      outside = false;
      since = -Infinity; // a click is meant

      // a click on one of its things sends the cat there to use it
      const thing = e.target.closest('#house [data-item]')?.dataset.item;
      if (thing) {
        lastTap = null;
        tap = pending = null;
        const busyThere = trick?.name === PLAY[thing] || (spot?.name === thing && move === PLAY[thing]);
        if (!busyThere) start(PLAY[thing]);
        return; // the click still reaches the thing, so it hops
      }

      // two quick clicks or taps on empty space: jump (works with a mouse and a finger)
      if (!e.target.closest('a, button, input, select, label, #split') && !onCat(e)) {
        const now = performance.now();
        const twice =
          lastTap && now - lastTap.at < 400 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
        lastTap = twice ? null : { at: now, x: e.clientX, y: e.clientY };
        if (twice && move !== 'Sleep') {
          tap = pending = null;
          start('Jump');
          return;
        }
      }
      if (move === 'Sleep') return; // let it sleep; the click works as usual
      if (!seen) appear();
      if (o.react && o.wait && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.stopPropagation();
        e.preventDefault();
        pending = { el: e.target }; // only the tap delivers it; the latest click wins
      }
      if (o.react) {
        tap = {
          x: e.clientX,
          y: e.clientY,
          side: Math.sign(e.clientX - me.x) || face,
          there: false,
          hit: false,
        };
        trick = null;
        rest = 0;
      }
    },
    true,
  );

  // TRICKS: the buttons in the settings panel
  function start(name) {
    const coming = away(); // off the screen: it has to get back before doing the trick
    if (!seen) appear();
    if (coming) {
      mouse.x = innerWidth / 2;
      mouse.y = innerHeight * 0.8;
    }
    trick = { name, x: mouse.x, y: mouse.y, coming };
    tap = null;
    rest = 0;
    move = 'Stand';
    actT = 0;
  }
  panel.querySelector('#tricks').onclick = (e) => {
    const name = e.target.dataset.trick;
    if (!name) return;
    if (!o.on) {
      o.on = true;
      save();
      fill();
    }
    start(name);
  };
  const use = (name) => {
    if (name !== move) {
      move = name;
      actT = 0;
    }
  };

  // what a bored cat does, by seconds of rest

  // BOREDOM: what it does the longer it rests
  function bored() {
    if (rest < 1) return 'Stand';
    if (!o.idle) return o.sleep && rest > 9 ? 'Sleep' : 'Sit';
    if (rest < 5) return 'Sit';
    if (rest < 14.5) return 'Groom';
    if (rest < 17) return 'Meow';
    if (rest < 27) return 'Stretch';
    if (o.sleep) return 'Sleep';
    rest = 1;
    return 'Sit';
  }

  // the body's middle, which the cat turns around and steers with

  // RUNNING to a point
  const MID = 35;
  let pace = 0;
  const way = { x: 0, y: 0 }; // present speed and direction, so it can coast to a stop
  // runs towards a point, nose first; returns true while there is still ground to cover
  const HEAD = 90,
    SIDE = 45; // room the cat needs above its feet, and to each side (at normal size)
  const within = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function travel(x, y, stop, start, dt) {
    const s = size();
    // never head for a place where part of the cat would be off the screen
    x = within(x, SIDE * s, innerWidth - SIDE * s);
    y = within(y, (HEAD - MID) * s, innerHeight - 4 - MID * s);
    const dx = x - me.x,
      dy = y - (me.y - MID * s),
      far = Math.hypot(dx, dy),
      left = far - stop * s;
    if (far <= (moving ? stop : start) * s + 1) return false;
    use('Move');
    rest = 0;
    const up = W.sit < 0.3 && W.lie < 0.3;
    if (up && Math.abs(dx) > 14 * s) face = Math.sign(dx);
    const goal = pending || left > 220 || (fast > 0 && left > 40) ? 2 : left > 90 ? 1 : 0;
    v = toward(v, W.sit || W.lie ? 0 : goal, dt * 5);
    if (!W.sit && !W.lie) {
      // get up first, then go
      heading = Math.atan2(dy, Math.abs(dx));
      const speed =
        (((v < 1 ? mix(80, 190, v) : mix(190, 560, v - 1)) * o.speed) / 260) * (pending ? 2.6 : 1);
      pace += (speed - pace) * (1 - Math.exp(-dt * (pending ? 14 : 5))); // gathers speed gently
      way.x = dx / far;
      way.y = dy / far;
      const step = Math.min(left, pace * dt, (left * 4 + 30) * dt);
      pace = dt ? Math.min(pace, step / dt) : pace;
      me.x += (dx / far) * step;
      me.y += (dy / far) * step;
      const stride = mix(mix(7, 13, Math.min(1, v)), 28, Math.max(0, v - 1));
      ph += dt * Math.max(6, Math.min(15, speed / s / stride));
      if (o.trail && (stepped += step) > 26 * s) {
        stepped = 0;
        bits.push({ x: me.x, y: me.y, age: 0, life: 1.2 });
      }
    }
    return true;
  }

  // DECIDING: runs every frame and picks what the cat does now
  function behave(dt) {
    const from = { x: me.x, y: me.y };
    if (pending && (!tap || carry)) pending = null; // the cat was called away, so nothing opens
    const s = size(),
      was = actT;
    fast = Math.max(0, fast - dt);
    if (carry || fall || land || tap) spot = null;
    if (carry) {
      moving = false;
      use('Held');
      const k = Math.exp(-dt * 18);
      carry.offX *= k;
      carry.offY *= k;
      if (dt) carry.vx += ((carry.x - carry.lastX) / dt - carry.vx) * Math.min(1, dt * 12);
      carry.lastX = carry.x;
      const want = Math.max(-0.7, Math.min(0.7, carry.vx / 1300)); // swings behind the hand
      for (let i = 0; i < 4; i++) {
        swingV += (((want - swing) * 90 - swingV * 6) * dt) / 4;
        swing += (swingV * dt) / 4;
      }
    } else if (fall) {
      moving = false;
      use('Fall');
      fall.vy += 1500 * dt;
      me.y += fall.vy * dt;
      if (me.y >= fall.floor && fall.vy > 0) {
        me.y = fall.floor;
        fall = null;
        land = true;
        use('Land');
        sfx('tap');
        stay = { x: mouse.x, y: mouse.y };
      }
    } else if (land) {
      moving = false;
      use('Land');
      if (actT >= 1.5) {
        land = false;
        rest = 1;
      }
    } else if (tap) {
      stay = null;
      if (!tap.there) {
        // stand where the raised paw will land on the clicked spot
        moving = travel(tap.x - tap.side * 34 * s, tap.y - MID * s, 0, 0, dt);
        tap.there = !moving;
        if (tap.there) face = tap.side;
      }
      if (tap.there) {
        use('Tap');
        if (!tap.hit && actT >= 1.34) {
          tap.hit = true;
          sfx('tap');
          bits.push({ ring: true, x: tap.x, y: tap.y, age: 0, life: 0.45 });
          if (pending) setTimeout(fire, 180);
        }
        if (actT > 2.2) {
          tap = null;
          rest = 1;
        }
      }
    } else if (trick) {
      const place = PLACE[trick.name];
      if (place) visit(place, trick.name, dt);
      else {
        spot = null;
        moving = !!trick.coming && travel(trick.x, trick.y, 62, 85, dt);
        if (!moving) {
          trick.coming = false;
          use(trick.name);
        }
      }
      trick.t = (trick.t || 0) + dt;
      if ((move === trick.name && actT >= DURATION[trick.name]) || (trick.name === 'Play' && trick.t > 10)) {
        trick = null;
        rest = 1;
      }
    } else {
      // asleep, or in the middle of something: carry on where it is
      const carryOn = (move === 'Sleep' && o.sleep) || actT < (FINISH[move] || 0);
      // stops with its nose just short of the pointer, and stays put while the pointer is on it
      if (stay && Math.hypot(mouse.x - stay.x, mouse.y - stay.y) > 130) stay = null; // sits where it was put until called
      if (carryOn) {
        moving = false;
        if (spot) visit(spot.name, move, dt);
        else use(move);
      } else if (stay?.buttons && pace > 25) {
        // coast to a stop rather than freezing
        pace *= Math.exp(-dt * 4);
        me.x += way.x * pace * dt;
        me.y += way.y * pace * dt;
        moving = true;
        spot = null;
        use('Move');
      } else if (called && !stay) {
        spot = null;
        moving = travel(mouse.x, mouse.y, 62, 85, dt);
        if (!moving) {
          called = false;
          moved = performance.now();
          use('Sit');
        }
      } else if (o.idle && !stay) live(dt);
      else {
        spot = null;
        moving = !stay && travel(mouse.x, mouse.y, 62, 85, dt);
        if (!moving) {
          rest += dt;
          use(bored());
        }
      }
    }

    if (!moving) pace = 0;
    // walking or jumping must not take it off the screen (a cat at one of its things stays with the thing)
    if (!carry && !fall && !spot?.there) {
      const s = size();
      me.y = within(me.y, Math.min(from.y, HEAD * s), Math.max(from.y, innerHeight - 4));
      me.x = within(me.x, Math.min(from.x, SIDE * s), Math.max(from.x, innerWidth - SIDE * s));
    }

    // change pose: stop first, leave the old pose, then move into the new one
    const want = POSE[move];
    for (const p in W) {
      const others = Object.keys(W).every((q) => q === p || W[q] < 0.02);
      if (p === want) {
        if (v < 0.05 && others) W[p] = toward(W[p], 1, dt * (move === 'Tap' ? (pending ? 9 : 4) : 2));
      } else W[p] = toward(W[p], 0, dt * (carry || fall ? 7 : 2.5));
    }
    if (move !== 'Move') v = toward(v, 0, dt * 5);
    swayPh += dt * mix(2.5, 9, Math.min(1, v));
    const posed = W.sit > 0.001 || W.lie > 0.001;
    const before = actT;
    if (want ? W[want] > 0.98 : !ACTS.includes(move) || (v < 0.05 && !posed))
      actT += dt * (move === 'Tap' ? (pending ? 4 : 1.6) : 1);

    // sounds and the forward leap happen at set moments of a move
    const passed = (at) => before < at && actT >= at;
    // the thing moves when the cat touches it
    const every = (period, at) =>
      actT > before && Math.floor((actT - at) / period) > Math.floor((before - at) / period) && actT >= at;
    const touch = (name) => dispatchEvent(new CustomEvent('catplay', { detail: name }));
    if (move === 'Play' && every(1.6, 0.7)) {
      touch('yarn');
      sfx('tap');
    }
    if (move === 'Scratch' && every(2, 0.8)) touch('post');
    if (move === 'Eat' && every(4, 1)) touch('bowl');
    if (move === 'Meow' && passed(0.4)) sfx('meow');
    if (move === 'Sleep' && passed(3.6)) sfx('purr');
    if (move === 'Jump') {
      const k = actT % 4.4;
      if (passed(1.55)) sfx('pop');
      if (k > 1.55 && k < 2.3) me.x = Math.max(30, Math.min(innerWidth - 30, me.x + face * 110 * s * dt));
    }
  }

  // ANIMATION: moves the body toward the chosen pose
  function animate(dt) {
    const { T, shut, ring } = targets(),
      ease = 1 - Math.exp(-dt * 18);
    for (const k in A) {
      if (!SPRING.includes(k)) {
        A[k] += (T[k] - A[k]) * ease;
        continue;
      }
      for (let i = 0; i < 4; i++) {
        vel[k] = (vel[k] || 0) + (((T[k] - A[k]) * 200 - (vel[k] || 0) * 17) * dt) / 4;
        A[k] += (vel[k] * dt) / 4;
      }
    }
    purr = Math.max(0, purr - dt);
    for (let i = hearts.length - 1; i >= 0; i--) {
      hearts[i].age += dt;
      if (hearts[i].age > 1.4) hearts.splice(i, 1);
    }
    F = o.color;
    D = shade(o.color, 0.9);
    cat(time, shut, ring);
  }

  // MAIN LOOP: draws one frame, about 60 times a second
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)),
      s = size();
    last = now;
    time += dt;
    page.clearRect(0, 0, innerWidth, innerHeight);
    const visible = o.on && seen;
    if (visible) {
      fit(s);
      behave(dt);
      const turn = carry ? HANG : moving && !W.sit && !W.lie ? heading : 0;
      lean += (turn - lean) * (1 - Math.exp(-dt * (carry ? 14 : 10)));
      animate(dt);
    } else {
      tap = trick = carry = fall = null;
      land = false;
      pending = null;
    }
    bits = bits.filter((b) => (b.age += dt) < b.life);
    for (const b of bits) {
      const k = b.age / b.life;
      page.globalAlpha = (1 - k) * (b.ring ? 1 : 0.35);
      if (b.ring) {
        page.strokeStyle = o.color;
        page.lineWidth = 3;
        page.beginPath();
        page.arc(b.x, b.y, 4 + 20 * k, 0, 7);
        page.stroke();
      } else {
        oval(page, b.x, b.y, 3 * s, 2.5 * s, o.color);
        for (const i of [-1, 0, 1])
          oval(page, b.x + i * 3 * s, b.y - 4 * s + Math.abs(i) * s, 1.2 * s, 1.2 * s, o.color);
      }
    }
    page.globalAlpha = 1;
    if (visible) {
      page.save();
      if (carry) {
        // hangs from the neck
        page.translate(carry.x + carry.offX, carry.y + carry.offY);
        page.scale(face, 1);
        page.rotate(lean + swing * face);
        page.drawImage(g.canvas, -(77.5 + NECK.x) * s, -(87.5 + NECK.y) * s, 160 * s, 100 * s);
      } else {
        page.translate(me.x, me.y - MID * s);
        page.scale(face, 1);
        page.rotate(lean);
        page.drawImage(g.canvas, -77.5 * s, -(87.5 - MID) * s, 160 * s, 100 * s);
      }
      page.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
