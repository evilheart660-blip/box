// 05 NOBODY SLEEPS — staging for all 46 beats.
// One table, one source of truth: X (where the hero stands) and EXPR are shared with takes.ts,
// so the camera box and the body always agree. Street = suburb sidewalk (z 6.6); room = kids bedroom (z 9).
import {shotAt} from '../../engine/core/clock';
import {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {RobloxP, RWho, RExpr} from '../../engine/chars/roblox';
export {TOTAL, shotAt} from '../../engine/core/clock';
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};

export function stage(f: number): Stage {
  const K: CarP[] = [{p: [11.5, 0, 9.45], ry: Math.PI, col: '#3d4f66'}, {p: [-13.5, 0, 9.45], ry: Math.PI, col: '#8f3f36'}];
  return {people: [], carts: [], extra: [], cars: K, meters: [], things: {}, clock: 3 + f / 30 / 120, nStoryCars: K.length};
}

const sm = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

export const Z_WALK = 6.6;
export const RX = 0, RZ = 9;
export const BED = {kidX: RX - 1.75, leoX: RX - 0.95, z: RZ - 1.60, top: 0.62};

/** hero x on the sidewalk, per beat. Every street beat is different so the walk reads as travel. */
export const X: Record<string, number> = {
  rule: -5.4, price: -3.4, teacher: 0.4, library: 2.0, mayor: 3.6, coins: 1.2, nothing: -0.8,
  brother: 2.8, count: 0.6, house: -2.4, humtown: 1.8, icount: 3.0, kids206: 0.2, sam: -1.6,
  hi: 2.2, leosix: 0.8, truth: -0.6, onerule: 0.2, me: 0.2, momsays: 0.1, talking: 0.5,
  italk: 1.2, nobody: 0, night: 0, heard: 1.4, mayor2: -1.0, dawn: 0.4, but: 0.6,
  awake: 0.9, listen: -0.4, hum: 0, off: 0, last: 0,
};

/** hero expression per beat */
export const EXPR: Record<string, RExpr> = {
  rule: 'worried', price: 'worried', teacher: 'sad', library: 'worried', mayor: 'scared', coins: 'sad',
  nothing: 'neutral', brother: 'sad', count: 'worried', house: 'neutral', humtown: 'worried', icount: 'sad',
  kids206: 'sad', sam: 'sad', hi: 'smile', leosix: 'smile', truth: 'sad', onerule: 'worried', me: 'worried',
  momsays: 'neutral', talking: 'worried', italk: 'neutral', nobody: 'neutral', night: 'neutral',
  heard: 'wow', mayor2: 'smile', dawn: 'smile', but: 'smile', awake: 'smile', listen: 'smile',
  hum: 'smile', off: 'smile', last: 'scared',
};

/** beats whose action happens inside Leo's room */
export const ROOM_BEATS = ['leo', 'oneday', 'sick', 'doctor', 'bed', 'bed2', 'smile', 'louder',
  'quiet', 'lamp', 'stilltalk', 'flicker', 'myname'] as const;
/** from these beats on the hero IS the lamp: the room shows Leo looking at the light, not a body */
export const LAMP_BEATS = ['lamp', 'stilltalk', 'flicker'] as const;

export const isRoom = (n: string) => (ROOM_BEATS as readonly string[]).includes(n);
export const isLamp = (n: string) => (LAMP_BEATS as readonly string[]).includes(n);

export function ROBLOX(f: number): RobloxP[] {
  const t = f / 30;
  const n = shotAt(f).name;
  const out: RobloxP[] = [];
  const hero = (o: Partial<RobloxP> = {}) => out.push({
    who: 'kid' as RWho, p: [X[n] ?? 0, 0, Z_WALK] as [number, number, number], ry: Math.PI / 2 * 0.85,
    expr: EXPR[n] ?? 'neutral', t, blink: true, ...o,
  });
  const leoInBed = (o: Partial<RobloxP> = {}) => out.push({
    who: 'leo' as RWho, p: [BED.leoX, BED.top, BED.z] as [number, number, number], ry: 0, expr: 'sleep', t, ...o,
  });

  // ---------- Leo's room ----------
  if (isRoom(n)) {
    if (isLamp(n)) { leoInBed(); return out; }                     // he is the light now: only Leo in frame
    if (n === 'myname') { leoInBed({ry: Math.PI * 0.6, expr: 'wow', sit: 1, sitFix: true, p: [BED.leoX, BED.top, BED.z]}); return out; }
    if (n === 'leo') {                                             // Leo listens, the brother stands by the bed
      out.push({who: 'kid' as RWho, p: [RX - 0.15, 0, RZ - 1.5] as [number, number, number], ry: -Math.PI * 0.42, expr: 'neutral', t, blink: true});
      leoInBed(); return out;
    }
    if (n === 'oneday' || n === 'sick') {
      out.push({who: 'kid' as RWho, p: [RX - 0.10, 0, RZ - 1.30] as [number, number, number], ry: -Math.PI * 0.55, expr: 'worried', t, blink: true});
      leoInBed(); return out;
    }
    if (n === 'doctor') {
      out.push({who: 'mrsgreen' as RWho, p: [RX + 0.40, 0, RZ - 1.15] as [number, number, number], ry: -Math.PI * 0.62, expr: 'worried', t});
      out.push({who: 'kid' as RWho, p: [RX - 0.20, 0, RZ - 1.55] as [number, number, number], ry: -Math.PI * 0.35, expr: 'scared', t, blink: true});
      leoInBed(); return out;
    }
    // bed .. quiet: he sits on the mattress and talks
    const talky = n === 'bed' || n === 'bed2' || n === 'louder';
    out.push({who: 'kid' as RWho, p: [BED.kidX, BED.top, BED.z] as [number, number, number], ry: Math.PI * 0.5,
      sit: 1, sitFix: true, expr: n === 'quiet' ? 'sad' : 'neutral',
      nod: talky ? 0.06 + 0.06 * Math.sin(t * 4.2) : 0.03, t, blink: true});
    leoInBed({expr: n === 'smile' ? 'smile' : 'sleep', ry: Math.PI * 0.9});
    return out;
  }

  // ---------- the street ----------
  switch (n) {
    case 'rule': hero({ry: Math.PI / 2 * 0.55}); return out;
    case 'teacher':
      hero({look: 0.35});
      out.push({who: 'mrsgreen' as RWho, p: [X.teacher + 1.9, 0, 5.95] as [number, number, number], ry: -Math.PI / 2, expr: 'sleep', t, idle: 0});
      return out;
    case 'library':
      hero({look: -0.3});
      out.push({who: 'maya' as RWho, p: [X.library + 1.4, 0, 5.95] as [number, number, number], ry: -Math.PI / 2, expr: 'sleep', t, idle: 0});
      return out;
    case 'mayor':
      hero({look: 0.2});
      out.push({who: 'ollie' as RWho, p: [X.mayor + 1.6, 0, 5.95] as [number, number, number], ry: -Math.PI / 2, expr: 'grin', t});
      return out;
    case 'sam':
    case 'hi':
      hero({look: -0.25, ry: Math.PI / 2 * (n === 'hi' ? 1.15 : 0.9)});
      out.push({who: 'sam' as RWho, p: [X[n] - 1.7, 0, 5.95] as [number, number, number], ry: Math.PI / 2, expr: n === 'hi' ? 'smile' : 'blank', t, idle: 0});
      return out;
    case 'momsays':
    case 'talking':
      out.push({who: 'mom' as RWho, p: [X[n] - 1.6, 0, Z_WALK] as [number, number, number], ry: -Math.PI / 2 * 0.95, expr: 'worried', look: 0.25, t});
      hero({ry: Math.PI / 2, walk: n === 'talking' ? 1.4 : 0, stepLen: 0.5});
      return out;
    case 'leosix':
    case 'truth':
      hero({look: -0.2});
      out.push({who: 'leo' as RWho, p: [X[n] - 1.5, 0, Z_WALK - 0.3] as [number, number, number], ry: Math.PI / 2, expr: n === 'leosix' ? 'smile' : 'neutral', t});
      return out;
    case 'me': {
      const doze = sm(1.0, 2.4, t);
      hero({expr: doze > 0.5 ? 'sleep' as RExpr : (EXPR.me as RExpr), tilt: doze * 0.5, nod: doze * 0.35, blink: doze < 0.3});
      return out;
    }
    case 'awake':
      hero({walk: 1.2, stepLen: 0.5});
      out.push({who: 'mom' as RWho, p: [X.awake + 1.8, 0, Z_WALK + 0.4] as [number, number, number], ry: -Math.PI / 2, expr: 'wow', t});
      out.push({who: 'leo' as RWho, p: [X.awake - 1.6, 0, Z_WALK - 0.2] as [number, number, number], ry: Math.PI / 2, expr: 'laugh', t});
      return out;
    case 'listen':
      hero({ry: Math.PI / 2 * 1.1});
      out.push({who: 'ollie' as RWho, p: [X.listen + 1.7, 0, Z_WALK + 0.3] as [number, number, number], ry: -Math.PI / 2, expr: 'wow', t});
      out.push({who: 'mrsgreen' as RWho, p: [X.listen - 1.9, 0, Z_WALK + 0.2] as [number, number, number], ry: Math.PI / 2, expr: 'smile', t});
      return out;
    default: hero(); return out;
  }
}
