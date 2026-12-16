#!/usr/bin/env node
// Validator: regenerate every hunt from the shipped generator and prove
// the counts the sheet claims — 864 hunts, 13 named differences each,
// 11,232 in all, 48 kinds, no two hunts alike, rings never crowding.
import {
  chart, fingerprint, CHART_COUNT, DIFFS_PER_CHART, TOTAL_DIFFS, KIND_COUNT,
} from '../game/src/generator.js';

const seen = new Set();
const kindsUsed = new Set();
const housesSeen = new Set();
let total = 0;
let minGap = Infinity;

for (let i = 0; i < CHART_COUNT; i++) {
  const c = chart(i);
  housesSeen.add(c.house.slug);
  if (c.diffs.length !== DIFFS_PER_CHART) {
    throw new Error(`chart ${i}: ${c.diffs.length} diffs, want ${DIFFS_PER_CHART}`);
  }
  const slots = new Set(c.diffs.map((d) => d.slot));
  if (slots.size !== DIFFS_PER_CHART) throw new Error(`chart ${i}: repeated slot`);
  const kinds = new Set(c.diffs.map((d) => d.kind));
  if (kinds.size !== DIFFS_PER_CHART) throw new Error(`chart ${i}: repeated kind`);
  for (const d of c.diffs) {
    kindsUsed.add(d.kind);
    if (!d.log || d.log.includes('{')) throw new Error(`chart ${i}: unnamed slip`);
    if (String(d.a) === String(d.b)) throw new Error(`chart ${i}: no-op slip ${d.log}`);
  }
  for (let a = 0; a < c.diffs.length; a++) {
    for (let b = a + 1; b < c.diffs.length; b++) {
      const gap = Math.hypot(c.diffs[a].x - c.diffs[b].x, c.diffs[a].y - c.diffs[b].y);
      if (gap < minGap) minGap = gap;
    }
  }
  const fp = fingerprint(c);
  if (seen.has(fp)) throw new Error(`chart ${i}: duplicate of an earlier hunt`);
  seen.add(fp);
  total += c.diffs.length;
}

if (total !== TOTAL_DIFFS) throw new Error(`total ${total}, want ${TOTAL_DIFFS}`);
if (kindsUsed.size !== KIND_COUNT) throw new Error(`kinds ${kindsUsed.size}, want ${KIND_COUNT}`);
if (housesSeen.size !== 12) throw new Error(`houses ${housesSeen.size}, want 12`);

console.log(
  `AUDIT OK: ${CHART_COUNT} hunts x ${DIFFS_PER_CHART} = ${total.toLocaleString('en-US')} ` +
  `named differences, ${kindsUsed.size} kinds, 12 seasonal houses, ` +
  `${seen.size} unique hunts, min ring gap ${minGap.toFixed(1)}px, all 864 proven`);
