const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// sharper drawing on high-density screens, capped to keep it smooth
const K = Math.min(2, Math.max(1, (Math.min(1600, innerWidth - 24) * devicePixelRatio) / 640));
const make = () => {
  const c = document.createElement('canvas');
  c.width = Math.round(640 * K);
  c.height = Math.round(400 * K);
  return c.getContext('2d');
};
const g = make(),
  lay = make(),
  tmp = make(),
  view = g.canvas;
const little = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
};
const half = little(160, 100),
  small = little(80, 50);
view.setAttribute('role', 'img');
view.setAttribute('aria-label', 'Animated clay cat. Click to pet it.');
grid.append(view);
const MODES = {
  Auto: -1,
  Walk: 0,
  'Speeding up': 1,
  Run: 2,
  Sit: 0,
  Groom: 0,
  Tap: 0,
  Jump: 0,
  Stretch: 0,
  Meow: 0,
  Sleep: 0,
};
// which body pose each move needs
const POSE = { Sit: 'sit', Groom: 'sit', Tap: 'sit', Meow: 'sit', Sleep: 'lie' };
let move = 'Auto',
  v = 0,
  ph = 0,
  actT = 0,
  swayPh = 0,
  dist = 0,
  purr = 0,
  paused = calm,
  time = 0,
  last = performance.now();
const W = { sit: 0, lie: 0 };
// head and paw offsets, always eased so that switching moves never snaps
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
};
// jump and stretch are acted out on the standing body
const ACTS = ['Jump', 'Stretch'];
const hearts = [];
// these overshoot a little and settle, which makes the body feel elastic
const SPRING = ['hipX', 'hipY', 'shX', 'shY', 'arch', 'tail', 'ears', 'squash'],
  vel = {};
function choose(m) {
  move = m;
  actT = 0;
  [...moves.querySelectorAll('[data-move]')].forEach((x) =>
    x.setAttribute('aria-pressed', x.dataset.move === m),
  );
}
for (const m in MODES) {
  const b = document.createElement('button');
  b.textContent = m;
  b.dataset.move = m;
  b.setAttribute('aria-pressed', m === move);
  b.onclick = () => choose(m);
  moves.append(b);
}
const pauseBtn = document.createElement('button');
pauseBtn.textContent = paused ? 'Play' : 'Pause';
moves.append(pauseBtn);
pauseBtn.onclick = () => {
  paused = !paused;
  pauseBtn.textContent = paused ? 'Play' : 'Pause';
};
view.onclick = () => {
  purr = 2;
  for (let i = 0; i < 4; i++)
    hearts.push({ x: -12 + i * 10 + Math.random() * 5, y: -58 - Math.random() * 8, age: -i * 0.18 });
};
const F = '#ff9a5c',
  D = '#e98248';
const mix = (a, b, k) => a + (b - a) * k;
const place = (c) => c.setTransform(4 * K, 0, 0, 4 * K, 310 * K, 350 * K);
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
    tmp.fillRect(0, 0, view.width, view.height);
    // shrinking the shape and stretching it back gives a cheap soft edge in every browser
    half.clearRect(0, 0, 160, 100);
    half.drawImage(lay.canvas, dx / 4, dy / 4, 160, 100);
    small.clearRect(0, 0, 80, 50);
    small.drawImage(half.canvas, 0, 0, 80, 50);
    half.clearRect(0, 0, 160, 100);
    half.drawImage(small.canvas, 0, 0, 160, 100);
    tmp.globalCompositeOperation = 'destination-out';
    tmp.drawImage(half.canvas, 0, 0, view.width, view.height);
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
  if (purr > 0) {
    T.happy = 1;
    T.tilt += 0.12;
  }
  return { T, shut, ring };
}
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
    oval(c, px + 2, py + 1, 7.5, 5.5, col);
  };
  wipe(g);
  place(g);
  for (let i = 0; i < 6; i++) {
    const x = ((((i * 30 - dist) % 180) + 180) % 180) - 90; // ground marks slide past as the cat moves
    g.globalAlpha = Math.max(0, 1 - Math.abs(x) / 85) * 0.35;
    line(g, [x - 4, 7, x, 7, x + 4, 7], 1.2, '#6d7794');
  }
  g.globalAlpha = 1;
  oval(g, 0, 4, Math.max(20, 40 - (air + lift) * 0.6), 3.5, 'rgba(30,40,70,.18)');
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
    g.globalAlpha = L;
    oval(g, 3, 3, 50, 8.5, '#6774c9');
    oval(g, 3, 1, 45, 6, '#8f9be3');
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
        pose(mix(-half - 10 + sway, -half - 34, r), -22 + sway * 0.6, 4 + sway * 0.3) + A.hipX,
        pose(mix(by - 30, by - 10 - e * 7, r), -3, -2) + A.hipY - A.tail,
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
      g.fillText('z', hx + 14 + k * 14, hy - 18 - k * 26);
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
    g.fillText('meow!', hx + 30, hy - 18);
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
const toward = (a, b, step) => a + Math.max(-step, Math.min(step, b - a));
function frame(now) {
  const dt =
    paused || document.body.classList.contains('pet') ? 0 : Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  time += dt;
  let goal = MODES[move];
  if (goal < 0) {
    const k = time % 11;
    goal = k < 3 ? 0 : k < 4.5 ? 1 : k < 9 ? 2 : k < 10 ? 1 : 0;
  }
  const want = POSE[move];
  // stop first, leave the old pose, then move into the new one
  for (const p in W) {
    const others = Object.keys(W).every((o) => o === p || W[o] < 0.02);
    if (p === want) {
      if (v < 0.05 && others) W[p] = toward(W[p], 1, dt * 2);
    } else W[p] = toward(W[p], 0, dt * 2.5);
  }
  const posed = Object.values(W).some((x) => x > 0.001);
  v = toward(v, posed || ACTS.includes(move) ? 0 : goal, dt * 1.8);
  const trot = Math.min(1, v),
    r = Math.max(0, v - 1),
    up = (1 - W.sit) * (1 - W.lie);
  ph += dt * (v < 1 ? mix(6, 12, v) : mix(12, 13, v - 1)) * up * (ACTS.includes(move) && v < 0.05 ? 0 : 1);
  swayPh += dt * mix(2.5, 9, trot);
  // the ground only moves when the cat is travelling, including mid-leap
  const k = actT % 4.4;
  if (!ACTS.includes(move)) dist += dt * mix(mix(42, 150, trot), 330, r) * up;
  else if (move === 'Jump' && actT > 0 && k > 1.55 && k < 2.3) dist += dt * 110;
  const arrived = want ? W[want] > 0.98 : !ACTS.includes(move) || (v < 0.05 && !posed);
  if (arrived) actT += dt;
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
  cat(time, shut, ring);
  requestAnimationFrame(frame);
}
// with reduced motion the page starts paused, showing one still frame
requestAnimationFrame(frame);
