// The tarabuka (darbuka, doumbek): a goblet drum, a head stretched over the wide mouth of a clay or metal
// goblet whose narrow foot is open, struck with the hands.
//
// The head is a membrane: its modes (m, n) stand at the zeros of the Bessel functions, j_mn over j_01 times
// its first (Fletcher & Rossing, *The Physics of Musical Instruments*, 2nd ed., §3.5; the air on a head draws
// those ratios a little together, here one exponent on them: `stretch`). Under it is the goblet's air with its
// open neck: a Helmholtz resonator. Coupled to the head's (0,1) mode the pair splits, and the lower of the two is
// the drum's deep note, the doum, far under the head's own series (Rossing, *Science of Percussion Instruments*,
// 2000, ch. 2 on the darbuka and the djembe, a goblet drum of the same kind). The reference strokes
// (scripts/tarabuka-refs.ts) show it on four drums: the doum at 92–144 Hz, the head's first mode at 450–505 Hz,
// 3.3 to 5.5 times higher, and the head's next modes at 1.5, 2.1–2.3, 2.8–3.0 and 3.3–3.6 times that, the
// membrane's 1.59, 2.14 and 2.30, 2.65 and 2.92, 3.50 and 3.60.
//
// A stroke is a hand on the head for about a millisecond: where it lands sets which modes it moves (a mode's
// share is its shape there, J_m(j_mn r) at r from the centre), how long it is on the head sets how high they
// reach (the contact's spectrum falls past 1/τ), and what the hand does after it sets how long they ring (a hand
// left on the head stops them). Each stroke of a player's is these four, fitted to the recordings:
//   doum   the middle of the head with the flat fingers, let ring: the deep note
//   tek    the rim with the ring finger of the strong hand, snapped off: the head's high modes, ringing
//   ka     the rim with the other hand: as the tek, a little further in, a little duller
//   slap   the fingers flat across the head, left on it: a crack and little ring (pa)
//   snap   a finger snapped against the rim by the other's: a short bright crack
//   mute   the doum with the hand kept on the head: a thud
// and the hand's own sound on the head, a burst of noise in a band of its own. The drum keeps no pitch of its
// own: a note asks for a stroke (TARABUKA_STROKES), never a pitch.
//
// The player: `human` 1 moves where each stroke lands and how hard, by a little; 0 is the voicing itself, every
// stroke as fitted (what is fitted and judged: scripts/fit-tarabuka.ts).

import type { ExciteTrace, InstrumentCore } from './instrument.ts';
import type { KeySummary } from '../api/messages.ts';
import { BiquadChain, Limiter, Room, type Seat } from './post.ts';
import { biquadHighpass } from './filters.ts';
import type { PianoEvent } from './piano-core.ts';
import { Pump } from './pump.ts';
import { clamp, Human } from './util.ts';
import TUNING from './tarabuka-tuning.json';

export type TarabukaStroke = 'doum' | 'tek' | 'ka' | 'slap' | 'snap' | 'mute';
/** the strokes and the keys that ask for them (any other key: under 61 the doum, else the tek) */
export const TARABUKA_STROKES: readonly { id: TarabukaStroke; key: number; name: string }[] = [
  { id: 'mute', key: 59, name: 'mute' },
  { id: 'doum', key: 60, name: 'doum' },
  { id: 'tek', key: 62, name: 'tek' },
  { id: 'ka', key: 64, name: 'ka' },
  { id: 'slap', key: 65, name: 'slap' },
  { id: 'snap', key: 67, name: 'snap' },
];
export const tarabukaStrokeOf = (midi: number): TarabukaStroke => TARABUKA_STROKES.find((s) => s.key === Math.round(midi))?.id ?? (midi < 61 ? 'doum' : 'tek');

/** a stroke's voicing */
export interface StrokeVoice {
  /** where the hand lands: 0 the centre … 1 the rim */
  r: number;
  /** how long it is on the head (ms) at velocity 100 */
  tau: number;
  /** the doum's level (dB, re a centre stroke's doum at velocity 100) */
  doum: number;
  /** the head's modes' level (dB, the same reference), before each is weighed by its shape where the hand lands */
  head: number;
  /** what the hand left on the head takes from the head's modes (dB/s) and the share of it the doum loses */
  damp: number;
  doumDamp: number;
  /** the hand's own sound: its level (dB), the band's centre (Hz) and Q, how long it lasts (ms) */
  noise: number;
  noiseF: number;
  noiseQ: number;
  noiseT: number;
}

export interface TarabukaVoice {
  /** the head's ratios: (j_mn / j_01) to this power */
  stretch: number;
  /** the head's first mode's decay (dB/s) and how the others' go with frequency (rate ∝ (f/f01)^slope) */
  decay: number;
  slope: number;
  /** the doum's decay (dB/s) */
  doumDecay: number;
  /** the modes with nodal diameters (m ≥ 1) radiate less: dB per diameter */
  rad: number;
  /** the head's level per unit of velocity's dB (a harder stroke is brighter: the contact is shorter) */
  tauVel: number;
  gainDb: number;
  hp: number;
  strokes: Record<TarabukaStroke, StrokeVoice>;
}

export const TARABUKA_VOICE: TarabukaVoice = TUNING as TarabukaVoice;

export interface TarabukaParams {
  /** the doum (Hz) and the head's first mode (Hz): the drum. Defaults: the middle of the four recorded */
  doum: number;
  head: number;
  /** semitones, both together (the head tightened or slackened) */
  tune: number;
  /** the player's hands: 0 the voicing itself … 1 a player's */
  human: number;
  room: number;
  volume: number;
  seat?: Seat | null;
  /** fitting only (scripts/fit-tarabuka.ts) */
  voice?: Partial<TarabukaVoice>;
}

/** the membrane's modes: (m, n, j_mn) (Abramowitz & Stegun, Table 9.5) */
const MODES: readonly [number, number, number][] = [
  [0, 1, 2.4048], [1, 1, 3.8317], [2, 1, 5.1356], [0, 2, 5.5201], [3, 1, 6.3802], [1, 2, 7.0156], [4, 1, 7.5883],
  [2, 2, 8.4172], [0, 3, 8.6537], [5, 1, 8.7715], [3, 2, 9.761], [6, 1, 9.9361], [1, 3, 10.1735], [4, 2, 11.0647],
  [7, 1, 11.0864], [2, 3, 11.6198], [0, 4, 11.7915], [8, 1, 12.2251], [5, 2, 12.3386], [3, 3, 13.0152], [1, 4, 13.3237],
  [9, 1, 13.3543], [6, 2, 13.5893], [4, 3, 14.3725], [10, 1, 14.4755], [2, 4, 14.796], [7, 2, 14.8213], [0, 5, 14.9309],
];
const NM = MODES.length;
/** the doum's resonator is index NM; the hand's noise band NM + 1 */
const ND = NM;
const NR = NM + 2;
const QUIET = 1e-7;
const TRACE = 4096;

/** J_m(x) by its integral (Bessel's), 48 points: enough to 1e-6 for the arguments here; nothing is allocated */
function besselJ(m: number, x: number): number {
  const N = 48;
  let s = 0;
  for (let k = 0; k <= N; k++) {
    const t = (Math.PI * k) / N;
    s += (k === 0 || k === N ? 0.5 : 1) * Math.cos(m * t - x * Math.sin(t));
  }
  return s / N;
}

export class TarabukaCore implements InstrumentCore {
  readonly id = 'tarabuka' as const;
  readonly fs: number;
  frame = 0;
  sustain = 0;
  soft = 0;
  maxVoices = 1;
  sympatheticAllowed = false;
  params: TarabukaParams;
  private dry: boolean;
  private V: TarabukaVoice;
  private queue: { frame: number; ev: PianoEvent }[] = [];
  private hum: Human;
  private y1 = new Float64Array(NR);
  private y2 = new Float64Array(NR);
  private c1 = new Float64Array(NR);
  private c2 = new Float64Array(NR);
  /** the hand left on the head now (dB/s) and its share on the doum */
  private damp = 0;
  private doumDamp = 0;
  /** the hand's noise still to come: samples, level now, its fall per sample */
  private nLeft = 0;
  private nAmp = 0;
  private nFall = 1;
  private nGain = 1;
  private last: TarabukaStroke = 'doum';
  private struckAt = -1;
  private vel = 0;
  private level = 0;
  private peak = 0;
  private eq = new BiquadChain();
  private room: Room;
  private limiter: Limiter;
  private pump = new Pump(64);
  private oL = new Float64Array(64);
  private oR = new Float64Array(64);
  private gain = 1;
  private tr = new Float32Array(TRACE);
  private trN = 0;
  private modeFreqs = new Float64Array(16);

  constructor(opts: { sampleRate: number; params?: Partial<TarabukaParams>; dry?: boolean; player?: number }) {
    this.fs = opts.sampleRate;
    this.dry = !!opts.dry;
    this.params = { doum: 118, head: 470, tune: 0, human: 1, room: 0.25, volume: 1, ...opts.params };
    this.V = { ...TARABUKA_VOICE, ...opts.params?.voice };
    this.hum = new Human(1471, opts.player);
    this.room = new Room(this.fs);
    this.limiter = new Limiter(this.fs);
    this.voiced();
  }

  private get human(): number {
    return clamp(Number(this.params.human) || 0, 0, 1);
  }

  private voiced(): void {
    this.eq.set([biquadHighpass(Math.min(0.4 * this.fs, this.V.hp), 0.7, this.fs)]);
    this.room.configure(this.params.room, this.params.seat);
    this.gain = Math.pow(10, this.V.gainDb / 20) * this.params.volume;
    this.coeffs();
  }

  /** the mode's frequency (Hz; 0: above what the rate can hold) */
  private freq(k: number): number {
    const t = Math.pow(2, (Number(this.params.tune) || 0) / 12);
    const f = k === ND ? this.params.doum * t : this.params.head * t * Math.pow(MODES[k][2] / MODES[0][2], this.V.stretch);
    return f < Math.min(0.45 * this.fs, 18000) ? f : 0;
  }

  /** every resonator's coefficients for the hand on the head now (nothing is allocated) */
  private coeffs(): void {
    const fs = this.fs;
    const V = this.V;
    const f01 = this.freq(0) || 1;
    for (let k = 0; k <= ND; k++) {
      const f = this.freq(k);
      if (!f) {
        this.c1[k] = this.c2[k] = 0;
        continue;
      }
      const rate = k === ND ? V.doumDecay + this.doumDamp * this.damp : V.decay * Math.pow(f / f01, V.slope) + this.damp;
      const r = Math.pow(10, -rate / (20 * fs));
      this.c1[k] = 2 * r * Math.cos((2 * Math.PI * f) / fs);
      this.c2[k] = r * r;
      if (k === ND || k < 15) this.modeFreqs[k === ND ? 0 : k + 1] = f;
    }
  }

  /** the hand's band: a resonator rung by the noise (its Q, at its centre) */
  private noiseBand(f: number, q: number): void {
    const fs = this.fs;
    const fc = Math.min(0.42 * fs, Math.max(60, f));
    const r = Math.exp((-Math.PI * fc) / (Math.max(0.3, q) * fs));
    this.c1[ND + 1] = 2 * r * Math.cos((2 * Math.PI * fc) / fs);
    this.c2[ND + 1] = r * r;
    // (the band's gain at its centre given back, and its width: `noise` dB is the band's RMS against a mode's
    // at the same dB, whatever its Q and the rate. Evenly spread samples of ±A have an RMS of A/√3, and a
    // two-pole band B = fc/Q wide passes πB/fs of their power)
    const B = fc / Math.max(0.3, q);
    this.nGain = (1 - r) * Math.sqrt(1 + r * r - 2 * r * Math.cos((4 * Math.PI * fc) / fs)) * Math.sqrt(1.5 * fs / (Math.PI * B));
  }

  /** a stroke: each mode set going from nothing (a sine from now) on top of what it was doing */
  private strike(id: TarabukaStroke, velocity: number): void {
    const V = this.V;
    const S = V.strokes[id];
    const fs = this.fs;
    const H = this.human;
    const hum = this.hum;
    // the hand that lands takes the last one's place on the head
    this.damp = Math.max(0, S.damp);
    this.doumDamp = clamp(S.doumDamp, 0, 1);
    this.coeffs();
    const vdb = 20 * Math.log10(clamp(velocity, 1, 127) / 100);
    const r = clamp(S.r + 0.03 * H * hum.near(), 0, 0.98);
    const tau = 0.001 * S.tau * Math.pow(10, (-V.tauVel * vdb) / 20) * (1 + 0.08 * H * hum.near());
    const hard = vdb + 1 * H * hum.near();
    for (let k = 0; k <= ND; k++) {
      if (this.c2[k] === 0) continue;
      const f = this.freq(k);
      let a: number;
      if (k === ND) a = Math.pow(10, (S.doum + hard) / 20);
      else {
        const [m, , j] = MODES[k];
        const shape = besselJ(m, j * r);
        // (the contact's spectrum: a half-sine pulse τ long, flat under 1/τ and falling as f⁻² past it)
        const x = f * tau;
        const contact = 1 / (1 + x * x * x * x) ** 0.5;
        a = Math.pow(10, (S.head + hard + V.rad * m) / 20) * shape * contact;
      }
      const w = (2 * Math.PI * f) / fs;
      const rr = Math.sqrt(this.c2[k]) || 1;
      this.y1[k] -= (a * Math.sin(w)) / rr;
      this.y2[k] -= (a * Math.sin(2 * w)) / (rr * rr);
    }
    // the hand's own sound
    this.noiseBand(S.noiseF, S.noiseQ);
    this.nLeft = Math.max(1, Math.round(0.001 * S.noiseT * fs));
    this.nAmp = Math.pow(10, (S.noise + hard) / 20) * this.nGain;
    this.nFall = Math.pow(10, -60 / (20 * Math.max(1, 0.001 * S.noiseT * fs)));
    this.last = id;
    this.struckAt = this.frame;
    this.vel = velocity;
    this.peak = 0;
    this.trN = 0;
  }

  schedule(ev: unknown, frame?: number): void {
    const f = frame === undefined ? this.frame : Math.max(this.frame, Math.floor(frame));
    if ((ev as { type?: string }).type === 'foresee') return;
    const q = this.queue;
    let i = q.length;
    while (i > 0 && q[i - 1].frame > f) i--;
    q.splice(i, 0, { frame: f, ev: ev as PianoEvent });
  }

  private apply(ev: PianoEvent): void {
    switch (ev.type) {
      case 'noteOn':
        if (ev.velocity > 0) this.strike(tarabukaStrokeOf(ev.midi), ev.velocity);
        break;
      case 'allNotesOff':
        // the hand flat on the head: everything stops within a few tens of milliseconds, without a click
        this.damp = 400;
        this.doumDamp = 1;
        this.coeffs();
        break;
      default:
        // (a key let go changes nothing: a stroke is its hand's, as struck)
        break;
    }
  }

  setParams(p: Record<string, unknown>): void {
    const old = this.params;
    this.params = { ...old, ...(p as Partial<TarabukaParams>) };
    if (this.params.voice !== old.voice) this.V = { ...TARABUKA_VOICE, ...this.params.voice };
    this.voiced();
  }

  sounding(): number[] {
    return this.struckAt >= 0 && this.level > 2e-4 && this.level > 0.05 * this.peak ? [TARABUKA_STROKES.find((s) => s.id === this.last)!.key] : [];
  }

  allSoundOff(): void {
    this.queue.length = 0;
    this.y1.fill(0);
    this.y2.fill(0);
    this.nLeft = 0;
    this.damp = this.doumDamp = 0;
    this.coeffs();
    this.struckAt = -1;
    this.level = this.peak = 0;
    this.room.reset();
    this.eq.reset();
    this.limiter.reset();
  }

  get activeVoiceCount(): number {
    return this.struckAt >= 0 ? 1 : 0;
  }
  get activeSympatheticCount(): number {
    return 0;
  }
  get modeFrequencies(): Float64Array {
    return this.modeFreqs;
  }

  process(outL: Float32Array | Float64Array, outR: Float32Array | Float64Array, frames: number): void {
    this.pump.pull(outL, outR, frames, (L, R) => {
      const q = this.queue;
      while (q.length && q[0].frame <= this.frame) this.apply(q.shift()!.ev);
      let n = 64;
      if (q.length) n = Math.max(1, Math.min(n, q[0].frame - this.frame));
      this.render(n);
      for (let t = 0; t < n; t++) {
        L[t] = this.oL[t];
        R[t] = this.oR[t];
      }
      return n;
    });
  }

  private render(n: number): void {
    const oL = this.oL;
    const oR = this.oR;
    for (let t = 0; t < n; t++) oL[t] = 0;
    let alive = 0;
    for (let k = 0; k <= ND; k++) {
      let u1 = this.y1[k];
      let u2 = this.y2[k];
      if (u1 === 0 && u2 === 0) continue;
      const a1 = this.c1[k];
      const a2 = this.c2[k];
      for (let t = 0; t < n; t++) {
        const u = a1 * u1 - a2 * u2;
        u2 = u1;
        u1 = u;
        oL[t] += u;
      }
      if (Math.abs(u1) + Math.abs(u2) < QUIET) u1 = u2 = 0;
      else alive = 1;
      this.y1[k] = u1;
      this.y2[k] = u2;
    }
    // the hand's noise, through its band
    const b = ND + 1;
    if (this.nLeft > 0 || this.y1[b] !== 0 || this.y2[b] !== 0) {
      let u1 = this.y1[b];
      let u2 = this.y2[b];
      const a1 = this.c1[b];
      const a2 = this.c2[b];
      for (let t = 0; t < n; t++) {
        let x = 0;
        if (this.nLeft > 0) {
          x = this.nAmp * this.hum.even();
          this.nAmp *= this.nFall;
          this.nLeft--;
        }
        const u = a1 * u1 - a2 * u2 + x;
        u2 = u1;
        u1 = u;
        oL[t] += u;
      }
      if (this.nLeft <= 0 && Math.abs(u1) + Math.abs(u2) < QUIET) u1 = u2 = 0;
      else alive = 1;
      this.y1[b] = u1;
      this.y2[b] = u2;
    }
    let pk = 0;
    const g = this.gain;
    for (let t = 0; t < n; t++) {
      const s = oL[t] * g;
      oL[t] = oR[t] = s;
      const a = s < 0 ? -s : s;
      if (a > pk) pk = a;
    }
    if (this.trN < TRACE) for (let t = 0; t < n && this.trN < TRACE; t++) this.tr[this.trN++] = oL[t];
    this.level = Math.max(pk, this.level * Math.exp(-n / this.fs / 0.05));
    if (this.level > this.peak) this.peak = this.level;
    if (!alive && this.struckAt >= 0) {
      this.struckAt = -1;
      this.level = 0;
    }
    this.eq.process(oL, oR, n);
    if (!this.dry) {
      this.room.process(oL, oR, n, 1, this.params.room * 0.7);
      this.limiter.process(oL, oR, n);
    }
    this.frame += n;
  }

  keySummary(): KeySummary[] {
    return TARABUKA_STROKES.map((s) => ({ midi: s.key, f1: this.freq(s.id === 'doum' || s.id === 'mute' ? ND : 0), B: 0, nStrings: 1, lengthM: 0, hasDamper: false, preparation: s.name }) as KeySummary);
  }

  getVisual(): object {
    const modes = new Float32Array(16);
    for (let k = 0; k <= ND; k++) {
      if (k >= 15 && k !== ND) continue;
      const c = 0.5 * this.c1[k];
      const r2 = Math.max(this.c2[k], 1e-12);
      const cw = c / Math.sqrt(r2);
      modes[k === ND ? 0 : k + 1] = Math.sqrt(Math.max(0, (this.y1[k] ** 2 + r2 * this.y2[k] ** 2 - 2 * c * this.y1[k] * this.y2[k]) / Math.max(1e-9, 1 - cw * cw)));
    }
    const excite: ExciteTrace = {
      title: 'Head',
      unit: '',
      rate: this.fs,
      trace: this.tr.slice(0, Math.max(16, Math.min(this.trN, TRACE))),
      caption: 'The drum’s sound since the hand left the head.',
      meta: `${this.last} · doum ${this.freq(ND).toFixed(0)} Hz · head ${this.freq(0).toFixed(0)} Hz`,
    };
    return {
      frame: this.frame,
      voices: this.activeVoiceCount,
      sympathetic: 0,
      focus: null,
      strike: null,
      excite,
      modes,
      tarabuka: { last: this.last, ago: this.struckAt < 0 ? -1 : (this.frame - this.struckAt) / this.fs, vel: this.vel, level: this.level },
      sustain: 0,
      soft: 0,
      gainReduction: this.dry ? 1 : this.limiter.reduction,
    };
  }
}

