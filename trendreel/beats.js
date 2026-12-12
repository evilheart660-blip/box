// beats.js — a scene is staged in BEATS, never in one long hold.
// Hard rule: a beat is 0.52-0.85s long. Every beat boundary carries a NEW
// readable action: a new word, a mask step, an object entry, a camera punch
// or a cut. If an element would sit unchanged for longer than one beat, the
// scene is wrong, not the beat.
import {clamp} from './engine.js';

export const BEAT_MAX = 0.85;
export const BEAT_MIN = 0.52;

// Even split of the real (VO-locked) scene duration into beats that all fit
// inside [BEAT_MIN, BEAT_MAX]. n is the count, len the beat length in seconds.
export function beatPlan(dur){
  let n = Math.max(1, Math.ceil(dur / BEAT_MAX));
  while (n > 1 && dur / n < BEAT_MIN) n--;
  return { n, len: dur / n };
}

// Beat slot start times: slots(dur)[k] is the k-th beat boundary.
export function slots(dur){
  const {n, len} = beatPlan(dur);
  const out = [];
  for (let i = 0; i < n; i++) out.push(i * len);
  return out;
}

// Where are we: beat index i, progress p inside the beat, total n.
export function beatAt(t, dur){
  const {n, len} = beatPlan(dur);
  const i = Math.min(n - 1, Math.max(0, Math.floor(t / len)));
  return { i, p: clamp((t - i * len) / len), n, len };
}

// Progress of an action that starts at beat boundary `at` and rises over `rise`.
export function phase(t, at, rise = 0.36){
  return clamp((t - at) / rise);
}

// The last beat index, for "closing" moves that must land on the final beat.
export function lastBeat(dur){ return beatPlan(dur).n - 1; }
