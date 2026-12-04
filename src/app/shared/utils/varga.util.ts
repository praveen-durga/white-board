// Varga (divisional chart) sign mapping, ported from bhachakram-lite's varga.util.ts.
// D2/D3/D4/D7/D9/D10/D12/D16/D20/D24/D30/D40/D45/D60 follow BPHS Ch.6; D5/D6/D8/D11/D27 and the
// alternate Hora/Drekkana schemes are best-effort from secondary sources (see bhachakram-lite for notes).
import { D1Chart } from '../services';

export type VargaOption = {
  key: string;
  label: string;
  calculateRasi: (longitude: number) => number;
};

function toRasiAndDegree(longitude: number): { rasi: number; degreeInRasi: number } {
  return { rasi: Math.floor(longitude / 30), degreeInRasi: longitude % 30 };
}

function isOddRasi(rasi: number): boolean {
  return rasi % 2 === 0; // rasi 0 = Aries = 1st sign = odd
}

// 0 = movable (chara), 1 = fixed (sthira), 2 = dual (dwiswabhava).
function modality(rasi: number): number {
  return rasi % 3;
}

// D2 (Hora), BPHS: odd signs 0-15° -> Sun's hora (Leo), 15-30° -> Moon's
// hora (Cancer); even signs are the reverse. Relocated here from
// shadbala.util.ts since the Vargas route needs it too.
export function calculateD2Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const isFirstHalf = degreeInRasi < 15;
  const sunHora = isOddRasi(rasi) === isFirstHalf;
  return sunHora ? 4 : 3; // Leo or Cancer
}

// D2 Uma-Shambhu Hora (P.V.R. Narasimha Rao's re-interpreted Parasara Hora, JHora's default): two zodiac cycles
// from Aries laid over the 24 half-signs, in order for odd signs and reversed for even signs.
export function calculateD2UmaShambhuRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const half = degreeInRasi < 15 ? 0 : 1;
  const base = (rasi % 6) * 2;
  return isOddRasi(rasi) ? base + half : base + 1 - half;
}

// D2 Kashinatha Hora - not BPHS, an alternate Hora scheme named after Pt.
// Kashinath Rath (per Jagannatha Hora software's own attribution - NOT a
// place-name/Varanasi scheme despite the similar-sounding name, and not a
// D3/Drekkana variant either, both worth flagging since the request that
// prompted this assumed otherwise). Day signs (Leo/Virgo/Libra/Scorpio/
// Aquarius/Pisces) vs night signs (the rest): 1st half of a sign stays in
// that sign, 2nd half switches to the OTHER sign owned by the same ruler
// (each of Mars/Venus/Mercury/Jupiter/Saturn owns one day + one night sign).
// Sun and Moon each own only one sign (Leo/Cancer), so by the same
// alternation pattern every other sign follows, they pair with each other -
// this closes the pattern cleanly (verified: the resulting 12-sign table is
// fully self-consistent, every sign's 2nd-half destination is symmetric
// with that destination sign's own 1st-half), but the source only gives the
// rule in prose, not this literal 12-row table, so it's flagged best-effort.
const KASHINATHA_HORA_PAIR = [7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9, 8];

export function calculateD2KashinathaRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  return degreeInRasi < 15 ? rasi : KASHINATHA_HORA_PAIR[rasi];
}

// D3 (Drekkana), BPHS v.7-8: each 10° third of a sign maps to that sign, the
// 5th-from-it, or the 9th-from-it.
export function calculateD3Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const third = Math.floor(degreeInRasi / 10);
  return (rasi + third * 4) % 12;
}

// D3 Jagannatha Drekkana - not BPHS. A named alternate Drekkana used by some
// software, distinct from Parashari above. Best-effort: the starting sign is
// a directly-quoted rule ("movable sign starts from itself, fixed from the
// 9th, dual from the 5th"), confirmed to always resolve to the movable
// member of the rasi's own triplicity - verified across several
// modality/element combinations. The +4 trine step between the 3 divisions
// (same as Parashari's own stepping) is inferred by analogy, not directly
// confirmed, since no source gave the full division-by-division rule.
const TRIPLICITY_MOVABLE_SIGN = [0, 9, 6, 3]; // fire->Ar, earth->Cp, air->Li, water->Cn

export function calculateD3JagannathRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const third = Math.floor(degreeInRasi / 10);
  const start = TRIPLICITY_MOVABLE_SIGN[rasi % 4];
  return (start + third * 4) % 12;
}

// D3 Somanatha Drekkana - not BPHS. The lowest-confidence formula in this
// file: sources describe it only as "similar to Parivritti Drekkana but
// with odd signs in normal order and even signs reversed," with no
// worked example found to verify against. Best-effort reading: odd Rasi
// steps forward to adjacent signs (rasi, rasi+1, rasi+2), even Rasi steps
// backward (rasi, rasi-1, rasi-2). Flag this one for review before relying
// on it - it's a reconstruction from a vague paraphrase, not a quoted rule.
export function calculateD3SomanathRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const third = Math.floor(degreeInRasi / 10);
  return isOddRasi(rasi) ? (rasi + third) % 12 : (rasi - third + 12) % 12;
}

// D4 (Chaturthamsa), BPHS v.9: the 4 quarters of a sign map to its 4 kendras
// (1st/4th/7th/10th from it).
export function calculateD4Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const quarter = Math.floor(degreeInRasi / 7.5);
  return (rasi + quarter * 3) % 12;
}

// D5 (Panchamsa) - not in BPHS. Best-effort: a fixed, non-arithmetic
// odd/even lookup (confirmed identical across 2 independent secondary
// sources), not a formula.
const D5_ODD_RASIS = [0, 10, 8, 2, 6]; // Ar, Aq, Sg, Ge, Li
const D5_EVEN_RASIS = [1, 5, 11, 9, 7]; // Ta, Vi, Pi, Cp, Sc

export function calculateD5Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const part = Math.floor(degreeInRasi / 6);
  return isOddRasi(rasi) ? D5_ODD_RASIS[part] : D5_EVEN_RASIS[part];
}

// D6 (Shashthamsa) - not in BPHS. Best-effort (2 independent sources agree,
// matches a worked example): odd Rasi starts from Aries, even from Libra.
export function calculateD6Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const part = Math.floor(degreeInRasi / 5);
  const start = isOddRasi(rasi) ? 0 : 6;
  return (start + part) % 12;
}

// D7 (Saptamsa), BPHS v.10-11: odd Rasi starts from itself, even Rasi from
// the 7th thereof.
export function calculateD7Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / (30 / 7));
  const start = isOddRasi(rasi) ? rasi : (rasi + 6) % 12;
  return (start + division) % 12;
}

// D8 (Ashtamsa) - not in BPHS. Best-effort (2 independent sources agree on
// this exact, non-obvious triad - fixed uses Sagittarius and dual uses Leo,
// the reverse of D16/D45's fixed=Leo/dual=Sagittarius pattern).
export function calculateD8Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 3.75);
  const mod = modality(rasi);
  const start = mod === 0 ? 0 : mod === 1 ? 8 : 4; // movable=Aries, fixed=Sagittarius, dual=Leo
  return (start + division) % 12;
}

// D10 (Dasamsa), BPHS v.13-14: odd Rasi starts from itself, even Rasi from
// the 9th thereof.
export function calculateD10Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 3);
  const start = isOddRasi(rasi) ? rasi : (rasi + 8) % 12;
  return (start + division) % 12;
}

// D11 (Rudramsa/Ekadasamsa) - not in BPHS. Best-effort, but algorithmic and
// verified against a worked example: count the Rasi's position from Aries
// (zodiacally), then count that same number of signs from Aries going
// backward (anti-zodiacally) - that's the starting Rasi for the 11 parts.
// (e.g. Gemini is 3rd from Aries; 3rd from Aries counting backward is
// Aquarius - confirmed this reproduces that exact example.)
export function calculateD11Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / (30 / 11));
  const start = (12 - rasi) % 12;
  return (start + division) % 12;
}

// D12 (Dwadasamsa), BPHS v.15: 12 divisions of 2°30' each, starting from the
// sign itself.
export function calculateD12Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 2.5);
  return (rasi + division) % 12;
}

// D16 (Shodasamsa), BPHS v.16: starting Rasi depends on modality - Aries for
// movable, Leo for fixed, Sagittarius for dual.
export function calculateD16Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 1.875);
  const mod = modality(rasi);
  const start = mod === 0 ? 0 : mod === 1 ? 4 : 8;
  return (start + division) % 12;
}

// D20 (Vimsamsa), BPHS: movable signs start from Aries, fixed from Sagittarius, dual from Leo.
export function calculateD20Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 1.5);
  const mod = modality(rasi);
  const start = mod === 0 ? 0 : mod === 1 ? 8 : 4;
  return (start + division) % 12;
}

// D24 (Chaturvimsamsa), BPHS v.22-23: odd Rasi starts from Leo, even Rasi
// from Cancer.
export function calculateD24Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 1.25);
  const start = isOddRasi(rasi) ? 4 : 3;
  return (start + division) % 12;
}

// D27 (Saptavimsamsa/Bhamsa) - BPHS v.24-26 names this varga but its
// starting-Rasi rule reads ambiguously in translation. Best-effort instead,
// from 2 independent sources agreeing on a full element-based scheme: fire
// signs start from Aries, earthy from Cancer, airy from Libra, watery from
// Capricorn (earth/water are each other's anchor, not their own - unusual
// but consistently reported both times it was found).
const D27_ELEMENT_START = [0, 3, 6, 9]; // fire, earth, air, water

export function calculateD27Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / (30 / 27));
  const start = D27_ELEMENT_START[rasi % 4];
  return (start + division) % 12;
}

// D30 (Trimsamsa), BPHS v.27-28: unequal divisions ruled by
// Mars/Saturn/Jupiter/Mercury/Venus for odd signs, reversed order for even
// signs.
export function calculateD30Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);

  const oddBoundaries: [number, number][] = [
    [5, 0], // Mars 0-5 -> Aries
    [10, 10], // Saturn 5-10 -> Aquarius
    [18, 8], // Jupiter 10-18 -> Sagittarius
    [25, 2], // Mercury 18-25 -> Gemini
    [30, 6], // Venus 25-30 -> Libra
  ];
  const evenBoundaries: [number, number][] = [
    [5, 1], // Venus 0-5 -> Taurus
    [12, 5], // Mercury 5-12 -> Virgo
    [20, 11], // Jupiter 12-20 -> Pisces
    [25, 9], // Saturn 20-25 -> Capricorn
    [30, 7], // Mars 25-30 -> Scorpio
  ];

  const boundaries = isOddRasi(rasi) ? oddBoundaries : evenBoundaries;
  for (const [upTo, targetRasi] of boundaries) {
    if (degreeInRasi < upTo) {
      return targetRasi;
    }
  }
  return boundaries[boundaries.length - 1][1];
}

// D40 (Khavedamsa), BPHS: odd signs start from Aries, even signs from Libra.
export function calculateD40Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 0.75);
  const start = isOddRasi(rasi) ? 0 : 6;
  return (start + division) % 12;
}

// D45 (Akshavedamsa), BPHS v.31-32: starting Rasi depends on modality, same
// Aries/Leo/Sagittarius pattern as D16.
export function calculateD45Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / (2 / 3));
  const mod = modality(rasi);
  const start = mod === 0 ? 0 : mod === 1 ? 4 : 8;
  return (start + division) % 12;
}

// D60 (Shashtiamsa), BPHS v.33-41: the 60 divisions cycle continuously
// forward through all 12 signs starting from the sign itself.
export function calculateD60Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / 0.5);
  return (rasi + division) % 12;
}

// D9 (Navamsa), BPHS: movable signs start from themselves, fixed from the 9th, dual from the 5th.
export function calculateD9Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const navamsaIndex = Math.floor(degreeInRasi / (30 / 9));
  const mod = modality(rasi);
  const startRasi = mod === 0 ? rasi : mod === 1 ? (rasi + 8) % 12 : (rasi + 4) % 12;
  return (startRasi + navamsaIndex) % 12;
}

export const VARGA_OPTIONS: VargaOption[] = [
  { key: 'D2', label: 'D2 - Hora', calculateRasi: calculateD2Rasi },
  { key: 'D2K', label: 'D2K - Kashinatha Hora', calculateRasi: calculateD2KashinathaRasi },
  { key: 'D2U', label: 'D2U - Uma-Shambhu Hora', calculateRasi: calculateD2UmaShambhuRasi },
  { key: 'D3', label: 'D3 - Drekkana', calculateRasi: calculateD3Rasi },
  { key: 'D3J', label: 'D3J - Jagannatha Drekkana', calculateRasi: calculateD3JagannathRasi },
  { key: 'D3S', label: 'D3S - Somanatha Drekkana', calculateRasi: calculateD3SomanathRasi },
  { key: 'D4', label: 'D4 - Chaturthamsa', calculateRasi: calculateD4Rasi },
  { key: 'D5', label: 'D5 - Panchamsa', calculateRasi: calculateD5Rasi },
  { key: 'D6', label: 'D6 - Shashthamsa', calculateRasi: calculateD6Rasi },
  { key: 'D7', label: 'D7 - Saptamsa', calculateRasi: calculateD7Rasi },
  { key: 'D8', label: 'D8 - Ashtamsa', calculateRasi: calculateD8Rasi },
  { key: 'D9', label: 'D9 - Navamsa', calculateRasi: calculateD9Rasi },
  { key: 'D10', label: 'D10 - Dasamsa', calculateRasi: calculateD10Rasi },
  { key: 'D11', label: 'D11 - Rudramsa', calculateRasi: calculateD11Rasi },
  { key: 'D12', label: 'D12 - Dwadasamsa', calculateRasi: calculateD12Rasi },
  { key: 'D16', label: 'D16 - Shodasamsa', calculateRasi: calculateD16Rasi },
  { key: 'D20', label: 'D20 - Vimsamsa', calculateRasi: calculateD20Rasi },
  { key: 'D24', label: 'D24 - Chaturvimsamsa', calculateRasi: calculateD24Rasi },
  { key: 'D27', label: 'D27 - Saptavimsamsa', calculateRasi: calculateD27Rasi },
  { key: 'D30', label: 'D30 - Trimsamsa', calculateRasi: calculateD30Rasi },
  { key: 'D40', label: 'D40 - Khavedamsa', calculateRasi: calculateD40Rasi },
  { key: 'D45', label: 'D45 - Akshavedamsa', calculateRasi: calculateD45Rasi },
  { key: 'D60', label: 'D60 - Shashtiamsa', calculateRasi: calculateD60Rasi },
];

// Every planet (and the Lagna, when its degree is known) moved into its varga sign.
export function buildVargaChart(
  d1: D1Chart,
  calculateRasi: (longitude: number) => number,
): D1Chart {
  return {
    ascendantRasi:
      d1.ascendantLongitude === undefined ? d1.ascendantRasi : calculateRasi(d1.ascendantLongitude),
    grahas: d1.grahas.map((graha) => ({ ...graha, rasi: calculateRasi(graha.longitude) })),
  };
}
