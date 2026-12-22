// Birth panchang, following bhachakram-lite's panchang.util.ts and calculateHora.
import { D1Chart, VedicDay } from '../../../shared/services';
import { findGraha } from '../../../shared/utils';
import {
  CHALDEAN_ORDER,
  FIXED_KARANA_NAMES,
  MOVABLE_KARANA_NAMES,
  NAKSHATRA_LORD_CYCLE,
  NAKSHATRA_NAMES,
  NAKSHATRA_SPAN,
  TITHI_NAMES,
  WEEKDAY_LORD,
  WEEKDAY_NAMES,
  YOGA_NAMES,
} from '../pg.data';
import { PgPanchangRow } from '../pg.model';

const norm = (value: number) => ((value % 360) + 360) % 360;

const elapsed = (raw: number, span: number) =>
  `${Math.round(((raw % span) / span) * 100)}% elapsed`;

function tithiName(tithi: number): string {
  const paksha = tithi <= 15 ? 'Shukla' : 'Krishna';
  const day = tithi <= 15 ? tithi : tithi - 15;
  const name = day === 15 ? (paksha === 'Shukla' ? 'Purnima' : 'Amavasya') : TITHI_NAMES[day - 1];
  return `${paksha} ${name}`;
}

// Karana = half-tithi (1-60): the first is Kimstughna, the last three Shakuni/Chatushpada/Naga, the rest cycle.
export function karanaName(karana: number): string {
  if (karana === 1) {
    return FIXED_KARANA_NAMES[3];
  }
  if (karana >= 58) {
    return FIXED_KARANA_NAMES[karana - 58];
  }
  return MOVABLE_KARANA_NAMES[(karana - 2) % 7];
}

// 12 day horas from sunrise to sunset and 12 night horas to the next sunrise.
export function hora(birthTime: Date, day: VedicDay) {
  const isDay = birthTime >= day.sunrise && birthTime < day.sunset;
  const start = isDay ? day.sunrise : day.sunset;
  const end = isDay ? day.sunset : day.nextSunrise;
  const length = (end.getTime() - start.getTime()) / 12;
  const index = Math.min(11, Math.floor((birthTime.getTime() - start.getTime()) / length));
  const number = (isDay ? 0 : 12) + index + 1;
  const first = CHALDEAN_ORDER.indexOf(WEEKDAY_LORD[day.weekday]);
  return { number, isDay, lord: CHALDEAN_ORDER[(first + number - 1) % 7] };
}

export function buildPanchangRows(
  chart: D1Chart,
  birthTime: Date,
  day: VedicDay | null,
  timeZone: string,
): PgPanchangRow[] {
  const sun = findGraha(chart.grahas, 'Sun').longitude;
  const moon = findGraha(chart.grahas, 'Moon').longitude;
  const phase = norm(moon - sun);
  const tithi = Math.floor(phase / 12) + 1;
  const karana = Math.floor(phase / 6) + 1;
  const karanaLabel = karanaName(karana);
  const yogaRaw = norm(sun + moon);
  const nakshatra = Math.floor(norm(moon) / NAKSHATRA_SPAN);
  const pada = Math.floor((norm(moon) % NAKSHATRA_SPAN) / (NAKSHATRA_SPAN / 4)) + 1;
  const time = (date: Date) =>
    date.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' });

  const rows: PgPanchangRow[] = [
    { label: 'Tithi', value: tithiName(tithi), detail: `${tithi} of 30 · ${elapsed(phase, 12)}` },
  ];
  if (day) {
    rows.push({
      label: 'Vara',
      value: WEEKDAY_NAMES[day.weekday],
      detail: `Lord ${WEEKDAY_LORD[day.weekday]} · sunrise ${time(day.sunrise)}, sunset ${time(day.sunset)}`,
    });
  }
  rows.push(
    {
      label: 'Nakshatra',
      value: `${NAKSHATRA_NAMES[nakshatra]} ${pada}`,
      detail: `Lord ${NAKSHATRA_LORD_CYCLE[nakshatra % 9]} · ${elapsed(norm(moon), NAKSHATRA_SPAN)}`,
    },
    {
      label: 'Yoga',
      value: YOGA_NAMES[Math.floor(yogaRaw / NAKSHATRA_SPAN)],
      detail: elapsed(yogaRaw, NAKSHATRA_SPAN),
    },
    {
      label: 'Karana',
      value: karanaLabel,
      detail: `${MOVABLE_KARANA_NAMES.includes(karanaLabel) ? 'Chara' : 'Sthira'} · ${elapsed(phase, 6)}`,
    },
  );
  if (day) {
    const { number, isDay, lord } = hora(birthTime, day);
    rows.push({
      label: 'Hora',
      value: lord,
      detail: `${isDay ? 'Day' : 'Night'} hora ${isDay ? number : number - 12} of 12`,
    });
  }
  return rows;
}
