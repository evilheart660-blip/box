// 05 NOBODY SLEEPS — staging. Every beat is a street/hallway/lamp beat, then Leo's room.
// Character ids from engine/chars/roblox: kid = hero, mom, leo (little brother), mrsgreen (teacher), ollie (principal).
import {TOTAL, shotAt} from '../../engine/core/clock';
import {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {RobloxP, RWho, RExpr} from '../../engine/chars/roblox';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};

export function stage(f: number): Stage {
  const K: CarP[] = [{p: [11.5, 0, 9.45], ry: Math.PI, col: '#3d4f66'}, {p: [-13.5, 0, 9.45], ry: Math.PI, col: '#8f3f36'}];
  return {people: [], carts: [], extra: [], cars: K, meters: [], things: {}, clock: 3 + f / 30 / 120, nStoryCars: K.length};
}

const sm = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

// street geometry (suburb): sidewalk band z 4.25..8.3, lamps at SUBURB.lampsX
export const Z_WALK = 6.6;

/** hero walks in from the left across the first beats */
const walkX = (t: number, v = 0.85) => -6.2 + v * t;

export function ROBLOX(f: number): RobloxP[] {
  const t = f / 30;
  const sh = shotAt(f).name;
  const out: RobloxP[] = [];

  // ---------------- street beats: the rule, the price, the teacher, the library, the coins
  if (['rule', 'price', 'teacher', 'library', 'coins', 'brother'].includes(sh)) {
    // hero strolls past the lit houses; near the end he stops under a lamp
    const x = sh === 'rule' ? walkX(t) : sh === 'price' ? -1.5 : sh === 'teacher' ? 0.4 : sh === 'library' ? 2.0 : sh === 'coins' ? 3.4 : 4.4;
    const walking = sh === 'rule' || sh === 'price';
    out.push({
      who: 'kid' as RWho, p: [x, 0, Z_WALK] as [number, number, number], ry: Math.PI / 2 * (walking ? 1 : 0.72),
      walk: walking ? (x + 6.2) / 0.5 : 0, stepLen: 0.5, expr: (sh === 'teacher' || sh === 'library') ? 'worried' : 'neutral' as RExpr,
      look: sh === 'coins' ? -0.35 : 0.1, t, blink: true,
    });
    // the teacher stands by the lamp, turned to stone (a lamp) on the teacher beat
    if (sh === 'teacher') out.push({who: 'mrsgreen' as RWho, p: [2.6, 0, 5.9] as [number, number, number], ry: -Math.PI / 2, expr: 'sleep', t, idle: 0});
    if (sh === 'library') out.push({who: 'maya' as RWho, p: [3.4, 0, 5.9] as [number, number, number], ry: -Math.PI / 2, expr: 'sleep', t, idle: 0});
    return out;
  }

  // ---------------- one rule + me: hero centre, arms out, then falls asleep standing
  if (sh === 'onerule' || sh === 'me') {
    const doze = sh === 'me' ? sm(2.4, 3.4, t) : 0;
    out.push({who: 'kid' as RWho, p: [0.2, 0, Z_WALK] as [number, number, number], ry: Math.PI / 2 * 0.85,
      expr: doze > 0.5 ? 'sleep' as RExpr : 'worried' as RExpr, tilt: doze * 0.5, nod: doze * 0.35, t, blink: doze < 0.3});
    return out;
  }

  // ---------------- mom says: mom on the porch step
  if (sh === 'momsays' || sh === 'talking') {
    const walking = sh === 'talking';
    out.push({who: 'mom' as RWho, p: [-1.4, 0, Z_WALK] as [number, number, number], ry: -Math.PI / 2 * 0.95, expr: 'worried', look: 0.25, t});
    out.push({who: 'kid' as RWho, p: [0.1, 0, Z_WALK + 0.1] as [number, number, number], ry: Math.PI / 2,
      walk: walking ? 1.6 : 0, stepLen: 0.5, expr: walking ? 'worried' : 'neutral' as RExpr, t, blink: true});
    return out;
  }

  // ---------------- Leo's room: oneday, leo, bed, quiet, lamp, stilltalk
  if (['oneday', 'leo', 'bed', 'quiet', 'lamp', 'stilltalk'].includes(sh)) {
    const RX = 0, RZ = 9;   // room centre, like the kit's rooms
    if (sh === 'oneday') {
      out.push({who: 'kid' as RWho, p: [RX + 1.2, 0, RZ + 0.6] as [number, number, number], ry: -Math.PI * 0.75, expr: 'worried', t, blink: true});
      out.push({who: 'leo' as RWho, p: [RX - 0.6, 0.62, RZ - 1.55] as [number, number, number], ry: 0, sit: 0, expr: 'sleep', t});
      return out;
    }
    if (sh === 'leo') {
      out.push({who: 'kid' as RWho, p: [RX + 1.0, 0, RZ + 0.5] as [number, number, number], ry: -Math.PI * 0.7, expr: 'sad', t, blink: true});
      out.push({who: 'leo' as RWho, p: [RX - 0.6, 0.62, RZ - 1.55] as [number, number, number], ry: 0, expr: 'sleep', t});
      return out;
    }
    // the long talk on the bed, then the lamp
    const sit = sh !== 'quiet';
    out.push({who: 'kid' as RWho, p: [RX - 1.5, 0.62, RZ - 1.55] as [number, number, number], ry: 0, sit: 1, sitFix: true,
      expr: sh === 'quiet' ? 'sad' : 'neutral', nod: 0.06 + 0.05 * Math.sin(t * 3), t, blink: sh !== 'lamp'});
    out.push({who: 'leo' as RWho, p: [RX + 0.6, 0.62, RZ - 1.55] as [number, number, number], ry: Math.PI, expr: 'sleep', t});
    return out;
  }

  // ---------------- nobody / night / awake / hum: the town stops, wide
  if (['nobody', 'night', 'awake', 'hum'].includes(sh)) {
    if (sh === 'awake') {
      out.push({who: 'kid' as RWho, p: [-1.2, 0, Z_WALK] as [number, number, number], ry: Math.PI / 2, walk: 3.0, stepLen: 0.5, expr: 'smile', t});
      out.push({who: 'mom' as RWho, p: [1.4, 0, Z_WALK + 0.4] as [number, number, number], ry: -Math.PI / 2, expr: 'wow', t});
      out.push({who: 'leo' as RWho, p: [2.4, 0, Z_WALK - 0.2] as [number, number, number], ry: -Math.PI / 2, expr: 'laugh', t});
      return out;
    }
    out.push({who: 'kid' as RWho, p: [0, 0, Z_WALK] as [number, number, number], ry: Math.PI / 2 * 0.9, expr: sh === 'hum' ? 'smile' : 'neutral', look: 0.12, t, blink: sh !== 'hum'});
    return out;
  }

  return out;
}
