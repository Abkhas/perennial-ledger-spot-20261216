// Painterly plate rendering: one seasonal scene, painted twice.
//
// Each plate is a small landscape — graded sky, sun or moon, layered
// hills, a ground band with a path — with the hunt's twenty elements set
// into it. The true plate and Vane's re-printing share every brushstroke
// except the 13 mutated elements, so the eye hunts real differences in a
// picture, not symbols on a grid.

import { drawElement } from './elements.js';
import { rng, SLOT_W, SLOT_H } from './generator.js';

export const PANEL_W = 458;
export const PANEL_H = 457;

function hill(ctx, rand, baseY, amp, colour, w) {
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  const steps = 7;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w;
    const y = baseY - Math.sin(i * 1.7 + rand() * 2) * amp - rand() * amp * 0.5;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, PANEL_H);
  ctx.lineTo(0, PANEL_H);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// Paint one plate at (ox, oy). `mutated` applies Vane's 13 re-printings.
export function paintPlate(ctx, chartData, ox, oy, mutated) {
  const house = chartData.house;
  const rand = rng(chartData.seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, PANEL_W, PANEL_H);
  ctx.clip();
  ctx.translate(ox, oy);

  // Sky: two-stop grade, warmer at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H * 0.72);
  sky.addColorStop(0, house.sky[0]);
  sky.addColorStop(1, house.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Sun or moon, placed by the chart seed; night house gets stars.
  const night = house.slug === 'observatory-night';
  const sunX = 70 + rand() * (PANEL_W - 140);
  const sunY = 52 + rand() * 40;
  if (night) {
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.45 + rand() * 0.55})`;
      ctx.beginPath();
      ctx.arc(rand() * PANEL_W, rand() * PANEL_H * 0.5, 1 + rand() * 1.6, 0, 7);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.arc(sunX, sunY, night ? 21 : 27, 0, 7);
  ctx.fillStyle = night ? '#f4ecd8' : '#ffd76a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(43,33,24,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (night) {
    ctx.beginPath();
    ctx.arc(sunX + 10, sunY - 5, 18, 0, 7);
    ctx.fillStyle = house.sky[0];
    ctx.fill();
  }

  // Clouds: soft overlapping ellipses, same in both printings.
  ctx.fillStyle = night ? 'rgba(220,228,245,0.35)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 4; i++) {
    const cx = 50 + rand() * (PANEL_W - 100);
    const cy = 34 + rand() * 92;
    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.ellipse(cx + j * 26 - 26, cy + (j % 2) * 6, 30 - j * 5, 13, 0, 0, 7);
      ctx.fill();
    }
  }

  // Birds on the true plate; Vane sometimes edits the flock (the count
  // kinds name them in the log).
  ctx.strokeStyle = 'rgba(43,33,24,0.75)';
  ctx.lineWidth = 2;
  const birds = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < birds; i++) {
    const bx = 60 + rand() * (PANEL_W - 120);
    const by = 60 + rand() * 90;
    ctx.beginPath();
    ctx.arc(bx - 6, by, 6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.arc(bx + 6, by, 6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Layered hills, then the ground the elements stand on.
  hill(ctx, rand, PANEL_H * 0.46, 34, shade(house.ground, 1.28), PANEL_W);
  hill(ctx, rand, PANEL_H * 0.60, 26, shade(house.ground, 1.08), PANEL_W);
  ctx.fillStyle = house.ground;
  ctx.fillRect(0, PANEL_H * 0.66, PANEL_W, PANEL_H * 0.34);
  ctx.fillStyle = shade(house.ground, 0.88);
  ctx.fillRect(0, PANEL_H * 0.82, PANEL_W, PANEL_H * 0.18);

  // A winding path through the foreground.
  ctx.beginPath();
  ctx.moveTo(PANEL_W * 0.44, PANEL_H);
  ctx.quadraticCurveTo(PANEL_W * 0.52, PANEL_H * 0.84, PANEL_W * 0.47, PANEL_H * 0.68);
  ctx.lineTo(PANEL_W * 0.56, PANEL_H * 0.68);
  ctx.quadraticCurveTo(PANEL_W * 0.60, PANEL_H * 0.84, PANEL_W * 0.66, PANEL_H);
  ctx.closePath();
  ctx.fillStyle = 'rgba(238,220,180,0.85)';
  ctx.fill();

  // Flower / snow / sand speckle, seeded so both plates match.
  const speck = house.slug === 'winter-chapel' ? '#ffffff'
    : house.slug === 'desert-almanac' ? '#b9834a' : '#f2c14e';
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = speck;
    ctx.globalAlpha = 0.35 + rand() * 0.5;
    ctx.beginPath();
    ctx.arc(rand() * PANEL_W, PANEL_H * 0.68 + rand() * PANEL_H * 0.3, 1.8, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The twenty painted elements, back row first so fronts overlap truly.
  const diffBySlot = new Map(chartData.diffs.map((d) => [d.slot, d]));
  const ordered = [...chartData.slots].sort((a, b) => a.row - b.row);
  for (const slot of ordered) {
    const diff = mutated ? diffBySlot.get(slot.slot) : null;
    const scale = slot.scale * (slot.row === 0 ? 0.86 : 1.04);
    drawElement(ctx, slot.element, slot.x, slot.y + 6, scale, house, diff || null, slot.flip);
  }

  // Painterly vignette so the plate reads as a printed picture.
  const vg = ctx.createRadialGradient(
    PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42,
    PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(43,33,24,0.20)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  ctx.restore();

  // Double gold border, the almanac's house frame.
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.strokeRect(ox + 1.5, oy + 1.5, PANEL_W - 3, PANEL_H - 3);
  ctx.strokeStyle = 'rgba(201,162,39,0.55)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(ox + 7, oy + 7, PANEL_W - 14, PANEL_H - 14);
}

export { SLOT_W, SLOT_H };
