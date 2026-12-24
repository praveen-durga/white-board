// Varga (divisional chart) sign mapping, ported from bhachakram-lite's varga.util.ts (BPHS Ch.6, Shodasavarga).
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

// D2 (Hora): odd signs 0-15° -> Sun's hora (Leo), 15-30° -> Moon's hora (Cancer); even signs the reverse.
export function calculateD2Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const sunHora = isOddRasi(rasi) === degreeInRasi < 15;
  return sunHora ? 4 : 3;
}

// D2 Uma-Shambhu Hora (as Shadbala's Saptavargaja Bala reads it): each half of a sign maps to a sign of the
// same pair, odd signs counting forward and even signs backward.
export function calculateD2UmaShambhuRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const half = degreeInRasi < 15 ? 0 : 1;
  const base = (rasi % 6) * 2;
  return isOddRasi(rasi) ? base + half : base + 1 - half;
}

// D7 (Saptamsa): odd signs count from the sign itself, even signs from the 7th.
export function calculateD7Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const division = Math.floor(degreeInRasi / (30 / 7));
  const start = isOddRasi(rasi) ? rasi : (rasi + 6) % 12;
  return (start + division) % 12;
}

// D3 (Drekkana): each 10° third maps to the sign itself, the 5th from it, or the 9th from it.
export function calculateD3Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  return (rasi + Math.floor(degreeInRasi / 10) * 4) % 12;
}

// D3 Varanasi (Parivritti): the 36 thirds run on through the zodiac from Aries, so signs of one element share
// the same three signs (fire Aries-Gemini, earth Cancer-Virgo, air Libra-Sagittarius, water Capricorn-Pisces).
export function calculateD3VaranasiRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  return (rasi * 3 + Math.floor(degreeInRasi / 10)) % 12;
}

// D3 Jagannatha: each 10° third maps to the movable, fixed, then dual sign of the sign's own trine.
export function calculateD3JagannathaRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const start = [0, 9, 6, 3][rasi % 4]; // fire Aries, earth Capricorn, air Libra, water Cancer
  return (start + Math.floor(degreeInRasi / 10) * 4) % 12;
}

// D3 Somanatha: the thirds of the odd signs run on forward from Aries, those of the even signs backward from Pisces.
export function calculateD3SomanathaRasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const count = (Math.floor(rasi / 2) * 3 + Math.floor(degreeInRasi / 10)) % 12;
  return isOddRasi(rasi) ? count : 11 - count;
}

// D4 (Chaturthamsa): the four 7°30' quarters map to the sign's kendras (1st, 4th, 7th, 10th from it).
export function calculateD4Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  return (rasi + Math.floor(degreeInRasi / 7.5) * 3) % 12;
}

// D6 (Shashthamsa): six 5° parts; odd signs start from Aries, even signs from Libra.
export function calculateD6Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const start = isOddRasi(rasi) ? 0 : 6;
  return (start + Math.floor(degreeInRasi / 5)) % 12;
}

// D8 (Ashtamsa): eight 3°45' parts; movable signs start from Aries, fixed from Sagittarius, dual from Leo.
export function calculateD8Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const start = [0, 8, 4][modality(rasi)];
  return (start + Math.floor(degreeInRasi / 3.75)) % 12;
}

// D9 (Navamsa): movable signs start from themselves, fixed from the 9th, dual from the 5th.
export function calculateD9Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const mod = modality(rasi);
  const start = mod === 0 ? rasi : mod === 1 ? (rasi + 8) % 12 : (rasi + 4) % 12;
  return (start + Math.floor(degreeInRasi / (30 / 9))) % 12;
}

// D10 (Dasamsa): odd signs start from themselves, even signs from the 9th.
export function calculateD10Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const start = isOddRasi(rasi) ? rasi : (rasi + 8) % 12;
  return (start + Math.floor(degreeInRasi / 3)) % 12;
}

// D12 (Dwadasamsa): twelve 2°30' parts counted from the sign itself.
export function calculateD12Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  return (rasi + Math.floor(degreeInRasi / 2.5)) % 12;
}

// D16 (Shodasamsa): sixteen 1°52'30" parts; movable signs start from Aries, fixed from Leo, dual from Sagittarius.
export function calculateD16Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const start = [0, 4, 8][modality(rasi)];
  return (start + Math.floor(degreeInRasi / (30 / 16))) % 12;
}

// D24 (Chaturvimsamsa): twenty-four 1°15' parts; odd signs start from Leo, even signs from Cancer.
export function calculateD24Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const start = isOddRasi(rasi) ? 4 : 3;
  return (start + Math.floor(degreeInRasi / 1.25)) % 12;
}

// D30 (Trimsamsa): unequal parts ruled by Mars, Saturn, Jupiter, Mercury and Venus, each mapped to that planet's
// odd sign in odd signs (Aries, Aquarius, Sagittarius, Gemini, Libra) and to its even sign, in reverse order, in even
// signs (Taurus, Virgo, Pisces, Capricorn, Scorpio).
const D30_ODD: [number, number][] = [
  [5, 0],
  [10, 10],
  [18, 8],
  [25, 2],
  [30, 6],
];
const D30_EVEN: [number, number][] = [
  [5, 1],
  [12, 5],
  [20, 11],
  [25, 9],
  [30, 7],
];

export function calculateD30Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  const parts = isOddRasi(rasi) ? D30_ODD : D30_EVEN;
  return (parts.find(([end]) => degreeInRasi < end) ?? parts[parts.length - 1])[1];
}

// D60 (Shashtiamsa): sixty 0°30' parts counted from the sign itself.
export function calculateD60Rasi(longitude: number): number {
  const { rasi, degreeInRasi } = toRasiAndDegree(longitude);
  return (rasi + Math.floor(degreeInRasi * 2)) % 12;
}

export const VARGA_OPTIONS: VargaOption[] = [
  { key: 'D2', label: 'D2 - Hora', calculateRasi: calculateD2Rasi },
  { key: 'D3', label: 'D3 - Drekkana', calculateRasi: calculateD3Rasi },
  { key: 'D4', label: 'D4 - Chaturthamsa', calculateRasi: calculateD4Rasi },
  { key: 'D9', label: 'D9 - Navamsa', calculateRasi: calculateD9Rasi },
  { key: 'D10', label: 'D10 - Dasamsa', calculateRasi: calculateD10Rasi },
];

// The detailed view's varga picker: the vargas above plus the other D3 schemes and further divisions,
// in order of division (the sort is stable, so D3 stays ahead of its variants).
export const EXTENDED_VARGA_OPTIONS: VargaOption[] = [
  ...VARGA_OPTIONS,
  { key: 'D3V', label: 'D3V - Drekkana (Varanasi)', calculateRasi: calculateD3VaranasiRasi },
  { key: 'D3J', label: 'D3J - Drekkana (Jagannatha)', calculateRasi: calculateD3JagannathaRasi },
  { key: 'D3S', label: 'D3S - Drekkana (Somanatha)', calculateRasi: calculateD3SomanathaRasi },
  { key: 'D6', label: 'D6 - Shashthamsa', calculateRasi: calculateD6Rasi },
  { key: 'D8', label: 'D8 - Ashtamsa', calculateRasi: calculateD8Rasi },
  { key: 'D12', label: 'D12 - Dwadasamsa', calculateRasi: calculateD12Rasi },
  { key: 'D16', label: 'D16 - Shodasamsa', calculateRasi: calculateD16Rasi },
  { key: 'D24', label: 'D24 - Chaturvimsamsa', calculateRasi: calculateD24Rasi },
  { key: 'D30', label: 'D30 - Trimsamsa', calculateRasi: calculateD30Rasi },
  { key: 'D60', label: 'D60 - Shashtiamsa', calculateRasi: calculateD60Rasi },
].sort((a, b) => parseInt(a.key.slice(1), 10) - parseInt(b.key.slice(1), 10));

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

// Bhava Chalit, Equal house: every house is 30°, with the Lagna degree in the middle of the 1st.
export function equalBhavaStarts(ascendantLongitude: number): number[] {
  return Array.from({ length: 12 }, (_, house) => (((ascendantLongitude - 15 + house * 30) % 360) + 360) % 360);
}

// 0-based house whose span (from its start up to the next house's start) holds the longitude.
export function bhavaIndex(longitude: number, starts: number[]): number {
  const house = starts.findIndex((start, i) => {
    const end = starts[(i + 1) % 12];
    return start < end ? start <= longitude && longitude < end : longitude >= start || longitude < end;
  });
  return Math.max(house, 0);
}

// Bhava Chalit shown as a rasi chart: a planet in the nth bhava is drawn in the nth sign from the Lagna sign.
export function bhavaChalitRasi(ascendantRasi: number, starts: number[]): (longitude: number) => number {
  return (longitude) => (ascendantRasi + bhavaIndex(longitude, starts)) % 12;
}
