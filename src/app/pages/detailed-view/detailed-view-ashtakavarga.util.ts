import { D1Chart, Graha } from '../../shared/services';

export const ASHTAKAVARGA_GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const satisfies readonly Graha[];

export type AshtakavargaGraha = (typeof ASHTAKAVARGA_GRAHAS)[number];

// The houses, counted from each contributor's sign, where it gives the planet a point (bindu). Contributors in order:
// Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Lagna. Parashara's tables, without Trikona or Ekadhipatya
// reductions; the totals are always 48, 49, 39, 54, 56, 52 and 39 (337 in all).
const BENEFIC_HOUSES: Record<AshtakavargaGraha, number[][]> = {
  Sun: [
    [1, 2, 4, 7, 8, 9, 10, 11],
    [3, 6, 10, 11],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [3, 5, 6, 9, 10, 11, 12],
    [5, 6, 9, 11],
    [6, 7, 12],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [3, 4, 6, 10, 11, 12],
  ],
  Moon: [
    [3, 6, 7, 8, 10, 11],
    [1, 3, 6, 7, 10, 11],
    [2, 3, 5, 6, 9, 10, 11],
    [1, 3, 4, 5, 7, 8, 10, 11],
    [1, 4, 7, 8, 10, 11, 12],
    [3, 4, 5, 7, 9, 10, 11],
    [3, 5, 6, 11],
    [3, 6, 10, 11],
  ],
  Mars: [
    [3, 5, 6, 10, 11],
    [3, 6, 11],
    [1, 2, 4, 7, 8, 10, 11],
    [3, 5, 6, 11],
    [6, 10, 11, 12],
    [6, 8, 11, 12],
    [1, 4, 7, 8, 9, 10, 11],
    [1, 3, 6, 10, 11],
  ],
  Mercury: [
    [5, 6, 9, 11, 12],
    [2, 4, 6, 8, 10, 11],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [1, 3, 5, 6, 9, 10, 11, 12],
    [6, 8, 11, 12],
    [1, 2, 3, 4, 5, 8, 9, 11],
    [1, 2, 4, 7, 8, 9, 10, 11],
    [1, 2, 4, 6, 8, 10, 11],
  ],
  Jupiter: [
    [1, 2, 3, 4, 7, 8, 9, 10, 11],
    [2, 5, 7, 9, 11],
    [1, 2, 4, 7, 8, 10, 11],
    [1, 2, 4, 5, 6, 9, 10, 11],
    [1, 2, 3, 4, 7, 8, 10, 11],
    [2, 5, 6, 9, 10, 11],
    [3, 5, 6, 12],
    [1, 2, 4, 5, 6, 7, 9, 10, 11],
  ],
  Venus: [
    [8, 11, 12],
    [1, 2, 3, 4, 5, 8, 9, 11, 12],
    [3, 5, 6, 9, 11, 12],
    [3, 5, 6, 9, 11],
    [5, 8, 9, 10, 11],
    [1, 2, 3, 4, 5, 8, 9, 10, 11],
    [3, 4, 5, 8, 9, 10, 11],
    [1, 2, 3, 4, 5, 8, 9, 11],
  ],
  Saturn: [
    [1, 2, 4, 7, 8, 10, 11],
    [3, 6, 11],
    [3, 5, 6, 10, 11, 12],
    [6, 8, 9, 10, 11, 12],
    [5, 6, 11, 12],
    [6, 11, 12],
    [3, 5, 6, 11],
    [1, 3, 4, 6, 10, 11],
  ],
};

export type Ashtakavarga = {
  // Points of each planet per sign (Bhinnashtakavarga), indexed by rasi from Aries.
  bav: Record<AshtakavargaGraha, number[]>;
  // The seven planets' points added up per sign (Sarvashtakavarga).
  sav: number[];
};

export function buildAshtakavarga(chart: D1Chart): Ashtakavarga {
  const contributors = [
    ...ASHTAKAVARGA_GRAHAS.map((name) => chart.grahas.find(({ graha }) => graha === name)!.rasi),
    chart.ascendantRasi,
  ];
  const bav = Object.fromEntries(
    ASHTAKAVARGA_GRAHAS.map((graha) => {
      const points = new Array<number>(12).fill(0);
      BENEFIC_HOUSES[graha].forEach((houses, i) =>
        houses.forEach((house) => points[(contributors[i] + house - 1) % 12]++),
      );
      return [graha, points];
    }),
  ) as Ashtakavarga['bav'];
  const sav = Array.from({ length: 12 }, (_, rasi) =>
    ASHTAKAVARGA_GRAHAS.reduce((sum, graha) => sum + bav[graha][rasi], 0),
  );
  return { bav, sav };
}
