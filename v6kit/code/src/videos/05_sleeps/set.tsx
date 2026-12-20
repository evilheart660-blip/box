// 05 NOBODY SLEEPS — sets. Street beats use the suburb kit; Leo's room uses the kids bedroom kit.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {Suburb, SUBURB} from '../../engine/kits/suburb/suburb';
import {Bedroom, ROOM} from '../../engine/kits/suburb/bedroom';
import {Roblox, sitHeight, type RWho, type RExpr, type RobloxP} from '../../engine/chars/roblox';
import {shotAt} from '../../engine/core/clock';
import {ROBLOX, type Stage} from './stage';
import {TAKES} from './takes';
import {MOUTH} from './mouth';

const talkAt = (t: number, ranges: [number, number][]) => {
  if (!ranges.some(([a, b]) => t >= a - 0.03 && t <= b + 0.03)) return 0;
  const v = MOUTH[Math.round(t * 30)] ?? 0; return v * (0.75 + 0.25 * Math.sin(t * 31));
};
// the narrator is the kid: he is "talking" for the whole film
const NARR: [number, number][] = [[0, 60]];

export const AUDIO: {voice: string | null; bed: string | null} = {voice: 'sleeps/voice.wav', bed: null};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const STREET = ['rule', 'price', 'teacher', 'library', 'coins', 'brother', 'onerule', 'me', 'momsays', 'talking', 'nobody', 'night', 'awake', 'hum'];
const ROOMY = ['oneday', 'leo', 'bed', 'quiet', 'lamp', 'stilltalk'];
const ROOM_P: [number, number, number] = [0, 0, 9];

const SUBJ: Record<string, THREE.Vector3> = Object.fromEntries(TAKES.map((tk) => {
  const m = /pos:([-\d.]+),([-\d.]+),([-\d.]+)/.exec(tk.keys[0].sub[0]);
  return [tk.name, m ? new THREE.Vector3(+m[1], +m[2], +m[3]) : new THREE.Vector3()];
}));
const FaceKey: React.FC<{n: string; cam: THREE.Vector3; i?: number; c?: string}> = ({n, cam, i = 2.4, c = '#ffe2c4'}) => {
  const s = SUBJ[n]; if (!s) return null;
  const d = new THREE.Vector3(cam.x - s.x, 0, cam.z - s.z); if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
  d.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.8);
  return <pointLight position={[s.x + d.x * 1.1, s.y + 0.5, s.z + d.z * 1.1]} intensity={i} distance={3.2} decay={1.8} color={c} />;
};

export const SetBefore: React.FC<P> = ({f, cam}) => {
  const sh = shotAt(f), t = f / 30, n = sh.name;

  if (STREET.includes(n)) {
    return (<>
      <Suburb night />
      {SUBURB.lampsX.map((x) => <pointLight key={x} position={[x, 3.9, 7.3]} intensity={22} distance={15} decay={1.6} color="#ffcf88" />)}
      <FaceKey n={n} cam={cam} />
    </>);
  }

  if (ROOMY.includes(n)) {
    const lampOn = n === 'lamp' || n === 'stilltalk';
    return (<>
      <Bedroom r={{kind: 'kids', p: ROOM_P, time: '3:00', lamp: lampOn ? 0.85 : 0.35, open: 0.15, wind: 0.06, windT: t, night: true, noBell: true,
        fillC: '#8f9bbd', fillI: 8, nightI: 3.6, coldK: 0.9}} />
      <FaceKey n={n} cam={cam} i={1.9} />
      {lampOn && <pointLight position={[ROOM_P[0] + 0.6, 1.25, ROOM_P[2] - 1.9]} intensity={9} distance={5} decay={1.6} color="#ffd79a" />}
    </>);
  }

  return <Suburb night />;
};

export const SetAfter: React.FC<P> = ({f}) => {
  const t = f / 30;
  const sh = shotAt(f).name;
  return (<>{ROBLOX(f).map((c, i) => <Roblox key={'c' + i + c.who} c={{...c, talk: c.who === 'kid' && sh !== 'lamp' ? talkAt(t, NARR) : c.talk}} />)}</>);
};
