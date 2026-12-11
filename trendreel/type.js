// type.js — the editorial type system. One scale, five weights, three ink levels.
// Rule: every composition pairs a DISPLAY element with a small LABEL element.
// Nothing is allowed to sit between H3 and BODY, and nothing is a single tier.
import {C} from './engine.js';

// ---- extended ink palette (paper stays #F5F3EF, green stays #22C55E) ----
export const INK = {
  full:  '#111111',   // display, headlines
  body:  '#2E2E2E',   // running copy
  muted: '#6B6B6B',   // captions, secondary
  faint: '#A8A29A',   // meta, rules, eyebrows
  ghost: '#D8D3CA',   // inactive list items
};
export const LINE = {
  hair: 'rgba(17,17,17,0.09)',
  soft: 'rgba(17,17,17,0.16)',
};
export const LIGHT = {
  full:  '#F5F3EF',
  body:  '#D6D1C9',
  muted: '#8C8C8C',
  faint: '#5A5A5A',
};

// ---- the scale (px @1080 wide) ----
export const T = {
  display: 168,   // one or two words, the hook
  h1:       96,
  h2:       64,
  h3:       42,
  body:     30,
  label:    20,
  micro:    14,
};

// ---- weight roles ----
export const Wt = {
  light:  300,
  book:   400,
  medium: 500,
  bold:   700,
  black:  900,
};

// display: tight, huge, black
export const display = (size = T.display, color = INK.full) =>
  `font-size:${size}px;font-weight:${Wt.black};line-height:0.88;` +
  `letter-spacing:-0.045em;color:${color};`;

// headline: still big, but a lighter weight reads as editorial not shouty
export const headline = (size = T.h1, weight = Wt.light, color = INK.full) =>
  `font-size:${size}px;font-weight:${weight};line-height:1.02;` +
  `letter-spacing:-0.028em;color:${color};`;

// caption: deliberately small and light — the counterweight to a display word
export const caption = (size = T.body, weight = Wt.book, color = INK.muted) =>
  `font-size:${size}px;font-weight:${weight};line-height:1.55;` +
  `letter-spacing:-0.005em;color:${color};`;

// eyebrow / label: uppercase, tracked out, mono-ish
export const eyebrow = (size = T.label, color = INK.muted) =>
  `font-size:${size}px;font-weight:${Wt.medium};line-height:1.4;` +
  `letter-spacing:0.22em;text-transform:uppercase;color:${color};`;

// micro: HUD-grade, hairline weight, very tracked
export const micro = (size = T.micro, color = INK.faint) =>
  `font-size:${size}px;font-weight:${Wt.book};line-height:1.3;` +
  `letter-spacing:0.30em;text-transform:uppercase;color:${color};`;

// mono caption for code/log text — same scale as caption, different voice
export const code = (size = T.label, color = LIGHT.muted) =>
  `font-family:ui-monospace,Menlo,monospace;font-size:${size}px;` +
  `font-weight:${Wt.book};line-height:1.75;letter-spacing:0;color:${color};`;

// helper: build a two-tier block (big word + small line underneath)
export function stack(parent, opts = {}) {
  return {
    root: opts.parent || parent,
    // caller appends; kept here so the pattern is documented in one place
  };
}
