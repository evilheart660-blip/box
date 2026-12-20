// 05 NOBODY SLEEPS — staging. Positions are FIXED per beat so the camera subject boxes
// in takes.ts point at the exact same spot (the solver frames a literal box, not a live lookup).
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

/** sidewalk band of the suburb kit */
export const Z_WALK = 6.6;
/** hero x per beat — takes.ts uses these same numbers for its subject boxes */
export const X: Record<string, number> = {
  rule: -5.4, price: -1.5, teacher: 0.4, library: 2.0, coins: 3.4, brother: 4.4,
  onerule: 0.2, me: 0.2, momsays: 0.1, talking: 0.5, nobody: 0, night: 0, awake: 0.6, hum: 0,
};
/** kids bedroom, shifted to z = 9 like the kit's rooms */
export const RX = 0, RZ = 9;
export const BED = {kidX: RX - 1.5, leoX: RX + 0.6, z: RZ - 1.55, top: 0.62};

export function ROBLOX(f: number): RobloxP[] {
  const t = f / 30;
  const sh = shotAt(f).name;
  const out: RobloxP[] = [];
  const hero = (x: number, o: Partial<RobloxP> = {}) => {
    out.push({who: 'kid' as RWho, p: [x, 0, Z_WALK] as [number, number, number], ry: Math.PI / 2 * 0.85,
      expr: 'neutral' as RExpr, t, blink: true, ...o});
  };

  switch (sh) {
    // ---- street: the rule and its first examples
    case 'rule': hero(X.rule, {ry: Math.PI / 2 * 0.55, expr: 'worried'}); return out;
    case 'price': hero(X.price, {expr: 'worried'}); return out;
    case 'teacher':
      hero(X.teacher, {expr: 'sad', look: 0.35});
      out.push({who: 'mrsgreen' as RWho, p: [2.6, 0, 5.9] as [number, number, number], ry: -Math.PI / 2, expr: 'sleep', t, idle: 0});
      return out;
    case 'library':
      hero(X.library, {expr: 'worried', look: -0.3});
      out.push({who: 'maya' as RWho, p: [3.4, 0, 5.9] as [number, number, number], ry: -Math.PI / 2, expr: 'sleep', t, idle: 0});
      return out;
    case 'coins': hero(X.coins, {look: 0.3, expr: 'sad'}); return out;
    case 'brother': hero(X.brother, {look: 0.25, expr: 'sad'}); return out;

    // ---- the rule, then the hero's weakness
    case 'onerule': hero(X.onerule, {expr: 'worried'}); return out;
    case 'me': {
      const doze = sm(2.4, 3.4, t);
      hero(X.me, {expr: doze > 0.5 ? 'sleep' as RExpr : 'worried' as RExpr, tilt: doze * 0.5, nod: doze * 0.35, blink: doze < 0.3});
      return out;
    }

    // ---- Mom's advice
    case 'momsays':
    case 'talking': {
      out.push({who: 'mom' as RWho, p: [-1.4, 0, Z_WALK] as [number, number, number], ry: -Math.PI / 2 * 0.95, expr: 'worried', look: 0.25, t});
      const walking = sh === 'talking';
      hero(X[sh], {ry: Math.PI / 2, walk: walking ? 1.4 : 0, stepLen: 0.5, expr: walking ? 'worried' : 'neutral' as RExpr});
      return out;
    }

    // ---- Leo's room
    case 'oneday':
      out.push({who: 'kid' as RWho, p: [RX + 1.2, 0, RZ + 0.9] as [number, number, number], ry: -Math.PI * 0.55, expr: 'worried', t, blink: true});
      out.push({who: 'leo' as RWho, p: [BED.leoX, BED.top, BED.z] as [number, number, number], ry: 0, expr: 'sleep', t});
      return out;
    case 'leo':
      out.push({who: 'kid' as RWho, p: [RX + 1.0, 0, RZ + 0.8] as [number, number, number], ry: -Math.PI * 0.5, expr: 'sad', t, blink: true});
      out.push({who: 'leo' as RWho, p: [BED.leoX, BED.top, BED.z] as [number, number, number], ry: 0, expr: 'sleep', t});
      return out;
    case 'bed':
    case 'quiet':
    case 'lamp':
    case 'stilltalk':
      out.push({who: 'kid' as RWho, p: [BED.kidX, BED.top, BED.z] as [number, number, number], ry: 0, sit: 1, sitFix: true,
        expr: sh === 'quiet' || sh === 'lamp' ? 'sad' : 'neutral', nod: 0.05 + 0.04 * Math.sin(t * 3), t, blink: sh !== 'lamp'});
      out.push({who: 'leo' as RWho, p: [BED.leoX, BED.top, BED.z] as [number, number, number], ry: Math.PI, expr: 'sleep', t});
      return out;

    // ---- the town, after
    case 'awake':
      hero(X.awake, {walk: 1.2, stepLen: 0.5, expr: 'smile'});
      out.push({who: 'mom' as RWho, p: [1.6, 0, Z_WALK + 0.4] as [number, number, number], ry: -Math.PI / 2, expr: 'wow', t});
      out.push({who: 'leo' as RWho, p: [2.5, 0, Z_WALK - 0.2] as [number, number, number], ry: -Math.PI / 2, expr: 'laugh', t});
      return out;
    case 'nobody':
    case 'night': hero(X[sh], {expr: 'neutral', look: 0.12}); return out;
    case 'hum': hero(X.hum, {expr: 'smile', look: 0.14}); return out;
    default: return out;
  }
}
