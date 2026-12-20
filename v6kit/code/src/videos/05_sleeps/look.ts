// 05 NOBODY SLEEPS — light. Night town for the street beats, a child's room for the last act.
import type {Tod} from '../../engine/look/look';
export const TOD: [number, Tod][] = [
  [0, 'rbxnight'],        // rule .. hum: the town after dark
  [28.70, 'rbxhouse'],    // Leo's room (the house interior look)
  [34.90, 'rbxnight'],    // back out: the town stays awake
];
export const INTERIOR = {shots: ['oneday', 'leo', 'bed', 'quiet', 'lamp', 'stilltalk'] as string[],
  centre: [0, 9] as [number, number], pool: [0, 0, 9] as [number, number, number],
  lamp: [0.6, 2.3, 7.1] as [number, number, number], lampPt: [0.6, 2.25, 7.1] as [number, number, number],
  cool: [0, 2.2, 9] as [number, number, number], warm: [0.6, 2.7, 7.4] as [number, number, number]};
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
