// The gadulka (гъдулка): the Bulgarian bowed fiddle, held upright on the knee or hung from the belt. It runs on
// the bowed strings' core (bowed.ts: waveguide strings, the bow's stick–slip friction, a modal body behind one
// bridge), with what makes it a gadulka rather than a small violin:
//
// * Three melody strings over a short neck with no fingerboard, tuned A3 E4 A4 (the Thracian tuning: a–e′–a′;
//   general accounts, e.g. Rice, Music in Bulgaria, 2004; to confirm against an organological source). The
//   melody is played mostly on the top string; the others sound as drones.
// * The strings are stopped by the side of the fingernail touching them in the air, not pressed onto a
//   fingerboard: the stopped end is soft and lossy (design.stopLoss), and the note is a little breathier and
//   dies faster than a violin's stopped note.
// * Under the melody strings, some ten thin metal sympathetic strings pass through the bridge and are tuned to
//   the scale (StringDef.sym): never bowed, they ring from the bridge, the gadulka's halo.
// * A small pear-shaped body carved from one piece, with small sound holes. Its air resonance sits high: the
//   Cretan lyra's, a close relative of the same shape, was measured at 336 Hz (Papadakis et al., Vibration 6:945,
//   2023, CC BY), and the Karadeniz kemençe's top resonates near 340 and 900 Hz (Oktav, Acoustics Australia 2024).
//   Below that air mode the body radiates a note's fundamental weakly: in the open recordings of the kemençe and
//   the lyra (docs/TIMBRE-GAP.md, scripts/fit-gadulka.ts) the notes under about 330 Hz have their fundamental
//   14–31 dB under the strongest harmonic, the notes over it their fundamental strongest and the rest falling fast.
//
// No open recording of a gadulka itself was found (docs/REFERENCES.md): its body (design.body) is fitted to the
// harmonic profiles of the kemençe (ajaysm, Freesound, CC BY 4.0) and the Cretan lyra (Wikimedia Commons, CC BY
// 3.0), its nearest relatives with open recordings, read in the browser and never saved.

import type { BowedDesign } from './bowed.ts';

export const GADULKA_LO = 57;
export const GADULKA_HI = 84;

/** the sympathetic strings: ten, a chromatic run from B4 to G♯5 over the top string's A4 (players tune them to the
 *  piece's scale; a chromatic set answers any scale a little, none of it loudly). None at A4 itself: one in unison
 *  with the open top string pinned the bridge there with it, and the bowed A4 lost 5.6 dB */
const SYMPATHETIC = [71, 72, 73, 74, 75, 76, 77, 78, 79, 80];

export const GADULKA: BowedDesign = {
  id: 'gadulka',
  label: 'Gadulka',
  // (a gadulka's sounding length, nut to bridge, is about 30 cm on the instruments described; to confirm)
  L: 0.3,
  strings: [
    { name: 'A3', open: 57, T: 32 },
    { name: 'E4', open: 64, T: 36 },
    { name: 'A4', open: 69, T: 44 },
    ...SYMPATHETIC.map((open, i) => ({ name: `sym ${i + 1}`, open, T: 14 + i, sym: true })),
  ],
  // metal strings ring longer than gut; a nail's stop takes much of it (stopLoss)
  t60: [10, 1.2],
  stopLoss: [0.32, 0.4],
  // A0 (the air in the body, through its holes), then the top's first modes (the kemençe's 340, 700 and 900 Hz).
  // Damped 3.5× a violin's: with a violin's loss factors a note on a mode stood 10 dB over its neighbours (F5 on
  // the 700 Hz mode) and a note between two 10–17 dB under (C♯5, G5), the step between neighbouring notes up to
  // 17.7 dB (median 4.0); at 3.5×, 2.0 and 8 (scripts/survey-gadulka.ts). A body carved from one thick piece of wood,
  // the kemençe's and the lyra's measured 550–650 kg/m³ (Papadakis et al. 2023), is a lossier plate than a violin's
  // arched spruce; their recordings show no note standing out.
  signature: [
    { f: 336, eta: 0.28, m: 0.3, rad: 0.5 },
    { f: 520, eta: 0.12, m: 0.35, rad: 0.4 },
    { f: 700, eta: 0.105, m: 0.28, rad: 0.9 },
    { f: 900, eta: 0.105, m: 0.3, rad: 1.0 },
    { f: 610, eta: 0.12, m: 1.0, rad: 0.4 },
  ],
  stat: { fLo: 1000, fHi: 5500, spacing: 55, mass: 0.35, eta: 0.12 },
  bridgeY: 0.02,
  eq: [
    [2600, 0, 1.4],
    [180, 0, 0.8],
  ],
  bowSpeed: [0.05, 0.4],
  // a gadulka's bow is short and arched: about half a metre of hair
  bowLength: 0.5,
  hf: [0.00493, 900],
  forceDyn: [1, 1],
  betaDyn: [1.25, 0.6],
  // its level beside the violin it replaces, as played (through the room and limiter, human 1; LUFS): over a scale
  // D4–A5 at 140 it was within 0.6 dB of the violin at velocity 64, 80 and 100, on the harvest song's held A4 and G4
  // (abcmidi) 4.3–4.5 dB under it (the open A4 is the compass's quiet note); +2 dB takes the difference halfway
  outputGain: 176,
  // little vibrato: a gadulka's line moves by ornaments, its pitch by the nail
  defaults: { bowPosition: 0.1, bowPressure: 0.32, vibrato: 6, bodyDamping: 1, room: 0.3, volume: 1, sympathetic: true },
  seed: 31,
  // the idle strings coupled loosely (bowed.ts design.idleCoupling: the viola's tails at 0.2; the sympathetic
  // strings here are what is meant to ring on)
  idleCoupling: 0.3,
  // the hair's ribbon and a rate-invariant string (as the cello's). The friction's noise (bowed.ts design.rosinNoise)
  // stands here for more than rosin: the nail's rough, lossy stop and the breathier sound the recordings have.
  // Their harmonic-to-noise ratio is 15.8 and 20.8 dB (the kemençe), 11.8 (the lyra), the violin's 19–24; a scale
  // played on the model at 0.3 read 24.2 dB (the abcmidi page's analyze.js `sustained`, the same
  // reading the references had). Its brightness does not move with it (over 4 kHz −30.3 dB; the references −26
  // to −32). 1.0 reads 20.8 dB, the kemençe's cleaner recording; it is also where every note of the compass is
  // on its pitch at every rate and dynamic (scripts/survey-gadulka.ts: 0 of 336 off by 15 ¢). Less noise (0.6) left
  // B5 and G5 settling into a doubled period, more (1.5: 18.1 dB) set the top notes at ff 12–15 ¢ flat
  bowWidth: 0.008,
  rateInvariant: true,
  rosinNoise: 1.0,
  wander: { vibRate: 0.06, vibDepth: 0.2, speed: 0.03, force: 0.04, tau: 0.3 },
  // the radiated envelope and the corner's rounding, fitted (scripts/fit-gadulka.ts --iters 800 --seed 2) to 17
  // notes of the kemençe and the lyra, h1…h12, every third held out: 8.07 → 7.01 dB on the fitted notes, 7.39 →
  // 6.51 on the held-out ones (the violin stand-in on the same notes: 13.9 and 16.3; the two recordings stand
  // 6.4 dB apart where they play the same note). No band is on its bound; the 200 Hz band, under the compass, is
  // within 2 dB of it (−24): it keeps the low notes' fundamentals 20–30 dB under their harmonics, as recorded. The
  // 400 Hz and 6.4 kHz bands stand 6 dB off their neighbours' mean, the fit's limit.
  body: {
    bands: [
      [200, -22.12],
      [283, -8.19],
      [400, 3.93],
      [566, 3.83],
      [800, 1.68],
      [1131, -2.55],
      [1600, -4.15],
      [2263, -12.22],
      [3200, -8.69],
      [4525, -10.23],
      [6400, -15.86],
      [9051, -9.27],
    ],
    q: 1.642,
    corner: [2.733, 0.801],
  },
};
