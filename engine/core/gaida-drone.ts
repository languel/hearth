// The gaida's drone (ruchilo): a long cylindrical pipe on the bag, with a single cane reed cut in its own wall,
// sounding two octaves under the chanter's tonic for as long as the bag is full. Derived from the clarinet's core
// (clarinet.ts: a cylindrical bore driven by a beating single reed, which sounds the odd harmonics low down),
// with the drone's own compass and voicing. Fitted to the drone of the Gela kaba gaida contest of 2013
// (Wikimedia Commons, CC BY 3.0; read in the browser, nothing kept): at 84.2 Hz, two octaves under the
// chanter's 334 Hz, its harmonics read as each one's median level over the whole recording (the chanter moves,
// the drone does not), leaving out those it shares with the chanter's tonic and its B (k a multiple of 4 or of
// 6): the 3rd strongest, the 1st 5 dB under it and the 2nd 15, the even harmonics coming up from the 6th
// (artifacts/folk-reeds/NOTES.md). The drone's own harmonics carry
// about 9 dB less than the whole: the chanter over it.
import { ClarinetCore, CLARINET_HUMAN, CLARINET_VOICE, type ClarinetParams, type ClarinetVoice, type PipeSpec } from './clarinet.ts';
import droneTuning from './gaida-drone-tuning.json';

/** the drone's compass: two octaves under the chanters' tonics, the kaba gaida's lowest to the dzhura gaida's */
export const DRONE_LO = 36;
export const DRONE_HI = 57;

/** The reed and the bore are held where every note of the compass speaks steadily on its own register, at every
 *  rate and from any start frame (0 of 264 off): a reed that opens wider than the clarinet's (ζ 1 against
 *  0.54–0.76: no lip on it; over 1 this core's reed goes chaotic, and near that edge multistable) at one pressure
 *  whatever the velocity (a bag), and the bore's end with its corner at 2.4 kHz. Fitted, the walls' loss (wallK)
 *  and the radiation's smooth shape (its resonances stay the clarinet's): one note, 3.6 dB a harmonic from the
 *  recording (scripts/fit-cone.ts --instrument drone; the bassoon that stood in for it: 16 dB). */
export const DRONE_VOICE: ClarinetVoice = {
  ...CLARINET_VOICE,
  zeta: 1.0,
  zetaTop: 1.0,
  gammaLo: 0.2981,
  gammaHi: 0.2981,
  gammaCurve: 1,
  cutoff: 2369,
  cutQ: 1.281,
  wall: 0.9964,
  wallK: 2.857,
  tilt: -2.019,
  hp: 146.9,
  lowG: 5.65,
  lp: 5558,
  lpQ: 1.096,
  shelfF: 6437,
  shelfG: -1.087,
};

// its level: as loud (LUFS, through the room) as the bassoon that stood in for it at velocity 58, the level the
// abcmidi pieces were balanced with (at the clarinet's gain it stood 11.2 LU under)
export const DRONE_SPEC: PipeSpec = { id: 'gaida-drone', lo: DRONE_LO, hi: DRONE_HI, voice: DRONE_VOICE, human: CLARINET_HUMAN, vibrato: 0, gain: 4.61, seed: 110 };

export class GaidaDroneCore extends ClarinetCore {
  static override tuningTable: { fs: number[]; midi: number[]; cents: number[][]; pp?: number[][]; ff?: number[][] } = droneTuning as { fs: number[]; midi: number[]; cents: number[][] };
  constructor(opts: { sampleRate: number; params?: Partial<ClarinetParams>; dry?: boolean; player?: number }) {
    super(opts, DRONE_SPEC);
  }
}
