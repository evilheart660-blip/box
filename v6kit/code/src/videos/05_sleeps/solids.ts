// 05 solids: the suburb street set (houses, lamps, kerbs).
import {suburbSolids} from '../../engine/kits/suburb/suburb';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [...suburbSolids()];
export const LOGIC_SOLIDS: Box[] = SOLIDS.filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
