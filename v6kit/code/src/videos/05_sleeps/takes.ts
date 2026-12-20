// 05 NOBODY SLEEPS — one take per beat, framed on the actual characters (char:<who>), not on make-believe points.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 'rule', why: 'HOOK: wide on the hero in the lit town, slow push as the rule lands', keys: [
    K(R.rule, ['char:kid'], 'MS', 6, 9, 42, {push: 1.10})]},
  {name: 'price', why: 'the price: the same kid, now we are closer', keys: [
    K(R.price, ['char:kid'], 'MCU', -20, 7, 40, {push: 1.07})]},
  {name: 'teacher', why: 'the teacher who became the hallway light', keys: [
    K(R.teacher, ['char:mrsgreen'], 'MCU', -26, 5, 40, {push: 1.10})]},
  {name: 'library', why: 'a library of lamps, all of them kids', keys: [
    K(R.library, ['char:maya'], 'MCU', 8, 7, 40, {push: 1.06})]},
  {name: 'coins', why: 'coins nobody spends', keys: [
    K(R.coins, ['char:kid'], 'MS', -24, 4, 40, {push: 1.09})]},
  {name: 'brother', why: 'the small lamp on the principal desk', keys: [
    K(R.brother, ['char:kid'], 'CU', 14, -2, 38, {push: 1.12})]},
  {name: 'onerule', why: 'the rule stated straight to camera', keys: [
    K(R.onerule, ['char:kid'], 'MCU', 4, 4, 38, {push: 1.06})]},
  {name: 'me', why: 'the weakest kid dozes off standing up', keys: [
    K(R.me, ['char:kid'], 'MS', 12, 2, 40, {push: 1.06})]},
  {name: 'momsays', why: "Mom's advice, two-shot", keys: [
    K(R.momsays, ['char:mom', 'char:kid'], 'MS', -6, 5, 42, {push: 1.05})]},
  {name: 'talking', why: 'he walks on, mouth never stopping', keys: [
    K(R.talking, ['char:kid'], 'MS', 55, 4, 40, {move: 'dolly', lead: 0.1, dur: 1.1})]},
  {name: 'oneday', why: 'Leo sick in bed, the brother arriving', keys: [
    K(R.oneday, ['char:kid', 'char:leo'], 'MS', -26, 7, 42, {push: 1.06})]},
  {name: 'leo', why: 'Leo cannot talk, cannot keep his eyes open', keys: [
    K(R.leo, ['char:leo'], 'CU', 22, -6, 38, {push: 1.10})]},
  {name: 'bed', why: 'the long talk on the bed: both brothers', keys: [
    K(R.bed, ['char:kid', 'char:leo'], 'MS', -4, 8, 42, {push: 1.05})]},
  {name: 'quiet', why: 'his voice goes quiet: push in', keys: [
    K(R.quiet, ['char:kid'], 'MCU', 2, -2, 38, {push: 1.12})]},
  {name: 'lamp', why: 'THE TWIST: the kid is the lamp, low angle', keys: [
    K(R.lamp, ['char:kid'], 'CU', 6, -14, 40, {push: 1.14})]},
  {name: 'stilltalk', why: 'and he can still talk', keys: [
    K(R.stilltalk, ['char:kid'], 'ECU', 4, -6, 42, {ecu: true, push: 1.10})]},
  {name: 'nobody', why: 'nobody knew lamps could talk: the dark town', keys: [
    K(R.nobody, ['char:kid'], 'WS', 8, 11, 44, {push: 1.05})]},
  {name: 'night', why: 'nobody talks at night: the empty street', keys: [
    K(R.night, ['char:kid'], 'WS', -14, 10, 46, {push: 1.04})]},
  {name: 'awake', why: 'the whole town stays awake: three of them', keys: [
    K(R.awake, ['char:kid', 'char:mom', 'char:leo'], 'MS', 14, 8, 44, {push: 1.06})]},
  {name: 'hum', why: 'last line straight at the lens, hard push', keys: [
    K(R.hum, ['char:kid'], 'MCU', 4, 2, 38, {push: 1.16})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
