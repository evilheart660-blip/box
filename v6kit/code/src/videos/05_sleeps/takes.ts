// 05 NOBODY SLEEPS — one take per beat.
// Subject syntax for Roblox videos: 'pos:cx,cy,cz,r' = the literal box the camera frames
// (centre of the character, then its radius). 'char:' only works for the Ricks Clips rig,
// whose stage().people drives it — the Roblox cast lives in ROBLOX(f), so pos: it is.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
// hero body: feet y=0, head top ~1.95 -> centre 0.95, radius ~0.95 (full body) / 0.55 (head+chest)
export const TAKES: Take[] = [
  {name: 'rule', why: 'HOOK: wide on the hero in the lit town, slow push as the rule lands', keys: [
    K(R.rule, ['pos:-5.4,0.95,6.6,1.55'], 'MS', 6, 8, 40, {push: 1.10})]},
  {name: 'price', why: 'the price: closer, the lamp glow behind him', keys: [
    K(R.price, ['pos:-1.5,0.95,6.6,1.10'], 'MCU', -18, 6, 38, {push: 1.07})]},
  {name: 'teacher', why: 'the teacher who became the hallway light', keys: [
    K(R.teacher, ['pos:2.2,0.95,6.15,1.05'], 'MCU', -24, 5, 38, {push: 1.10})]},
  {name: 'library', why: 'a library of lamps, all of them kids', keys: [
    K(R.library, ['pos:2.6,0.95,6.6,1.10'], 'MCU', 10, 6, 38, {push: 1.06})]},
  {name: 'coins', why: 'coins nobody spends', keys: [
    K(R.coins, ['pos:3.4,0.95,6.6,1.05'], 'MS', -22, 4, 38, {push: 1.09})]},
  {name: 'brother', why: 'the small lamp on the principal desk', keys: [
    K(R.brother, ['pos:4.4,0.95,6.6,0.90'], 'CU', 14, -2, 38, {push: 1.12})]},
  {name: 'onerule', why: 'the rule stated straight to camera', keys: [
    K(R.onerule, ['pos:0.2,0.95,6.6,0.80'], 'MCU', 4, 3, 38, {push: 1.06})]},
  {name: 'me', why: 'the weakest kid dozes off standing up', keys: [
    K(R.me, ['pos:0.2,0.95,6.6,0.95'], 'MS', 12, 2, 38, {push: 1.06})]},
  {name: 'momsays', why: "Mom's advice, two-shot", keys: [
    K(R.momsays, ['pos:-0.7,0.95,6.6,1.70'], 'MS', -6, 5, 40, {push: 1.05})]},
  {name: 'talking', why: 'he walks on, mouth never stopping', keys: [
    K(R.talking, ['pos:0.5,0.95,6.6,1.20'], 'MS', 52, 4, 40, {move: 'dolly', lead: 0.1, dur: 1.1})]},
  {name: 'oneday', why: 'Leo sick in bed, the brother arriving', keys: [
    K(R.oneday, ['pos:-0.1,0.90,7.60,1.55'], 'MS', -26, 7, 40, {push: 1.06})]},
  {name: 'leo', why: 'Leo cannot talk, cannot keep his eyes open', keys: [
    K(R.leo, ['pos:0.6,0.62,7.45,0.62'], 'CU', 22, -8, 38, {push: 1.10})]},
  {name: 'bed', why: 'the long talk on the bed: both brothers', keys: [
    K(R.bed, ['pos:-0.45,0.75,7.45,1.50'], 'MS', -4, 8, 40, {push: 1.05})]},
  {name: 'quiet', why: 'his voice goes quiet: push in', keys: [
    K(R.quiet, ['pos:-1.5,0.75,7.45,0.72'], 'MCU', 2, -2, 38, {push: 1.12})]},
  {name: 'lamp', why: 'THE TWIST: the kid is the lamp, low angle', keys: [
    K(R.lamp, ['pos:-1.5,0.70,7.45,0.66'], 'CU', 6, -14, 38, {push: 1.14})]},
  {name: 'stilltalk', why: 'and he can still talk', keys: [
    K(R.stilltalk, ['pos:-1.5,0.78,7.45,0.55'], 'ECU', 4, -6, 40, {ecu: true, push: 1.10})]},
  {name: 'nobody', why: 'nobody knew lamps could talk: the dark town', keys: [
    K(R.nobody, ['pos:0.0,0.95,6.6,1.75'], 'WS', 8, 10, 42, {push: 1.05})]},
  {name: 'night', why: 'nobody talks at night: the empty street', keys: [
    K(R.night, ['pos:0.0,0.95,6.6,1.85'], 'WS', -14, 9, 44, {push: 1.04})]},
  {name: 'awake', why: 'the whole town stays awake: three of them', keys: [
    K(R.awake, ['pos:0.6,0.95,6.6,1.70'], 'MS', 14, 7, 42, {push: 1.06})]},
  {name: 'hum', why: 'last line straight at the lens, hard push', keys: [
    K(R.hum, ['pos:0.0,0.95,6.6,0.80'], 'MCU', 4, 2, 38, {push: 1.16})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
