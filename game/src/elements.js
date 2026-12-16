// Painted element library: 27 landmark and prop painters, drawn with
// canvas paths only — no assets, no network. Each painter receives the
// house palette and, on the re-printed plate, the mutation Vane applied,
// so a difference is a real change in the painting: rungs vanish, stripes
// thin, hues turn, crowns shrink, shadows swap sides.

const INK = '#2b2118';

function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}
function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}
function circ(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}
function line(ctx, x1, y1, x2, y2, colour, w = 3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// A house-like body shared by chapel, inn, house, hill-house, market.
function building(ctx, p, m, opts = {}) {
  const wall = m.recolor || opts.wall || '#f3e2c2';
  rect(ctx, -26, -6, 52, 44, wall);
  poly(ctx, [[-32, -6], [0, -34], [32, -6]], opts.roof || p.accent);
  const lit = m.toggle ? '#3a3f4a' : '#ffd76a';
  rect(ctx, -18, 6, 12, 14, lit);
  rect(ctx, 8, 6, 12, 14, lit);
  rect(ctx, -6, 16, 12, 22, m.flip ? '#7a4a2b' : '#5b3a22');
  if (opts.chimney) {
    rect(ctx, 14, -30, 9, 18, '#9a5a44');
    if (!m.toggle) {
      circ(ctx, 20, -38, 6, 'rgba(255,255,255,0.85)');
      circ(ctx, 27, -47, 8, 'rgba(255,255,255,0.7)');
    }
  }
  if (opts.cross) {
    const lean = m.flip ? 5 : -5;
    line(ctx, lean, -52, 0, -34, INK, 3);
    line(ctx, lean - 7, -46, lean + 7, -46, INK, 3);
  }
  if (opts.sign) {
    const sx = m.shift ? 14 : 0;
    line(ctx, 26 + sx, -2, 26 + sx, 20, INK, 3);
    rect(ctx, 18 + sx, -14, 18, 13, m.recolor || '#f2c14e');
    circ(ctx, 27 + sx, -7, 3.5, p.accent);
  }
  if (opts.stripes) {
    const n = m.count || 5;
    for (let i = 0; i < n; i++) {
      rect(ctx, -30 + i * (60 / n), -16, 30 / n, 12, i % 2 ? '#f6ead2' : p.accent);
    }
  }
}

function tree(ctx, p, m, blossom) {
  rect(ctx, -4, 8, 8, 30, '#6b4429');
  const crown = m.recolor || blossom || '#3e7d3a';
  circ(ctx, 0, -16, 24, crown);
  circ(ctx, -18, -2, 16, crown);
  circ(ctx, 18, -2, 16, crown);
  const fruit = m.count || 6;
  for (let i = 0; i < fruit; i++) {
    const a = (i / fruit) * Math.PI * 2 + 0.4;
    circ(ctx, Math.cos(a) * 17, -14 + Math.sin(a) * 15, 3.6, '#e4572e');
  }
}

const PAINTERS = {
  chapel: (c, p, m) => { building(c, p, m, { cross: true, roof: '#31517d', wall: '#eef0ea' }); },
  inn: (c, p, m) => { building(c, p, m, { chimney: true, sign: true, roof: '#8a4b2a' }); },
  house: (c, p, m) => { building(c, p, m, { chimney: true }); },
  'hill-house': (c, p, m) => {
    poly(c, [[-40, 38], [0, 2], [40, 38]], '#6d9a52');
    c.save(); c.translate(0, -18); c.scale(0.72, 0.72);
    building(c, p, m, { chimney: true }); c.restore();
  },
  market: (c, p, m) => { building(c, p, m, { stripes: true, wall: '#f7e8c8' }); },
  pagoda: (c, p, m) => {
    rect(c, -16, 2, 32, 36, m.recolor || '#e8dcc0');
    poly(c, [[-28, 4], [0, -14], [28, 4]], p.accent);
    rect(c, -11, -26, 22, 14, '#e8dcc0');
    poly(c, [[-20, -25], [0, -40], [20, -25]], p.accent);
    rect(c, -6, 16, 12, 22, '#5b3a22');
    circ(c, 0, -46, 4, '#f2c14e');
  },
  observatory: (c, p, m) => {
    rect(c, -24, 0, 48, 38, '#d8dbe2');
    c.beginPath(); c.arc(0, 0, 26, Math.PI, 0); c.closePath();
    c.fillStyle = m.recolor || '#46527a'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    const dir = m.flip ? -1 : 1;
    poly(c, [[0, -24], [dir * 34, -40], [dir * 38, -32], [4, -14]], '#f2c14e');
    rect(c, -7, 14, 14, 24, '#3a3f4a');
  },
  telescope: (c, p, m) => {
    const dir = m.flip ? -1 : 1;
    line(c, 0, 6, -16, 38, INK, 4); line(c, 0, 6, 16, 38, INK, 4);
    c.save(); c.translate(0, -4); c.rotate(dir * -0.6);
    rect(c, -8, -9, 52, 15, m.recolor || '#b08a3e');
    rect(c, 40, -11, 9, 19, '#7a5a26'); c.restore();
    circ(c, -24, -30, 3, '#fff'); circ(c, 20, -38, 2.4, '#fff');
  },
  lighthouse: (c, p, m) => {
    const n = m.count || 4;
    for (let i = 0; i < n; i++) {
      const y = 38 - (i + 1) * (76 / n);
      poly(c, [[-13 + i * 1.6, y + 76 / n], [13 - i * 1.6, y + 76 / n],
               [11 - i * 1.6, y], [-11 + i * 1.6, y]],
           i % 2 ? '#f6ead2' : (m.recolor || '#c0392b'));
    }
    rect(c, -10, -48, 20, 12, m.toggle ? '#3a3f4a' : '#ffd76a');
    poly(c, [[-13, -48], [0, -60], [13, -48]], INK);
    const dir = m.flip ? -1 : 1;
    poly(c, [[dir * 10, -44], [dir * 58, -58], [dir * 58, -28]],
         'rgba(255,215,106,0.45)');
  },
  pine: (c, p, m) => {
    rect(c, -3, 22, 6, 16, '#5b3a22');
    const green = m.recolor || '#2e6b46';
    poly(c, [[-24, 24], [0, -8], [24, 24]], green);
    poly(c, [[-19, 6], [0, -26], [19, 6]], green);
    poly(c, [[-13, -12], [0, -42], [13, -12]], green);
    if (!m.toggle) poly(c, [[-8, -30], [0, -42], [8, -30]], '#ffffff');
  },
  tree: (c, p, m) => tree(c, p, m),
  vine: (c, p, m) => {
    line(c, -34, 34, -34, -20, INK, 3); line(c, 34, 34, 34, -20, INK, 3);
    line(c, -34, -14, 34, -14, INK, 2);
    const arms = m.count || 5;
    for (let i = 0; i < arms; i++) {
      const x = -28 + i * (56 / Math.max(1, arms - 1 || 1));
      circ(c, x, 2 + (i % 2) * 12, 10, m.recolor || '#4a7d3a');
      circ(c, x + 4, 16 + (i % 2) * 10, 4, '#7b2d5b');
      circ(c, x - 3, 22 + (i % 2) * 10, 4, '#7b2d5b');
    }
  },
  boat: (c, p, m) => {
    poly(c, [[-34, 18], [34, 18], [24, 36], [-24, 36]], m.recolor || '#8a4b2a');
    line(c, 0, 18, 0, -38, INK, 3);
    const dir = m.flip ? -1 : 1;
    poly(c, [[0, -38], [0, 12], [dir * 26, 12]], '#f6ead2');
    poly(c, [[0, -30], [0, 12], [-dir * 18, 12]], p.accent);
    circ(c, -14, 26, 3.4, '#ffd76a'); circ(c, 4, 26, 3.4, '#ffd76a');
    circ(c, 20, 26, 3.4, '#ffd76a');
  },
  bridge: (c, p, m) => {
    const stones = m.count || 6;
    c.beginPath(); c.arc(0, 34, 38, Math.PI, 0);
    c.strokeStyle = '#9a8a76'; c.lineWidth = 13; c.stroke();
    c.beginPath(); c.arc(0, 34, 38, Math.PI, 0);
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < stones; i++) {
      const a = Math.PI + (i + 0.5) / stones * Math.PI;
      line(c, Math.cos(a) * 31, 34 + Math.sin(a) * 31,
           Math.cos(a) * 45, 34 + Math.sin(a) * 45, INK, 2);
    }
    rect(c, -42, -12, 84, 7, '#7a5a3a');
    line(c, -42, -22, 42, -22, INK, 3);
    for (let i = 0; i < 5; i++) line(c, -36 + i * 18, -22, -36 + i * 18, -12, INK, 2.4);
  },
  fairwheel: (c, p, m) => {
    const spokes = m.count || 8;
    line(c, 0, 0, -20, 40, INK, 4); line(c, 0, 0, 20, 40, INK, 4);
    c.beginPath(); c.arc(0, -6, 34, 0, Math.PI * 2);
    c.strokeStyle = p.accent; c.lineWidth = 4; c.stroke();
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      line(c, 0, -6, Math.cos(a) * 34, -6 + Math.sin(a) * 34, INK, 2);
      circ(c, Math.cos(a) * 34, -6 + Math.sin(a) * 34, 5,
           i % 2 ? '#f2c14e' : '#e86a92');
    }
    circ(c, 0, -6, 6, '#ffd76a');
  },
  tent: (c, p, m) => {
    const n = m.count || 5;
    for (let i = 0; i < n; i++) {
      const x0 = -36 + i * (72 / n);
      poly(c, [[x0, 38], [0, -34], [x0 + 72 / n, 38]],
           i % 2 ? '#f6ead2' : (m.recolor || p.accent));
    }
    poly(c, [[-9, 38], [0, 8], [9, 38]], '#3a2a1c');
    line(c, 0, -34, 0, -48, INK, 2.4);
    poly(c, [[0, -48], [m.flip ? -16 : 16, -43], [0, -38]], '#f2c14e');
  },
  cart: (c, p, m) => {
    rect(c, -30, -4, 56, 20, m.recolor || '#a66a35');
    circ(c, -18, -12, 10, '#e8b84b'); circ(c, 2, -14, 11, '#e8b84b');
    circ(c, 20, -11, 9, '#e8b84b');
    const spokes = m.count || 6;
    for (const wx of [-18, 18]) {
      circ(c, wx, 26, 13, '#6b4429');
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        line(c, wx, 26, wx + Math.cos(a) * 12, 26 + Math.sin(a) * 12, '#d9c9a8', 2);
      }
    }
    line(c, 26, 6, 44, -4, INK, 3);
  },
  ladder: (c, p, m) => {
    c.save(); c.rotate(0.32);
    line(c, -10, -44, -10, 40, '#7a5a3a', 4);
    line(c, 10, -44, 10, 40, '#7a5a3a', 4);
    const rungs = m.count || 6;
    for (let i = 0; i < rungs; i++) {
      const y = -36 + i * (72 / Math.max(1, rungs - 1 || 1));
      line(c, -10, y, 10, y, '#a66a35', 3.4);
    }
    c.restore();
    circ(c, 26, -30, 15, '#3e7d3a'); circ(c, 34, -16, 11, '#3e7d3a');
  },
  well: (c, p, m) => {
    rect(c, -22, 8, 44, 30, '#9a8a76');
    poly(c, [[-28, -18], [0, -38], [28, -18]], m.recolor || p.accent);
    line(c, -20, 8, -20, -18, INK, 3); line(c, 20, 8, 20, -18, INK, 3);
    const drop = m.shrink ? 2 : 16;
    line(c, 0, -18, 0, drop, INK, 2);
    poly(c, [[-7, drop], [7, drop], [5, drop + 11], [-5, drop + 11]], '#6b7a8a');
  },
  fence: (c, p, m) => {
    const rails = m.count || 5;
    for (let i = 0; i < rails; i++) {
      const x = -36 + i * (72 / Math.max(1, rails - 1 || 1));
      rect(c, x - 3, -16, 6, 52, '#8a6a44');
      poly(c, [[x - 3, -16], [x, -24], [x + 3, -16]], '#8a6a44');
    }
    line(c, -40, -4, 40, -4, '#6b4e2e', 4);
    line(c, -40, 18, 40, 18, '#6b4e2e', 4);
  },
  lamp: (c, p, m) => {
    line(c, 0, 40, 0, -26, INK, 4);
    poly(c, [[-11, -26], [0, -40], [11, -26]], INK);
    rect(c, -9, -26, 18, 20, m.toggle ? '#3a3f4a' : (m.recolor || '#ffd76a'));
    if (!m.toggle) circ(c, 0, -16, 17, 'rgba(255,215,106,0.35)');
    rect(c, -12, 36, 24, 5, INK);
  },
  lantern: (c, p, m) => {
    line(c, -40, -34, 40, -34, INK, 2);
    const n = m.count || 5;
    for (let i = 0; i < n; i++) {
      const x = -32 + i * (64 / Math.max(1, n - 1 || 1));
      line(c, x, -34, x, -24, INK, 1.6);
      circ(c, x, -12, 10, i % 2 ? '#f2c14e' : (m.recolor || '#e4572e'));
      line(c, x - 7, -18, x + 7, -18, INK, 1.4);
      line(c, x - 7, -6, x + 7, -6, INK, 1.4);
    }
    line(c, -40, -34, -40, 38, INK, 3); line(c, 40, -34, 40, 38, INK, 3);
  },
  signpost: (c, p, m) => {
    line(c, 0, 40, 0, -36, '#6b4e2e', 5);
    const dir = m.flip ? -1 : 1;
    poly(c, [[0, -36], [dir * 34, -30], [0, -22]], m.recolor || '#f2c14e');
    poly(c, [[0, -18], [-dir * 28, -12], [0, -5]], '#e8dcc0');
    circ(c, 0, -40, 4, p.accent);
  },
  beehive: (c, p, m) => {
    const boxes = m.count || 4;
    for (let i = 0; i < boxes; i++) {
      rect(c, -20 + i * 2, 30 - (i + 1) * 15, 40 - i * 4, 15,
           i % 2 ? '#e8b84b' : '#f2c14e');
    }
    poly(c, [[-24, 30 - boxes * 15], [0, 16 - boxes * 15], [24, 30 - boxes * 15]], '#8a6a44');
    circ(c, 26, -18, 2.6, INK); circ(c, 32, -6, 2.6, INK); circ(c, -28, -10, 2.6, INK);
  },
  barrel: (c, p, m) => {
    const n = m.count ? Math.min(4, Math.max(2, m.count - 2)) : 3;
    for (let i = 0; i < n; i++) {
      const x = -26 + i * 26;
      rect(c, x - 11, -2, 22, 40, m.recolor || '#8a5a34');
      line(c, x - 11, 8, x + 11, 8, INK, 2.4);
      line(c, x - 11, 28, x + 11, 28, INK, 2.4);
    }
    circ(c, 0, -14, 9, '#7b2d5b');
  },
  umbrella: (c, p, m) => {
    c.beginPath(); c.arc(0, -6, 36, Math.PI, 0); c.closePath();
    c.fillStyle = m.recolor || p.accent; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = Math.PI + (i + 0.5) / 4 * Math.PI;
      line(c, 0, -6, Math.cos(a) * 36, -6 + Math.sin(a) * 36, INK, 1.6);
    }
    line(c, 0, -6, 0, 34, INK, 3.4);
    c.beginPath(); c.arc(6, 34, 6, 0, Math.PI); c.strokeStyle = INK; c.stroke();
  },
  dune: (c, p, m) => {
    poly(c, [[-44, 38], [-8, -22], [30, 10], [44, 38]], m.recolor || '#e3b36a');
    poly(c, [[-8, -22], [30, 10], [10, 38], [-20, 38]], '#d9a45b');
    line(c, -30, 22, 6, -8, '#b9834a', 2.4);
    circ(c, 30, -30, 9, '#ffd76a');
  },
};

export const ELEMENT_NAMES = Object.keys(PAINTERS);

// Draw one element centred at (x, y). `diff` is null on the true plate;
// on Vane's re-printing it carries the mutation to apply.
export function drawElement(ctx, name, x, y, scale, palette, diff, variantFlip = false) {
  const m = {};
  if (diff) {
    if (diff.mutation === 'flip') m.flip = true;
    if (diff.mutation === 'toggle') m.toggle = true;
    if (diff.mutation === 'count' || diff.mutation === 'pattern') m.count = diff.b;
    if (diff.mutation === 'recolor') {
      m.recolor = { crimson: '#c0392b', ochre: '#d9930d', teal: '#17877b',
        violet: '#7b4ba6', amber: '#e8a013', indigo: '#31517d',
        scarlet: '#e4572e', sage: '#7d9b76' }[diff.b] || '#c0392b';
    }
    if (diff.mutation === 'shrink') { m.shrink = true; scale *= diff.b / 100 + 0.25; }
    if (diff.mutation === 'shift') { m.shift = true; x += diff.b * 4; }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(variantFlip ? -scale : scale, scale);
  // Ground shadow: Vane's copy sometimes throws it the other way.
  ctx.beginPath();
  ctx.ellipse(m.flip ? -14 : 14, 40, 30, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43,33,24,0.20)';
  ctx.fill();
  (PAINTERS[name] || PAINTERS.house)(ctx, palette, m);
  ctx.restore();
}
