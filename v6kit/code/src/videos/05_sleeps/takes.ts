// 05 NOBODY SLEEPS — one take per beat (46).
// 'pos:cx,cy,cz,r' = the literal box the camera frames ('char:' only works for the Ricks rig).
// Restrained coverage on purpose: the user rejected over-zoomed coverage, so no ECU-spam,
// no push on every beat, and the widest beats stay wide.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
import {X, Z_WALK, BED} from './stage';
export const PROPS: Props = {};

const hb = (x: number, r: number, y = 0.95): string => `pos:${x.toFixed(2)},${y.toFixed(2)},${Z_WALK},${r.toFixed(2)}`;
const bedBox = (cx: number, cz: number, r: number, y = 0.85): string => `pos:${cx.toFixed(2)},${y.toFixed(2)},${cz.toFixed(2)},${r.toFixed(2)}`;
const roomBox = (cx: number, cz: number, r: number): string => `pos:${cx.toFixed(2)},0.95,${cz.toFixed(2)},${r.toFixed(2)}`;

export const TAKES: Take[] = [
  // ---------------- act 1: the rule, the price, the evidence
  {name: 'rule', why: 'HOOK: hero walking the night street, wide enough to read the town', keys: [
    K(R.rule, [hb(X.rule, 1.15, 0.85)], 'WS', 12, 6, 30, {push: 1.06})]},
  {name: 'price', why: 'the price: same man, a step closer', keys: [
    K(R.price, [hb(X.price, 0.85)], 'MS', -16, 5, 30, {push: 1.05})]},
  {name: 'teacher', why: 'the teacher and the kid in one frame', keys: [
    K(R.teacher, ['pos:-0.6,0.95,6.2,1.35'], 'MS', -18, 4, 30, {push: 1.05})]},
  {name: 'library', why: 'a library of lamps: keep it wide', keys: [
    K(R.library, ['pos:1.6,0.95,6.2,1.55'], 'WS', 14, 5, 32, {push: 1.03})]},
  {name: 'mayor', why: 'the mayor beside the kid', keys: [
    K(R.mayor, ['pos:2.4,0.95,6.2,1.40'], 'MS', -12, 4, 30, {push: 1.04})]},
  {name: 'coins', why: 'coins nobody spends', keys: [
    K(R.coins, [hb(X.coins, 0.80)], 'MS', -20, 3, 30, {push: 1.05})]},
  {name: 'nothing', why: 'the closed town: wide, no people', keys: [
    K(R.nothing, ['pos:0.4,0.95,6.6,1.70'], 'WS', 8, 6, 32, {push: 1.02})]},
  {name: 'brother', why: 'the small lamp on the desk', keys: [
    K(R.brother, [hb(X.brother, 0.70)], 'MCU', 10, -2, 30, {push: 1.06})]},
  {name: 'count', why: 'counting the lamps at dawn', keys: [
    K(R.count, [hb(X.count, 0.95)], 'MS', -8, 7, 30, {push: 1.04})]},
  // ---------------- act 2: the world rules, the hero's weakness
  {name: 'house', why: 'no beds, only chairs: the kid explains', keys: [
    K(R.house, [hb(X.house, 0.95)], 'MS', 10, 4, 30, {push: 1.04})]},
  {name: 'humtown', why: 'the hum at 2 a.m.: a listening beat', keys: [
    K(R.humtown, [hb(X.humtown, 0.90)], 'MCU', 22, 3, 30, {push: 1.05})]},
  {name: 'icount', why: '206 lamps: wide street, one small kid', keys: [
    K(R.icount, [hb(X.icount, 1.60, 0.85)], 'WS', -10, 8, 32, {push: 1.03})]},
  {name: 'kids206', why: '206 kids who could not stay awake', keys: [
    K(R.kids206, [hb(X.kids206, 0.85)], 'MS', 6, 3, 30, {push: 1.05})]},
  {name: 'sam', why: 'Sam, the lamp outside the pizza place', keys: [
    K(R.sam, ['pos:-3.3,0.95,6.1,1.25'], 'MS', -24, 3, 30, {push: 1.05})]},
  {name: 'hi', why: 'he still says hi; the lamp flickers back', keys: [
    K(R.hi, ['pos:0.4,0.95,6.1,1.15'], 'MS', 16, 3, 30, {push: 1.05})]},
  {name: 'leosix', why: 'Leo thinks the lamps are stars: two-shot', keys: [
    K(R.leosix, ['pos:-0.35,0.95,6.4,1.20'], 'MS', -14, 4, 30, {push: 1.04})]},
  {name: 'truth', why: 'he did not tell him: a quiet single', keys: [
    K(R.truth, [hb(X.truth, 0.75)], 'MCU', 12, 2, 30, {push: 1.05})]},
  {name: 'onerule', why: 'the rule to camera', keys: [
    K(R.onerule, [hb(X.onerule, 0.70)], 'MCU', 3, 2, 28, {push: 1.04})]},
  {name: 'me', why: 'he dozes off standing: hold long enough to see it', keys: [
    K(R.me, [hb(X.me, 1.05, 0.85)], 'MS', 14, 2, 30, {push: 1.03})]},
  {name: 'momsays', why: "Mom's advice, two-shot", keys: [
    K(R.momsays, ['pos:-0.85,0.95,6.6,1.30'], 'MS', -8, 3, 30, {push: 1.03})]},
  {name: 'talking', why: 'he walks on talking: a short dolly, no push', keys: [
    K(R.talking, [hb(X.talking, 0.95)], 'MS', 40, 3, 30, {move: 'dolly', lead: 0.08, dur: 1.0})]},
  {name: 'italk', why: 'he talks everywhere: static, let him finish', keys: [
    K(R.italk, [hb(X.italk, 0.85)], 'MS', -14, 2, 30, {push: 1.03})]},
  // ---------------- act 3: Leo
  {name: 'leo', why: 'Leo never talks, he listens: wide two-shot in the room', keys: [
    K(R.leo, [roomBox(0.0, 8.35, 1.50)], 'MS', -24, 4, 30, {push: 1.03})]},
  {name: 'oneday', why: 'Leo got sick: he stands over the bed', keys: [
    K(R.oneday, [roomBox(0.2, 8.30, 1.35)], 'MS', -20, 5, 30, {push: 1.04})]},
  {name: 'sick', why: 'he cannot keep his eyes open: closer, still enough room', keys: [
    K(R.sick, [bedBox(BED.leoX, BED.z, 0.95)], 'MCU', 20, -3, 30, {push: 1.06})]},
  {name: 'doctor', why: 'the doctor in the room: three people', keys: [
    K(R.doctor, [roomBox(0.4, 8.30, 1.70)], 'WS', 14, 4, 32, {push: 1.02})]},
  {name: 'bed', why: 'he sits on the bed and talks: both brothers', keys: [
    K(R.bed, ['pos:-0.45,0.95,7.45,1.30'], 'MS', -6, 4, 32, {push: 1.03})]},
  {name: 'bed2', why: 'he keeps talking: same setup, new angle', keys: [
    K(R.bed2, ['pos:-0.45,0.90,7.55,1.25'], 'MS', 10, 3, 30, {push: 1.03})]},
  {name: 'smile', why: 'Leo smiles once', keys: [
    K(R.smile, [bedBox(BED.leoX, BED.z, 0.80)], 'MCU', -18, -2, 30, {push: 1.06})]},
  {name: 'louder', why: 'he talks louder: hold on the talker', keys: [
    K(R.louder, [bedBox(BED.kidX, BED.z, 0.90)], 'MS', 8, 2, 30, {push: 1.04})]},
  {name: 'quiet', why: 'his voice goes quiet: one push, then stop', keys: [
    K(R.quiet, [bedBox(BED.kidX, BED.z, 0.72)], 'MCU', 0, -1, 30, {push: 1.06})]},
  // ---------------- act 4: the twist
  {name: 'lamp', why: 'THE TWIST: he is the lamp — low, still, no zoom tricks', keys: [
    K(R.lamp, [bedBox(BED.leoX, BED.z, 0.95, 0.75)], 'MCU', 6, -8, 32, {push: 1.04})]},
  {name: 'stilltalk', why: 'and he can still talk: Leo reacts to the light', keys: [
    K(R.stilltalk, [bedBox(BED.leoX, BED.z, 0.78)], 'CU', 2, -3, 32, {push: 1.04})]},
  {name: 'nobody', why: 'nobody knew lamps could talk: the dark town, wide', keys: [
    K(R.nobody, [hb(X.nobody, 1.55, 0.85)], 'WS', 6, 7, 34, {push: 1.02})]},
  {name: 'night', why: 'nobody talks at night: widest shot in the film', keys: [
    K(R.night, [hb(X.night, 1.85, 0.85)], 'EWS', -12, 6, 36, {push: 1.01})]},
  {name: 'flicker', why: 'the light flickers, Leo opens his eyes', keys: [
    K(R.flicker, [bedBox(BED.leoX, BED.z, 0.85)], 'MCU', -14, -2, 30, {push: 1.04})]},
  {name: 'myname', why: 'he says my name: first word in a year', keys: [
    K(R.myname, [bedBox(BED.leoX, BED.z, 0.70)], 'CU', 12, -2, 30, {push: 1.06})]},
  {name: 'heard', why: 'the lamps heard it: the street answers', keys: [
    K(R.heard, [hb(X.heard, 1.30, 0.85)], 'WS', 18, 5, 32, {push: 1.03})]},
  {name: 'mayor2', why: 'the mayor in his pyjamas', keys: [
    K(R.mayor2, ['pos:-0.6,0.95,6.4,1.20'], 'MS', -12, 3, 30, {push: 1.05})]},
  {name: 'dawn', why: 'the lamps go out one by one: wide, sunrise', keys: [
    K(R.dawn, [hb(X.dawn, 1.60, 0.85)], 'WS', 8, 6, 34, {push: 1.02})]},
  {name: 'but', why: 'except one: hold on the kid', keys: [
    K(R.but, [hb(X.but, 0.80)], 'MCU', -6, 2, 30, {push: 1.05})]},
  // ---------------- act 5: the ending
  {name: 'awake', why: 'the town stays awake: three of them, wide', keys: [
    K(R.awake, ['pos:0.9,0.95,6.6,1.55'], 'WS', 12, 5, 34, {push: 1.03})]},
  {name: 'listen', why: 'they listen: the whole cast in one frame', keys: [
    K(R.listen, ['pos:0.2,0.95,6.7,1.80'], 'WS', -8, 6, 34, {push: 1.02})]},
  {name: 'hum', why: 'the last address: straight to camera, no zoom punch', keys: [
    K(R.hum, [hb(X.hum, 0.72)], 'MCU', 3, 1, 28, {push: 1.05})]},
  {name: 'off', why: 'do not turn me off: one beat of silence', keys: [
    K(R.off, [hb(X.off, 1.10, 0.85)], 'MS', 5, 1, 30, {push: 1.02})]},
  {name: 'last', why: 'the last line: end wide so it breathes', keys: [
    K(R.last, [hb(X.last, 1.75, 0.85)], 'WS', 0, 3, 34, {push: 1.01})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
