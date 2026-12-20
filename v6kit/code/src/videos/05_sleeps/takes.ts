// 05 NOBODY SLEEPS — one take per beat. Grammar: the rule and the price get a wide + a push;
// each world example gets its own angle; the twist is a low CU on the lamp.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 'rule', why: 'HOOK: wide of the lit town, then a slow push as the rule lands', keys: [
    K(R.rule, ['pos:-1.2,1.9,2.2,3.6'], 'WS', 8, 12, 42, {push: 1.14})]},
  {name: 'price', why: 'the price: a lamp in the foreground, the kid small behind it', keys: [
    K(R.price, ['pos:2.4,1.55,3.0,2.4'], 'MS', -22, 8, 40, {push: 1.08})]},
  {name: 'teacher', why: 'the teacher who became the hallway light', keys: [
    K(R.teacher, ['pos:2.9,1.42,3.4,1.5'], 'CU', -34, 6, 38, {push: 1.10})]},
  {name: 'library', why: 'a library of lamps, all of them kids', keys: [
    K(R.library, ['pos:1.2,1.75,1.2,4.2'], 'WS', 6, 10, 44, {push: 1.06})]},
  {name: 'coins', why: 'coins nobody spends', keys: [
    K(R.coins, ['pos:1.7,1.30,4.6,1.1'], 'MS', -26, 4, 40, {push: 1.12})]},
  {name: 'brother', why: 'the small lamp on the principal desk', keys: [
    K(R.brother, ['pos:0.6,1.18,5.2,0.55'], 'CU', 12, -6, 36, {push: 1.14})]},
  {name: 'onerule', why: 'the rule stated straight to camera', keys: [
    K(R.onerule, ['pos:0.2,1.42,4.2,0.9'], 'MCU', 4, 4, 38, {push: 1.07})]},
  {name: 'me', why: 'the weakest kid: he dozes off standing up', keys: [
    K(R.me, ['pos:0.5,1.38,4.2,0.8'], 'MS', 10, 2, 40, {push: 1.06})]},
  {name: 'momsays', why: 'Mom, two-shot, the advice that matters later', keys: [
    K(R.momsays, ['pos:0.4,1.36,3.4,3.0'], 'MS', -8, 5, 40, {push: 1.05})]},
  {name: 'talking', why: 'he walks on, mouth never stopping', keys: [
    K(R.talking, ['pos:-1.8,1.30,3.2,1.4'], 'MS', 60, 4, 40, {move: 'dolly', lead: 0.1, dur: 1.2})]},
  {name: 'oneday', why: 'Leo sick in bed, the brother arriving', keys: [
    K(R.oneday, ['pos:1.9,1.45,3.1,2.2'], 'MS', -30, 6, 40, {push: 1.07})]},
  {name: 'leo', why: 'Leo cannot talk, cannot keep his eyes open', keys: [
    K(R.leo, ['pos:0.9,1.15,3.4,0.7'], 'CU', 24, -14, 40, {push: 1.10})]},
  {name: 'bed', why: 'the long talk on the bed: both brothers in frame', keys: [
    K(R.bed, ['pos:0.3,1.55,4.0,2.5'], 'MS', -6, 8, 42, {push: 1.06})]},
  {name: 'quiet', why: 'his voice goes quiet: push in on him', keys: [
    K(R.quiet, ['pos:0.1,1.30,3.4,0.8'], 'MCU', 2, -2, 38, {push: 1.12})]},
  {name: 'lamp', why: 'THE TWIST: the kid is the lamp, low angle', keys: [
    K(R.lamp, ['pos:0.2,0.62,2.8,0.7'], 'CU', 6, -18, 40, {push: 1.14})]},
  {name: 'stilltalk', why: 'and he can still talk', keys: [
    K(R.stilltalk, ['pos:0.3,0.78,2.4,0.55'], 'ECU', 4, -8, 42, {ecu: true, push: 1.10})]},
  {name: 'nobody', why: 'nobody knew lamps could talk: the dark town', keys: [
    K(R.nobody, ['pos:-2.2,1.85,2.0,5.0'], 'WS', 10, 14, 44, {push: 1.05})]},
  {name: 'night', why: 'nobody talks at night: empty street', keys: [
    K(R.night, ['pos:3.2,1.75,2.2,4.5'], 'EWS', -18, 12, 46, {push: 1.04})]},
  {name: 'awake', why: 'the whole town stays awake: three of them, wide', keys: [
    K(R.awake, ['pos:-2.4,1.60,3.0,4.0'], 'WS', 16, 10, 44, {push: 1.06})]},
  {name: 'hum', why: 'last line straight at the lens, hard push', keys: [
    K(R.hum, ['pos:0.3,1.34,3.6,0.75'], 'MCU', 4, 2, 38, {push: 1.16})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
