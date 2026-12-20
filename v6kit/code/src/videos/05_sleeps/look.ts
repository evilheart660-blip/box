// 05 NOBODY SLEEPS — light. Night town for the street beats, a child's room for the last act.
import type {Tod} from '../../engine/look/look';
export const TOD: [number, Tod][] = [
  [0, 'rbxnight'],        // rule .. italk: the town after dark
  [36.90, 'rbxhouse'],    // Leo's room, first pass (leo .. stilltalk)
  [60.50, 'rbxnight'],    // cut outside: nobody / night
  [63.42, 'rbxhouse'],    // back in the room: flicker / myname
  [66.92, 'rbxnight'],    // awake .. last: the town stays awake
];
export const INTERIOR = {shots: ['leo', 'oneday', 'sick', 'doctor', 'bed', 'bed2', 'smile', 'louder',
  'quiet', 'lamp', 'stilltalk', 'flicker', 'myname'] as string[],
  centre: [0, 9] as [number, number], pool: [0, 0, 9] as [number, number, number],
  lamp: [0.6, 2.3, 7.0] as [number, number, number], lampPt: [0.6, 2.25, 7.0] as [number, number, number],
  cool: [0, 2.2, 9] as [number, number, number], warm: [0.5, 2.6, 7.3] as [number, number, number]};
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
