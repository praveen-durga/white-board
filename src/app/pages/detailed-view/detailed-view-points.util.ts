import { D1Chart } from '../../shared/services';
import { calculateD3Rasi, calculateD9Rasi, findGraha, RASI_LORD } from '../../shared/utils';
import { NAKSHATRA_LORD_CYCLE, NAKSHATRA_SPAN } from '../pg/pg.data';
import { PgPanchangRow } from '../pg/pg.model';
import { RESEARCH_OFFSET } from '../research/research.data';
import { DvTranslator } from './detailed-view.i18n';

const norm = (value: number) => ((value % 360) + 360) % 360;

// Yogi Point = Sun + Moon + 93°20'; the Avayogi Point is 186°40' (14 nakshatras) on from it.
const YOGI_OFFSET = 93 + 20 / 60;
const AVAYOGI_OFFSET = 186 + 40 / 60;

// Dagdha (burnt) rasis by tithi of the paksha (index 0 = Pratipada … 13 = Chaturdashi); Purnima and Amavasya have none.
const DAGDHA_BY_TITHI: number[][] = [
  [6, 9], // Pratipada: Libra, Capricorn
  [8, 11], // Dwitiya: Sagittarius, Pisces
  [4, 9], // Tritiya: Leo, Capricorn
  [1, 10], // Chaturthi: Taurus, Aquarius
  [2, 5], // Panchami: Gemini, Virgo
  [0, 4], // Shashthi: Aries, Leo
  [3, 8], // Saptami: Cancer, Sagittarius
  [2, 5], // Ashtami: Gemini, Virgo
  [4, 7], // Navami: Leo, Scorpio
  [4, 7], // Dashami: Leo, Scorpio
  [8, 11], // Ekadashi: Sagittarius, Pisces
  [6, 9], // Dwadashi: Libra, Capricorn
  [1, 4], // Trayodashi: Taurus, Leo
  [2, 5, 8, 11], // Chaturdashi: Gemini, Virgo, Sagittarius, Pisces
];

// 14°36'14", the degree within the sign.
function degreeInSign(longitude: number): string {
  const total = Math.round((norm(longitude) % 30) * 3600);
  const d = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}

function nakshatraOf(longitude: number) {
  const index = Math.floor(norm(longitude) / NAKSHATRA_SPAN);
  return { index, lord: NAKSHATRA_LORD_CYCLE[index % 9] };
}

export function dagdhaRasis(chart: D1Chart): number[] {
  const sun = findGraha(chart.grahas, 'Sun').longitude;
  const moon = findGraha(chart.grahas, 'Moon').longitude;
  const tithi = Math.floor(norm(moon - sun) / 12); // 0-based, 0..29
  return DAGDHA_BY_TITHI[tithi % 15] ?? [];
}

// Yogi and Avayogi points, the Duplicate Yogi, the Dagdha rasis and the 64th Navamsha / 22nd Dreshkana signs,
// as rows in the panchang's label / value / detail form, in the detailed view's language.
export function buildSpecialPointRows(chart: D1Chart, tr: DvTranslator): PgPanchangRow[] {
  const sun = findGraha(chart.grahas, 'Sun').longitude;
  const moon = findGraha(chart.grahas, 'Moon').longitude;
  const lagna = chart.ascendantLongitude ?? chart.ascendantRasi * 30;

  const yogi = norm(sun + moon + YOGI_OFFSET);
  const avayogi = norm(yogi + AVAYOGI_OFFSET);
  const yogiStar = nakshatraOf(yogi);
  const avayogiStar = nakshatraOf(avayogi);
  const duplicateYogi = RASI_LORD[Math.floor(yogi / 30)];

  const dagdha = dagdhaRasis(chart);
  const n64 = (longitude: number) => tr.rasi(calculateD9Rasi(norm(longitude + RESEARCH_OFFSET)));
  const d22 = (longitude: number) => tr.rasi(calculateD3Rasi(norm(longitude + RESEARCH_OFFSET)));

  return [
    {
      label: tr.text.d22,
      value: `${d22(lagna)} / ${d22(moon)}`,
      detail: tr.text.d22Detail,
    },
    {
      label: tr.text.n64,
      value: `${n64(lagna)} / ${n64(moon)}`,
      detail: tr.text.n64Detail,
    },
    {
      label: tr.text.dagdha,
      value: dagdha.length ? dagdha.map((rasi) => tr.rasi(rasi)).join(', ') : tr.text.none,
      detail: tr.text.dagdhaDetail,
    },
    {
      label: tr.text.yogiPoint,
      value: `${tr.rasi(Math.floor(yogi / 30))} ${degreeInSign(yogi)}`,
      detail: tr.t('yogiDetail', { nakshatra: tr.nakshatra(yogiStar.index), lord: tr.planet(yogiStar.lord) }),
    },
    {
      label: tr.text.avayogiPoint,
      value: `${tr.rasi(Math.floor(avayogi / 30))} ${degreeInSign(avayogi)}`,
      detail: tr.t('avayogiDetail', {
        nakshatra: tr.nakshatra(avayogiStar.index),
        lord: tr.planet(avayogiStar.lord),
      }),
    },
    {
      label: tr.text.avayogiDup,
      value: `${tr.planet(avayogiStar.lord)} / ${tr.planet(duplicateYogi)}`,
      detail: tr.text.dupDetail,
    },
  ];
}
