// Deterministic chart generator for The Perennial Ledger.
//
// The almanac binds 864 hunts: 72 hunt titles under each of 12 seasonal
// houses. Every hunt prints the same plate twice; the second printing is
// re-inked by Vane in exactly 13 places, drawn from 48 kinds of
// re-printing. 864 x 13 = 11,232 differences, every one named in the
// Keeper's Log with its before -> after values. This module is pure: the
// browser game and tools/validate.mjs generate identical charts from it.

import { HOUSES } from './houses/index.js';
import { KINDS } from './kinds/index.js';
import { HUNT_NAMES } from './hunts/index.js';
import { ERRATA } from './errata/index.js';
import { RIDDLES } from './riddles/index.js';

export const HOUSE_COUNT = 12;
export const HUNTS_PER_HOUSE = 72;
export const CHART_COUNT = HOUSE_COUNT * HUNTS_PER_HOUSE; // 864
export const DIFFS_PER_CHART = 13;
export const TOTAL_DIFFS = CHART_COUNT * DIFFS_PER_CHART; // 11,232
export const KIND_COUNT = KINDS.length; // 48

// Panel-local slot grid: 5 columns x 4 rows of painted elements. Slots are
// far enough apart that a gold ring never touches its neighbour.
export const COLS = 5;
export const ROWS = 4;
export const SLOT_W = 458 / COLS;
export const SLOT_H = 457 / ROWS;

export function slotCentre(slot) {
  const col = slot % COLS;
  const row = Math.floor(slot / COLS);
  return { x: (col + 0.5) * SLOT_W, y: (row + 0.5) * SLOT_H, col, row };
}

// Small, fast, seedable PRNG (mulberry32) so a chart is a pure function of
// its index: the validator, the game and the screenshots all agree.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLOURS = ['crimson', 'ochre', 'teal', 'violet', 'amber', 'indigo', 'scarlet', 'sage'];
const STATES = [['lit', 'dark'], ['open', 'shut'], ['raised', 'lowered'], ['present', 'absent']];


// Which kinds of re-printing each painted element can honestly show.
const AFFINITY = {
  tree: ['fruit-counted', 'crown-pruned', 'blossom-early', 'bird-departed', 'orchard-row'],
  pine: ['snow-capped', 'crown-pruned', 'bird-departed', 'shadow-swapped'],
  house: ['window-lit', 'door-ajar', 'chimney-smoke', 'hue-turned', 'roof-repitched', 'greenhouse-panes'],
  chapel: ['bell-silenced', 'chapel-cross', 'window-lit', 'snow-capped', 'tower-clock'],
  inn: ['sign-relettered', 'inn-sign', 'window-lit', 'chimney-smoke'],
  'hill-house': ['path-rerouted', 'window-lit', 'roof-repitched', 'hue-turned'],
  market: ['market-awning', 'sign-relettered', 'door-ajar', 'hue-turned', 'greenhouse-panes'],
  pagoda: ['lantern-string', 'window-lit', 'roof-repitched', 'hue-turned', 'greenhouse-panes'],
  observatory: ['observatory-dome', 'star-added', 'moon-bitten', 'window-lit'],
  telescope: ['star-added', 'moon-bitten', 'shadow-swapped', 'hue-turned'],
  lighthouse: ['stripes-thinned', 'lighthouse-beam', 'lamp-dimmed', 'bird-departed'],
  boat: ['sail-reefed', 'anchor-moved', 'boat-hull', 'flag-reversed', 'canal-lock'],
  bridge: ['bridge-arch', 'path-rerouted', 'ice-thin', 'river-reed', 'canal-lock'],
  fairwheel: ['fair-wheel', 'lantern-string', 'flag-reversed', 'mill-sails'],
  tent: ['flag-reversed', 'stripes-thinned', 'hue-turned', 'desert-dune'],
  cart: ['cart-wheel', 'haystack-shrunk', 'hue-turned', 'mill-sails'],
  ladder: ['rungs-lost', 'fruit-counted', 'crown-pruned'],
  well: ['well-rope', 'ice-thin', 'hue-turned'],
  fence: ['fence-gap', 'gate-hung', 'shadow-swapped'],
  lamp: ['lamp-dimmed', 'hue-turned', 'shadow-swapped'],
  lantern: ['lantern-string', 'lamp-dimmed', 'hue-turned'],
  signpost: ['sign-relettered', 'flag-reversed', 'path-rerouted', 'gate-hung'],
  beehive: ['beehive-stacked', 'blossom-early', 'fruit-counted'],
  barrel: ['vineyard-barrel', 'hue-turned', 'haystack-shrunk'],
  vine: ['vine-pruned', 'fruit-counted', 'blossom-early', 'orchard-row'],
  umbrella: ['monsoon-umbrella', 'river-reed', 'hue-turned'],
  dune: ['desert-dune', 'shadow-swapped', 'star-added'],
};
const KINDS_BY_SLUG = Object.fromEntries(KINDS.map((k) => [k.slug, k]));

// One difference: which slot, which kind, and the before/after values the
// Keeper's Log prints when the player finds it.
function makeDiff(rand, slot, kind, element) {
  let a; let b;
  if (kind.mutation === 'count' || kind.mutation === 'pattern') {
    a = 3 + Math.floor(rand() * 5); // 3..7
    b = a + (rand() < 0.5 ? -1 : 1) * (1 + Math.floor(rand() * 2));
    if (b < 1) b = a + 2;
  } else if (kind.mutation === 'recolor') {
    const i = Math.floor(rand() * COLOURS.length);
    a = COLOURS[i];
    b = COLOURS[(i + 1 + Math.floor(rand() * 3)) % COLOURS.length];
  } else if (kind.mutation === 'toggle') {
    const pair = STATES[Math.floor(rand() * STATES.length)];
    [a, b] = rand() < 0.5 ? pair : [pair[1], pair[0]];
  } else if (kind.mutation === 'shrink') {
    a = 100;
    b = 55 + Math.floor(rand() * 25); // 55..79 percent
  } else if (kind.mutation === 'shift') {
    a = 0;
    b = 2 + Math.floor(rand() * 4); // 2..5 paces
  } else { // flip
    a = 'east';
    b = 'west';
  }
  const log = kind.log
    .replace('{el}', element.replace(/-/g, ' '))
    .replace('{a}', String(a))
    .replace('{b}', String(b));
  return { slot, kind: kind.id, mutation: kind.mutation, element, a, b, log, ...slotCentre(slot) };
}

// Generate chart `index` (0..863). Pure and total: no chart is alike,
// because the seed mixes house, title and a per-chart salt.
export function chart(index) {
  const house = HOUSES[index % HOUSE_COUNT];
  const titleIndex = Math.floor(index / HOUSE_COUNT) % HUNTS_PER_HOUSE;
  const rand = rng(0x9e3779b9 ^ Math.imul(index + 1, 2654435761));

  // Paint every slot with an element from the house's own set; the back
  // row leans to landmarks, the front row to props, so plates read as
  // scenes rather than wallpaper.
  const slots = [];
  for (let s = 0; s < COLS * ROWS; s++) {
    const row = Math.floor(s / COLS);
    const pool = house.elements;
    const pick = row === 0
      ? pool[Math.floor(rand() * 3)]
      : pool[Math.floor(rand() * pool.length)];
    slots.push({
      slot: s,
      element: pick,
      scale: 0.82 + rand() * 0.36,
      hue: Math.floor(rand() * 360),
      seed: Math.floor(rand() * 1e9),
      flip: rand() < 0.5,
      ...slotCentre(s),
    });
  }

  // Choose 13 difference slots with a minimum separation, so rings stay
  // legible and no two slips crowd one corner.
  const order = [...slots.keys()];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const chosen = [];
  for (const s of order) {
    if (chosen.length >= DIFFS_PER_CHART) break;
    const c = slotCentre(s);
    if (chosen.every((o) => {
      const p = slotCentre(o);
      return Math.hypot(p.x - c.x, p.y - c.y) >= SLOT_W * 0.92;
    })) chosen.push(s);
  }
  // The grid always admits 13 spaced slots; top up defensively anyway.
  for (const s of order) {
    if (chosen.length >= DIFFS_PER_CHART) break;
    if (!chosen.includes(s)) chosen.push(s);
  }

  // Kinds are chosen from the element's own affinity list, so the log
  // always names a slip the painting can show ("rungs" on a ladder,
  // "stripes" on a lighthouse), never a rope on an observatory. A stride
  // through the list plus a uniqueness pass keeps all 48 kinds in play.
  const usedKinds = new Set();
  const diffs = chosen.map((slot, i) => {
    const element = slots[slot].element;
    const affinity = AFFINITY[element] || [];
    let kind = null;
    for (let t = 0; t < affinity.length; t++) {
      const cand = KINDS_BY_SLUG[affinity[(index + i + t) % affinity.length]];
      if (cand && !usedKinds.has(cand.id)) { kind = cand; break; }
    }
    if (!kind) {
      let k = (index * 13 + i * 7) % KIND_COUNT;
      while (usedKinds.has(KINDS[k].id)) k = (k + 1) % KIND_COUNT;
      kind = KINDS[k];
    }
    usedKinds.add(kind.id);
    return makeDiff(rand, slot, kind, element);
  });

  return {
    index,
    house,
    title: HUNT_NAMES[titleIndex],
    titleIndex,
    season: house.season,
    riddle: RIDDLES[index % RIDDLES.length].replace('{k}', String(DIFFS_PER_CHART)),
    errata: ERRATA[index % ERRATA.length],
    slots,
    diffs,
    seed: Math.floor(rand() * 1e9),
  };
}

// A stable fingerprint of a chart's differences, for the uniqueness audit.
export function fingerprint(c) {
  return c.diffs
    .map((d) => `${d.slot}:${d.kind}:${d.a}>${d.b}`)
    .sort()
    .join('|');
}
