// 05 NOBODY SLEEPS — sets for all 46 beats. Street = suburb kit; Leo's room = the kids bedroom kit.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {Suburb, SUBURB} from '../../engine/kits/suburb/suburb';
import {Bedroom, ROOM} from '../../engine/kits/suburb/bedroom';
import {Roblox} from '../../engine/chars/roblox';
import {shotAt} from '../../engine/core/clock';
import {ROBLOX, isRoom, isLamp, RX, RZ, BED, type Stage} from './stage';
import {TAKES} from './takes';
import {MOUTH} from './mouth';

const talkAt = (t: number): number => {
  const v = MOUTH[Math.round(t * 30)] ?? 0;
  return v * (0.8 + 0.2 * Math.sin(t * 31));
};

export const AUDIO: {voice: string | null; bed: string | null} = {voice: 'sleeps/voice.wav', bed: null};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

const ROOM_P: [number, number, number] = [RX, 0, RZ];

// the subject box of each take, so a warm key light can find the face
const SUBJ: Record<string, THREE.Vector3> = Object.fromEntries(TAKES.map((tk) => {
  const m = /pos:([-\d.]+),([-\d.]+),([-\d.]+)/.exec(tk.keys[0].sub[0]);
  return [tk.name, m ? new THREE.Vector3(+m[1], +m[2], +m[3]) : new THREE.Vector3()];
}));
const FaceKey: React.FC<{n: string; cam: THREE.Vector3; i?: number; c?: string}> = ({n, cam, i = 2.2, c = '#ffe2c4'}) => {
  const s = SUBJ[n]; if (!s) return null;
  const d = new THREE.Vector3(cam.x - s.x, 0, cam.z - s.z); if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
  d.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.75);
  return <pointLight position={[s.x + d.x * 1.0, s.y + 0.45, s.z + d.z * 1.0]} intensity={i} distance={3.0} decay={1.8} color={c} />;
};

export const SetBefore: React.FC<P> = ({f, cam}) => {
  const t = f / 30;
  const n = shotAt(f).name;

  if (isRoom(n)) {
    // the lamp beats: the room is lit by the boy-lamp itself
    const lampOn = isLamp(n) || n === 'flicker' || n === 'myname';
    return (<>
      <Bedroom r={{kind: 'kids', p: ROOM_P, time: '3:00', lamp: lampOn ? 0.95 : 0.45, open: 0.15, wind: 0.05, windT: t,
        night: true, noBell: true, fillC: '#8f9bbd', fillI: lampOn ? 5 : 10, nightI: lampOn ? 2.2 : 3.4, coldK: 0.9}} />
      <FaceKey n={n} cam={cam} i={lampOn ? 1.2 : 2.2} c={lampOn ? '#ffd08a' : '#ffe2c4'} />
      {lampOn && <>
        <pointLight position={[BED.kidX, 1.35, BED.z]} intensity={11} distance={6} decay={1.5} color="#ffcb84" />
        <pointLight position={[BED.kidX, 2.15, BED.z]} intensity={6} distance={7} decay={1.5} color="#ffd79a" />
      </>}
    </>);
  }

  return (<>
    <Suburb night />
    {SUBURB.lampsX.map((x) => <pointLight key={x} position={[x, 3.9, 7.3]} intensity={24} distance={16} decay={1.6} color="#ffcf88" />)}
    <pointLight position={[BED.kidX, 1.2, BED.z]} intensity={0} distance={1} color="#000000" />
    <FaceKey n={n} cam={cam} />
  </>);
};

export const SetAfter: React.FC<P> = ({f}) => {
  const t = f / 30;
  const n = shotAt(f).name;
  const people = ROBLOX(f);
  // lip sync: the kid narrates the whole film, but on the lamp beats he has no mouth left to move
  const talk = isLamp(n) ? 0 : talkAt(t);
  return (<>{people.map((c, i) => (
    <Roblox key={'c' + i + c.who} c={{...c, talk: c.who === 'kid' ? talk : c.talk}} />
  ))}</>);
};
