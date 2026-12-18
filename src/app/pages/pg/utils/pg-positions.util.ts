// Planet positions table, following bhachakram-lite's My View (pl-view.util.ts buildBirthRows).
import { D1Chart, Graha, MEAN_DAILY_MOTION } from '../../../shared/services';
import { GRAHA_ABBREVIATIONS, GRAHA_ORDER, RASI_LORD, RASI_NAMES } from '../../../shared/utils';
import {
  BALADI,
  EXALTATION_LONGITUDE,
  JAGRADADI,
  MOOLATRIKONA,
  NAKSHATRA_NAMES,
  NAKSHATRA_SPAN,
  NATURAL_ENEMIES,
} from '../pg.data';
import { PgPositionRow } from '../pg.model';

const NODES: Graha[] = ['Rahu', 'Ketu'];

const norm = (value: number) => ((value % 360) + 360) % 360;

// Degrees:minutes:seconds within the sign.
function dms(longitude: number): string {
  const inSign = norm(longitude) % 30;
  const degrees = Math.floor(inSign);
  const minutesFloat = (inSign - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = Math.floor((minutesFloat - minutes) * 60);
  return `${degrees}°${String(minutes).padStart(2, '0')}'${String(seconds).padStart(2, '0')}"`;
}

// Baladi: five 6° parts of the sign, counted forward in odd signs and backward in even signs.
function baladi(longitude: number): string {
  const rasi = Math.floor(norm(longitude) / 30);
  const index = Math.min(4, Math.floor((norm(longitude) % 30) / 6));
  return BALADI[rasi % 2 === 0 ? index : 4 - index];
}

// Jagradadi: awake in exaltation, moolatrikona or own sign; asleep when debilitated, a node, or in an enemy's sign.
function jagradadi(graha: Graha, longitude: number): string {
  const rasi = Math.floor(norm(longitude) / 30);
  const exaltedRasi = Math.floor(EXALTATION_LONGITUDE[graha] / 30);
  const lord = RASI_LORD[rasi];
  const degree = norm(longitude) % 30;
  const moolatrikona = MOOLATRIKONA[graha];
  if (
    rasi === exaltedRasi ||
    lord === graha ||
    (moolatrikona?.rasi === rasi && degree >= moolatrikona.from && degree < moolatrikona.to)
  ) {
    return JAGRADADI.awake;
  }
  if (rasi === (exaltedRasi + 6) % 12 || NODES.includes(graha)) {
    return JAGRADADI.sleep;
  }
  return NATURAL_ENEMIES[graha]?.includes(lord) ? JAGRADADI.sleep : JAGRADADI.dream;
}

// Gati by speed against mean daily motion (My View's classifyGati, without the Anuvakri look-back).
function gati(graha: Graha, speed: number): string {
  if (NODES.includes(graha)) {
    return Math.abs(speed) < 0.005 ? 'Vikala' : speed < 0 ? 'Vakri' : 'Margi';
  }
  const ratio = Math.abs(speed) / MEAN_DAILY_MOTION[graha];
  if (ratio < 0.1) return 'Vikala';
  if (speed < 0) return 'Vakri';
  if (ratio < 0.5) return 'Mandatara';
  if (ratio < 0.9) return 'Manda';
  if (ratio <= 1.1) return 'Sama';
  return ratio <= 1.5 ? 'Chara' : 'Atichara';
}

function base(body: string, longitude: number) {
  const nakshatraOffset = norm(longitude) % NAKSHATRA_SPAN;
  return {
    body,
    rasi: RASI_NAMES[Math.floor(norm(longitude) / 30)],
    degree: dms(longitude),
    nakshatra: NAKSHATRA_NAMES[Math.floor(norm(longitude) / NAKSHATRA_SPAN)],
    pada: Math.floor(nakshatraOffset / (NAKSHATRA_SPAN / 4)) + 1,
  };
}

// karakas: chara karaka per planet (Jaimini), shown when given.
export function buildPositionRows(
  chart: D1Chart,
  karakas: Partial<Record<Graha, string>> = {},
): PgPositionRow[] {
  const ascendant = chart.ascendantLongitude ?? chart.ascendantRasi * 30;
  return [
    { ...base('As', ascendant), graha: null, flags: '', karaka: '', jagradadi: '', baladi: '', speed: '', gati: '' },
    ...GRAHA_ORDER.flatMap((graha) => {
      const position = chart.grahas.find((item) => item.graha === graha);
      if (!position) {
        return [];
      }
      const { longitude, speed, isRetrograde, isCombust } = position;
      return {
        ...base(GRAHA_ABBREVIATIONS[graha], longitude),
        graha,
        // Nodes included: the true node turns direct at times, so its R is worth showing too.
        flags: `${isRetrograde ? 'R' : ''}${isCombust ? 'C' : ''}`,
        karaka: karakas[graha] ?? '',
        jagradadi: jagradadi(graha, longitude),
        baladi: baladi(longitude),
        speed: `${speed.toFixed(3)}°`,
        gati: gati(graha, speed),
      };
    }),
  ];
}
