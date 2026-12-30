import {
  D1Chart,
  EphemerisService,
  Graha,
  GrahaPosition,
  NodeType,
  WesternChart,
} from '../../shared/services';
import { findGraha } from '../../shared/utils';
import { shortestArc } from './detailed-view-transit.util';

// Progressions are shown up to this age.
export const MAX_PROGRESSION_AGE = 120;

const DAY_MS = 24 * 60 * 60 * 1000;
const YEAR_DAYS = 365.2425;
const normalize = (longitude: number) => ((longitude % 360) + 360) % 360;

// The year to open with: the current one, kept within the life span.
export function currentProgressionYear(birthYear: number): number {
  return Math.min(birthYear + MAX_PROGRESSION_AGE, Math.max(birthYear, new Date().getFullYear()));
}

// ── Nadi main progression ──

// Degrees a year (negative = backwards). Ketu stays opposite Rahu.
const NADI_DEGREES_PER_YEAR = { Jupiter: 30 / 12, Saturn: 1, Rahu: -30 / 18 };

export function nadiMainProgression(natal: D1Chart, elapsedYears: number): GrahaPosition[] {
  const position = (graha: Graha, from: number, perYear: number): GrahaPosition => {
    const longitude = normalize(from + perYear * elapsedYears);
    return {
      graha,
      longitude,
      rasi: Math.floor(longitude / 30),
      isRetrograde: perYear < 0,
      isCombust: false,
      isFast: false,
      speed: perYear / YEAR_DAYS,
    };
  };
  const { Jupiter, Saturn, Rahu } = NADI_DEGREES_PER_YEAR;
  const rahu = findGraha(natal.grahas, 'Rahu').longitude;
  return [
    position('Jupiter', findGraha(natal.grahas, 'Jupiter').longitude, Jupiter),
    position('Saturn', findGraha(natal.grahas, 'Saturn').longitude, Saturn),
    position('Rahu', rahu, Rahu),
    position('Ketu', rahu + 180, Rahu),
  ];
}

// ── Western secondary progression ──

// The sky turns this far in a day.
const DEGREES_PER_DAY = 360.9856;

export type WesternPoint = {
  key: WesternChart['bodies'][number]['body'] | 'As' | 'MC';
  longitude: number;
  isRetrograde: boolean;
};

export type WesternProgression = {
  // The moment whose planets are the progressed ones.
  at: Date;
  cusps: number[];
  natal: WesternPoint[];
  progressed: WesternPoint[];
};

function westernPoints(chart: WesternChart, angles: WesternChart): WesternPoint[] {
  return [
    { key: 'As', longitude: angles.ascendant, isRetrograde: false },
    { key: 'MC', longitude: angles.midheaven, isRetrograde: false },
    // The node nearly always moves backwards, so it is not marked.
    ...chart.bodies.map(({ body, longitude, isRetrograde }) => ({
      key: body,
      longitude,
      isRetrograde: isRetrograde && body !== 'Rahu',
    })),
  ];
}

const sunOf = ({ bodies }: WesternChart) => bodies.find(({ body }) => body === 'Sun')!.longitude;

// A day after birth for each year of age. The angles are those of the birth place once the sky has turned from birth
// by as many degrees as the progressed Sun has moved.
export async function loadWesternProgression(
  ephemeris: EphemerisService,
  birth: Date,
  { lat, lng, nodeType }: { lat: number; lng: number; nodeType: NodeType },
  age: number,
): Promise<WesternProgression> {
  const chartAfter = (days: number) =>
    ephemeris.calculateWesternChart(
      new Date(birth.getTime() + days * DAY_MS),
      lat,
      lng,
      nodeType,
    );
  const [natal, progressed] = await Promise.all([chartAfter(0), chartAfter(age)]);
  const angles = await chartAfter(normalize(sunOf(progressed) - sunOf(natal)) / DEGREES_PER_DAY);
  return {
    at: new Date(birth.getTime() + age * DAY_MS),
    cusps: natal.cusps,
    natal: westernPoints(natal, natal),
    progressed: westernPoints(progressed, angles),
  };
}

// The house (1 to 12) a longitude falls in.
export function houseAt(longitude: number, cusps: number[]): number {
  const index = cusps.findIndex(
    (start, i) => normalize(longitude - start) < normalize(cusps[(i + 1) % 12] - start),
  );
  return index + 1 || 1;
}

const ASPECTS = [
  { kind: 'conjunction', angle: 0 },
  { kind: 'sextile', angle: 60 },
  { kind: 'square', angle: 90 },
  { kind: 'trine', angle: 120 },
  { kind: 'opposition', angle: 180 },
] as const;
const ASPECT_ORB = 1;
// The others hardly move by progression, so their aspects would be the natal ones all life long.
const ASPECTING: WesternPoint['key'][] = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'As', 'MC'];

export type WesternAspect = {
  progressed: WesternPoint['key'];
  natal: WesternPoint['key'];
  kind: (typeof ASPECTS)[number]['kind'];
  orb: number;
};

// Aspects of the progressed planets and angles to the natal ones, closest first. A planet still on its own natal
// degree is left out.
export function progressedAspects({ natal, progressed }: WesternProgression): WesternAspect[] {
  return progressed
    .filter(({ key }) => ASPECTING.includes(key))
    .flatMap((from) =>
      natal.flatMap((to) =>
        ASPECTS.map(({ kind, angle }) => ({
          progressed: from.key,
          natal: to.key,
          kind,
          orb: Math.abs(Math.abs(shortestArc(from.longitude, to.longitude)) - angle),
        })).filter(
          ({ kind, orb }) => orb <= ASPECT_ORB && !(kind === 'conjunction' && from.key === to.key),
        ),
      ),
    )
    .sort((a, b) => a.orb - b.orb);
}
