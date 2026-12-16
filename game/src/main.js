// The Perennial Ledger — a spot-the-difference almanac.
//
// Twelve seasonal houses, 72 hunts bound under each: 864 plates printed
// twice, the second printing re-inked by Mistress Vane, the Re-printer,
// in 13 places per hunt — 11,232 differences across 48 kinds. You are
// the Keeper: find every slip before the year seals, while Vane's pen
// claims one unfound slip every twenty seconds and strikes it from the
// Keeper's Log in red.
//
// Decisions are priced in time and score: the UV lamp (H) circles one
// slip for -10s, a hint (I) names its kind and quadrant for -15s, a wrong
// tap costs -5s and breaks the streak, and each hunt opens with a stake —
// Bind the page (+100 safe, Vane every 20s) or Loose-leaf (+100 +25x
// streak, but Vane every 15s). Finds pay 100 x streak multiplier (x1..x5)
// and unlock Codex kinds; the atlas wall (G) shows all 864 hunts.

import { chart, CHART_COUNT, DIFFS_PER_CHART, TOTAL_DIFFS } from './generator.js';
import { paintPlate, PANEL_W, PANEL_H } from './scene.js';
import { KINDS } from './kinds/index.js';
import { HOUSES } from './houses/index.js';

const W = 1024;
const H = 640;
const HEADER_H = 58;
const PANEL_Y = HEADER_H + 8; // 66
const LEFT_X = 43;
const GUTTER = 22;
const RIGHT_X = LEFT_X + PANEL_W + GUTTER; // 523
const FOOTER_Y = PANEL_Y + PANEL_H + 8; // 531

const INK = '#f3e9d2';
const GOLD = '#c9a227';
const GOLD_BRIGHT = '#f2c14e';
const BG = '#171310';
const PANEL_BG = '#221b14';
const RED = '#e4572e';
const GREEN = '#7fc97f';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  chartIndex: 7,
  data: null,
  found: new Set(),
  claimed: new Set(),
  log: [],
  score: 0,
  streak: 0,
  bestStreak: 0,
  timeLeft: 180,
  vaneIn: 20,
  stake: null, // 'bind' | 'loose'
  overlay: null, // 'codex' | 'atlas' | null
  uvCircle: null,
  wrongMark: null,
  hintText: '',
  paused: false,
  finished: false,
  unlocked: new Set(),
  completed: new Set(),
  lastTick: performance.now(),
};

function loadChart(index, keepScore = true) {
  state.chartIndex = ((index % CHART_COUNT) + CHART_COUNT) % CHART_COUNT;
  state.data = chart(state.chartIndex);
  state.found = new Set();
  state.claimed = new Set();
  state.log = [];
  state.streak = 0;
  state.timeLeft = 180;
  state.vaneIn = 20;
  state.stake = null;
  state.uvCircle = null;
  state.wrongMark = null;
  state.hintText = '';
  state.finished = false;
  if (!keepScore) state.score = 0;
}

function remaining() {
  return DIFFS_PER_CHART - state.found.size - state.claimed.size;
}
function multiplier() {
  return Math.min(5, 1 + Math.floor(state.streak / 3));
}
function vanePeriod() {
  return state.stake === 'loose' ? 15 : 20;
}

function pushLog(text, kind = 'found') {
  state.log.unshift({ text, kind });
  state.log = state.log.slice(0, 4);
}

function chooseStake(stake) {
  if (state.stake) return;
  state.stake = stake;
  state.vaneIn = vanePeriod();
  pushLog(stake === 'bind'
    ? 'Stake: BIND THE PAGE — +100 safe, Vane every 20s'
    : 'Stake: LOOSE-LEAF — +100 +25x streak, Vane every 15s', 'stake');
}

function findDiff(diff) {
  state.found.add(diff.slot);
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const pay = 100 * multiplier();
  state.score += pay;
  state.unlocked.add(diff.kind);
  pushLog(`✓ ${diff.log}  (+${pay})`);
  if (state.uvCircle && state.uvCircle.slot === diff.slot) state.uvCircle = null;
  checkFinish();
}

function vaneClaims() {
  const open = state.data.diffs.filter(
    (d) => !state.found.has(d.slot) && !state.claimed.has(d.slot));
  if (!open.length) return;
  const diff = open[Math.floor(Math.random() * open.length)];
  state.claimed.add(diff.slot);
  state.streak = 0;
  pushLog(`✗ Vane claimed: ${diff.log} — struck from the log`, 'claimed');
  checkFinish();
}

function checkFinish() {
  if (remaining() > 0 || state.finished) return;
  state.finished = true;
  state.completed.add(state.chartIndex);
  let bonus = 0;
  if (state.stake === 'bind') bonus = 100;
  if (state.stake === 'loose') bonus = 100 + 25 * state.bestStreak;
  bonus += Math.max(0, Math.round(state.timeLeft)) * 2;
  state.score += bonus;
  pushLog(`Page sealed: ${state.found.size}/13 kept, ${state.claimed.size} lost to Vane, bonus +${bonus}`, 'stake');
}

function useUV() {
  if (state.finished || state.timeLeft <= 10) return;
  const open = state.data.diffs.filter(
    (d) => !state.found.has(d.slot) && !state.claimed.has(d.slot));
  if (!open.length) return;
  state.timeLeft -= 10;
  state.uvCircle = open[Math.floor(Math.random() * open.length)];
  pushLog('UV lamp lit (-10s): one slip circled in lavender', 'stake');
}

function useHint() {
  if (state.finished || state.timeLeft <= 15) return;
  const open = state.data.diffs.filter(
    (d) => !state.found.has(d.slot) && !state.claimed.has(d.slot));
  if (!open.length) return;
  state.timeLeft -= 15;
  const diff = open[Math.floor(Math.random() * open.length)];
  const quad = `${diff.y < PANEL_H / 2 ? 'upper' : 'lower'} ${diff.x < PANEL_W / 2 ? 'left' : 'right'}`;
  state.hintText = `Hint (-15s): a ${KINDS[diff.kind].name.toLowerCase()} hides ${quad}.`;
  pushLog(state.hintText, 'stake');
}

function tap(px, py) {
  if (state.overlay) { state.overlay = null; return; }
  // Stake buttons live in the footer until a stake is chosen.
  if (!state.stake && py > FOOTER_Y) {
    if (px > 330 && px < 560) chooseStake('bind');
    else if (px >= 560 && px < 800) chooseStake('loose');
    return;
  }
  if (state.finished || state.paused) return;
  let lx = null; let ly = null;
  if (px >= LEFT_X && px < LEFT_X + PANEL_W && py >= PANEL_Y && py < PANEL_Y + PANEL_H) {
    lx = px - LEFT_X; ly = py - PANEL_Y;
  } else if (px >= RIGHT_X && px < RIGHT_X + PANEL_W && py >= PANEL_Y && py < PANEL_Y + PANEL_H) {
    lx = px - RIGHT_X; ly = py - PANEL_Y;
  }
  if (lx === null) return;
  if (!state.stake) chooseStake('bind');
  let best = null; let bestDist = 46;
  for (const diff of state.data.diffs) {
    if (state.found.has(diff.slot) || state.claimed.has(diff.slot)) continue;
    const dist = Math.hypot(diff.x - lx, diff.y - ly);
    if (dist < bestDist) { best = diff; bestDist = dist; }
  }
  if (best) {
    findDiff(best);
  } else {
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.streak = 0;
    state.wrongMark = { x: px, y: py, until: performance.now() + 900 };
    pushLog('✗ Wrong tap: -5s, streak broken', 'claimed');
  }
}

// ---------- drawing ----------

function text(str, x, y, size, colour = INK, weight = 600, align = 'left', font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function pill(x, y, w, h, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawHeader() {
  const d = state.data;
  text('THE PERENNIAL LEDGER', 43, 30, 25, GOLD_BRIGHT, 800);
  text(`${d.title} · ${d.house.name} · ${d.season}`, 43, 51, 14.5, INK, 600);
  text(`“${d.riddle}”`, 372, 51, 12.5, '#cbbd97', 500);
  // Rival banner pill: Vane, her pen, and the loss she is about to cause.
  const label = state.finished
    ? 'VANE · the page is sealed'
    : `VANE re-prints in ${Math.ceil(state.vaneIn)}s · claims 1 slip`;
  ctx.font = '700 14px Georgia, serif';
  const w = ctx.measureText(label).width + 34;
  pill(W - 43 - w, 10, w, 34, '#3a1f16', RED);
  text(label, W - 43 - w / 2, 32, 14, '#ffb59d', 700, 'center');
}

function drawRings() {
  for (const diff of state.data.diffs) {
    const isFound = state.found.has(diff.slot);
    const isClaimed = state.claimed.has(diff.slot);
    if (!isFound && !isClaimed) continue;
    for (const ox of [LEFT_X, RIGHT_X]) {
      ctx.beginPath();
      ctx.arc(ox + diff.x, PANEL_Y + diff.y, 34, 0, Math.PI * 2);
      ctx.strokeStyle = isFound ? GOLD_BRIGHT : 'rgba(228,87,46,0.9)';
      ctx.lineWidth = isFound ? 4 : 3;
      if (isClaimed) ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isFound) {
        ctx.beginPath();
        ctx.arc(ox + diff.x, PANEL_Y + diff.y, 40, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(242,193,78,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  if (state.uvCircle) {
    for (const ox of [LEFT_X, RIGHT_X]) {
      ctx.beginPath();
      ctx.arc(ox + state.uvCircle.x, PANEL_Y + state.uvCircle.y, 52, 0, Math.PI * 2);
      ctx.strokeStyle = '#c9a7eb';
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (state.wrongMark && performance.now() < state.wrongMark.until) {
    const { x, y } = state.wrongMark;
    ctx.strokeStyle = RED;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 13); ctx.lineTo(x + 13, y + 13);
    ctx.moveTo(x + 13, y - 13); ctx.lineTo(x - 13, y + 13);
    ctx.stroke();
  }
  // Plate captions in the gutter of each frame.
  pill(LEFT_X + PANEL_W / 2 - 82, PANEL_Y + PANEL_H - 34, 164, 24, 'rgba(23,19,16,0.78)', GOLD);
  text('THE TRUE PLATE', LEFT_X + PANEL_W / 2, PANEL_Y + PANEL_H - 17, 13, '#fff8e6', 800, 'center');
  pill(RIGHT_X + PANEL_W / 2 - 118, PANEL_Y + PANEL_H - 34, 236, 24, 'rgba(58,31,22,0.85)', RED);
  text("VANE'S RE-PRINTING · 13 SLIPS", RIGHT_X + PANEL_W / 2, PANEL_Y + PANEL_H - 17, 13, '#ffd9c9', 800, 'center');
}

function drawFooter() {
  const y = FOOTER_Y;
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(0, y - 4, W, H - y + 4);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, y - 4); ctx.lineTo(W, y - 4); ctx.stroke();

  // Hero counter: how many slips remain, impossible to miss.
  text(String(remaining()), 43, y + 62, 58, GOLD_BRIGHT, 800);
  text('SLIPS LEFT', 43, y + 84, 14, INK, 800);
  text(`${state.found.size} kept · ${state.claimed.size} lost to Vane`, 43, y + 103, 13, '#cbbd97', 600);

  // Clock, streak multiplier, score.
  const mins = Math.floor(Math.max(0, state.timeLeft) / 60);
  const secs = Math.floor(Math.max(0, state.timeLeft) % 60);
  text(`${mins}:${String(secs).padStart(2, '0')}`, 215, y + 40, 30,
    state.timeLeft < 30 ? RED : INK, 800);
  text(`streak ${state.streak} · pays x${multiplier()}`, 215, y + 63, 14, GREEN, 700);
  text(`score ${state.score.toLocaleString('en-US')}`, 215, y + 84, 14, INK, 700);
  text(`hunt ${state.chartIndex + 1}/${CHART_COUNT} · ${TOTAL_DIFFS.toLocaleString('en-US')} slips`,
    215, y + 103, 12.5, '#cbbd97', 600);

  if (!state.stake) {
    // The per-hunt priced decision, big enough to read at a glance.
    pill(330, y + 12, 225, 52, '#24351f', GREEN);
    text('BIND THE PAGE', 442, y + 36, 17, '#d8f0d0', 800, 'center');
    text('+100 safe · Vane every 20s', 442, y + 55, 13, '#b9d8ae', 600, 'center');
    pill(568, y + 12, 225, 52, '#3a2a12', GOLD_BRIGHT);
    text('LOOSE-LEAF', 680, y + 36, 17, '#ffe9b0', 800, 'center');
    text('+100 +25x streak · Vane every 15s', 680, y + 55, 13, '#e8cf8f', 600, 'center');
  } else {
    text(state.stake === 'bind' ? 'STAKE: BIND THE PAGE (+100)' : 'STAKE: LOOSE-LEAF (+100 +25x streak)',
      330, y + 32, 15, GOLD_BRIGHT, 800);
    text('H UV lamp -10s · I hint -15s · wrong tap -5s', 330, y + 54, 14, INK, 600);
  }
  text('C codex · G atlas wall · N next hunt · P pause', 330, y + 84, 13, '#cbbd97', 600);
  wrapText(state.data.errata, 402, y + 103, 390, 12, '#a89a76');

  // Keeper's Log: named finds, struck claims.
  const lx = 806;
  text("KEEPER'S LOG", lx, y + 24, 13, GOLD_BRIGHT, 800);
  state.log.slice(0, 3).forEach((entry, i) => {
    const colour = entry.kind === 'claimed' ? RED
      : entry.kind === 'stake' ? '#cbbd97' : GREEN;
    wrapText(entry.text, lx, y + 42 + i * 27, 184, 11.5, colour);
  });
}

function wrapText(str, x, y, maxW, size, colour) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      text(line, x, ly, size, colour, 600);
      line = word;
      ly += size + 3;
      if (ly > y + size + 4) return;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) text(line, x, ly, size, colour, 600);
}

function drawCodex() {
  ctx.fillStyle = 'rgba(18,14,10,0.94)';
  ctx.fillRect(60, 40, W - 120, H - 80);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(60, 40, W - 120, H - 80);
  text('THE CODEX OF RE-PRINTING — 48 KINDS', W / 2, 82, 24, GOLD_BRIGHT, 800, 'center');
  text(`Unlocked ${state.unlocked.size} / 48 by finding slips · every kind is named in the Keeper's Log`,
    W / 2, 106, 14, INK, 600, 'center');
  KINDS.forEach((kind, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 96 + col * 292;
    const y = 140 + row * 27;
    const unlocked = state.unlocked.has(kind.id);
    text(`${unlocked ? '✓' : '·'} ${kind.name}`, x, y, 14.5,
      unlocked ? GREEN : INK, 700);
    let note = kind.note;
    ctx.font = '500 11px Georgia, serif';
    while (ctx.measureText(note).width > 128 && note.length > 4) {
      note = note.slice(0, -2);
    }
    if (note !== kind.note) note = note.trimEnd() + '…';
    text(note, x + 156, y, 11, '#a89a76', 500);
  });
  text('Click or press C to return to the hunt', W / 2, H - 58, 13, '#cbbd97', 600, 'center');
}

function drawAtlas() {
  ctx.fillStyle = 'rgba(18,14,10,0.95)';
  ctx.fillRect(40, 34, W - 80, H - 68);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(40, 34, W - 80, H - 68);
  text('THE ATLAS WALL — 864 HUNTS, 12 SEASONAL HOUSES', W / 2, 76, 24, GOLD_BRIGHT, 800, 'center');
  text(`${TOTAL_DIFFS.toLocaleString('en-US')} differences · 48 kinds · every hunt proven by the validator · ${state.completed.size} pages sealed`,
    W / 2, 100, 14, INK, 600, 'center');
  HOUSES.forEach((house, hi) => {
    const col = hi % 4;
    const row = Math.floor(hi / 4);
    const x = 84 + col * 232;
    const y = 140 + row * 148;
    text(house.name.toUpperCase(), x, y, 13.5, GOLD_BRIGHT, 800);
    text(`${house.season} · 72 hunts · 936 slips`, x, y + 18, 12, '#cbbd97', 600);
    for (let i = 0; i < 72; i++) {
      const idx = i * 12 + hi;
      const dx = x + (i % 12) * 17;
      const dy = y + 34 + Math.floor(i / 12) * 16;
      ctx.beginPath();
      ctx.arc(dx, dy, idx === state.chartIndex ? 6 : 4.6, 0, Math.PI * 2);
      ctx.fillStyle = state.completed.has(idx) ? GREEN
        : idx === state.chartIndex ? GOLD_BRIGHT : house.accent;
      ctx.fill();
    }
  });
  text('Click or press G to return · N opens the next hunt', W / 2, H - 52, 13, '#cbbd97', 600, 'center');
}

function draw() {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  drawHeader();
  paintPlate(ctx, state.data, LEFT_X, PANEL_Y, false);
  paintPlate(ctx, state.data, RIGHT_X, PANEL_Y, true);
  drawRings();
  drawFooter();
  if (state.overlay === 'codex') drawCodex();
  if (state.overlay === 'atlas') drawAtlas();
  if (state.paused && !state.overlay) {
    ctx.fillStyle = 'rgba(18,14,10,0.72)';
    ctx.fillRect(0, 0, W, H);
    text('PAUSED — the year holds its breath', W / 2, H / 2, 30, GOLD_BRIGHT, 800, 'center');
  }
}

function tick(now) {
  const dt = Math.min(0.1, (now - state.lastTick) / 1000);
  state.lastTick = now;
  if (!state.paused && !state.finished && !state.overlay && state.stake) {
    state.timeLeft -= dt;
    state.vaneIn -= dt;
    if (state.vaneIn <= 0) {
      vaneClaims();
      state.vaneIn = vanePeriod();
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      while (remaining() > 0) vaneClaims();
    }
  }
  draw();
  requestAnimationFrame(tick);
}

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  tap((ev.clientX - rect.left) * (W / rect.width),
      (ev.clientY - rect.top) * (H / rect.height));
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'h') useUV();
  else if (key === 'i') useHint();
  else if (key === 'c') state.overlay = state.overlay === 'codex' ? null : 'codex';
  else if (key === 'g') state.overlay = state.overlay === 'atlas' ? null : 'atlas';
  else if (key === 'n') loadChart(state.chartIndex + 1);
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'b') chooseStake('bind');
  else if (key === 'l') chooseStake('loose');
});

// Screenshot poses: live mid-hunt states, never a cold menu. ?shot=cover
// opens hunt 8 with five slips kept and one claimed by Vane; codex and
// atlas show the systems; second opens a different seasonal house.
function pose(name) {
  if (name === 'cover') {
    loadChart(91, false);
    chooseStake('loose');
    state.data.diffs.slice(0, 5).forEach((d) => findDiff(d));
    const open = state.data.diffs.find((d) => !state.found.has(d.slot));
    state.claimed.add(open.slot);
    pushLog(`✗ Vane claimed: ${open.log} — struck from the log`, 'claimed');
    state.timeLeft = 127;
    state.vaneIn = 9;
    state.score = 1450;
  } else if (name === 'codex') {
    loadChart(91, false);
    chooseStake('bind');
    state.data.diffs.slice(0, 6).forEach((d) => findDiff(d));
    for (let i = 0; i < 31; i++) state.unlocked.add(i);
    state.overlay = 'codex';
  } else if (name === 'atlas') {
    loadChart(91, false);
    chooseStake('bind');
    for (let i = 0; i < 214; i += 3) state.completed.add(i);
    state.overlay = 'atlas';
  } else if (name === 'second') {
    loadChart(10 * 12 + 10, false); // Observatory Night, deep winter
    chooseStake('bind');
    state.data.diffs.slice(0, 4).forEach((d) => findDiff(d));
    state.timeLeft = 142;
    state.vaneIn = 14;
    state.score = 900;
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) pose(shot);
else loadChart(91, false);
draw();
requestAnimationFrame(tick);
