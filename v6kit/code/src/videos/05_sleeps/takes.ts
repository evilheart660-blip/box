// 05 NOBODY SLEEPS — one take per beat.
// Roblox videos: 'pos:cx,cy,cz,r' = the literal box the camera frames.
// ('char:' resolves through stage().people, which is empty for the Roblox cast — RobloxP lives in ROBLOX(f).)
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
import {X, Z_WALK, BED} from './stage';
export const PROPS: Props = {};

// hero standing on the sidewalk: feet 0, head top ~1.92 -> centre 0.95.
// r = the half-size of the box the solver frames, so r ~1.0 is a full body, ~0.5 is head+chest.
const hb = (x: number, r: number, y = 0.95): string => `pos:${x.toFixed(2)},${y.toFixed(2)},${Z_WALK},${r.toFixed(2)}`;
const bedBox = (cx: number, cz: number, r: number): string => `pos:${cx.toFixed(2)},0.85,${cz.toFixed(2)},${r.toFixed(2)}`;

export const TAKES: Take[] = [
  {name: 'rule', why: 'HOOK: hero mid-shot in the lit town, slow push as the rule lands', keys: [
    K(R.rule, [hb(X.rule, 0.95, 0.82)], 'MS', 10, 8, 40, {push: 1.08})]},
  {name: 'price', why: 'the price: same man, tighter', keys: [
    K(R.price, [hb(X.price, 0.62)], 'MCU', -18, 6, 38, {push: 1.07})]},
  {name: 'teacher', why: 'the teacher who became a lamp, him in frame', keys: [
    K(R.teacher, [hb(X.teacher, 0.75)], 'MS', -20, 5, 40, {push: 1.08})]},
  {name: 'library', why: 'a library of lamps, all of them kids', keys: [
    K(R.library, [hb(X.library, 0.80)], 'MCU', 12, 6, 40, {push: 1.06})]},
  {name: 'coins', why: 'coins nobody spends', keys: [
    K(R.coins, [hb(X.coins, 0.70)], 'MS', -22, 4, 40, {push: 1.08})]},
  {name: 'brother', why: 'the small lamp on the principal desk', keys: [
    K(R.brother, [hb(X.brother, 0.55)], 'CU', 14, -2, 38, {push: 1.12})]},
  {name: 'onerule', why: 'the rule stated straight to camera', keys: [
    K(R.onerule, [hb(X.onerule, 0.55)], 'MCU', 4, 3, 38, {push: 1.06})]},
  {name: 'me', why: 'the weakest kid dozes off standing up', keys: [
    K(R.me, [hb(X.me, 0.95, 0.82)], 'MS', 14, 2, 40, {push: 1.06})]},
  {name: 'momsays', why: "Mom's advice, two-shot", keys: [
    K(R.momsays, ['pos:-0.65,0.95,6.6,1.15'], 'MS', -6, 5, 42, {push: 1.05})]},
  {name: 'talking', why: 'he walks on, mouth never stopping', keys: [
    K(R.talking, [hb(X.talking, 0.85)], 'MS', 55, 4, 40, {move: 'dolly', lead: 0.1, dur: 1.1})]},
  {name: 'oneday', why: 'Leo sick in bed, the brother arriving', keys: [
    K(R.oneday, ['pos:0.05,0.90,8.10,1.30'], 'MS', -28, 6, 42, {push: 1.06})]},
  {name: 'leo', why: 'Leo cannot talk, cannot keep his eyes open', keys: [
    K(R.leo, [bedBox(BED.leoX, BED.z, 0.48)], 'CU', 26, -6, 38, {push: 1.10})]},
  {name: 'bed', why: 'the long talk on the bed: both brothers', keys: [
    K(R.bed, ['pos:-0.45,0.95,7.45,1.05'], 'MS', -4, 8, 42, {push: 1.05})]},
  {name: 'quiet', why: 'his voice goes quiet: push in', keys: [
    K(R.quiet, [bedBox(BED.kidX, BED.z, 0.46)], 'MCU', 0, -2, 38, {push: 1.12})]},
  {name: 'lamp', why: 'THE TWIST: the kid is the lamp, low angle', keys: [
    K(R.lamp, [bedBox(BED.kidX, BED.z, 0.42)], 'CU', 6, -12, 38, {push: 1.14})]},
  {name: 'stilltalk', why: 'and he can still talk', keys: [
    K(R.stilltalk, [bedBox(BED.kidX, BED.z, 0.34)], 'ECU', 4, -4, 40, {ecu: true, push: 1.10})]},
  {name: 'nobody', why: 'nobody knew lamps could talk: the dark town', keys: [
    K(R.nobody, [hb(X.nobody, 1.25, 0.82)], 'WS', 8, 9, 44, {push: 1.05})]},
  {name: 'night', why: 'nobody talks at night: the empty street', keys: [
    K(R.night, [hb(X.night, 1.45, 0.82)], 'WS', -14, 8, 46, {push: 1.04})]},
  {name: 'awake', why: 'the whole town stays awake: three of them', keys: [
    K(R.awake, ['pos:0.9,0.95,6.6,1.45'], 'MS', 14, 7, 42, {push: 1.06})]},
  {name: 'hum', why: 'last line straight at the lens, hard push', keys: [
    K(R.hum, [hb(X.hum, 0.50)], 'MCU', 4, 2, 38, {push: 1.16})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
