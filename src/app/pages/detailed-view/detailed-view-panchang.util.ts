import { D1Chart, VedicDay } from '../../shared/services';
import { findGraha } from '../../shared/utils';
import { MOVABLE_KARANA_NAMES, NAKSHATRA_LORD_CYCLE, NAKSHATRA_SPAN, WEEKDAY_LORD } from '../pg/pg.data';
import { PgPanchangRow } from '../pg/pg.model';
import { hora, karanaName } from '../pg/utils/pg-panchang.util';
import { DvTranslator } from './detailed-view.i18n';

const norm = (value: number) => ((value % 360) + 360) % 360;

const percent = (raw: number, span: number) => Math.round(((raw % span) / span) * 100);

// The birth panchang of the home page (pg-panchang.util's buildPanchangRows, same calculations), in the
// detailed view's language.
export function buildDvPanchangRows(
  chart: D1Chart,
  birthTime: Date,
  day: VedicDay | null,
  timeZone: string,
  tr: DvTranslator,
): PgPanchangRow[] {
  const sun = findGraha(chart.grahas, 'Sun').longitude;
  const moon = findGraha(chart.grahas, 'Moon').longitude;
  const phase = norm(moon - sun);
  const tithi = Math.floor(phase / 12) + 1;
  const karana = karanaName(Math.floor(phase / 6) + 1);
  const yogaRaw = norm(sun + moon);
  const nakshatra = Math.floor(norm(moon) / NAKSHATRA_SPAN);
  const pada = Math.floor((norm(moon) % NAKSHATRA_SPAN) / (NAKSHATRA_SPAN / 4)) + 1;
  const time = (date: Date) =>
    date.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' });

  const rows: PgPanchangRow[] = [
    {
      label: tr.text.tithi,
      value: tr.tithi(tithi),
      detail: tr.t('tithiDetail', { n: tithi, p: percent(phase, 12) }),
    },
  ];
  if (day) {
    rows.push({
      label: tr.text.vara,
      value: tr.weekday(day.weekday),
      detail: tr.t('varaDetail', {
        lord: tr.planet(WEEKDAY_LORD[day.weekday]),
        rise: time(day.sunrise),
        set: time(day.sunset),
      }),
    });
  }
  rows.push(
    {
      label: tr.text.nakshatra,
      value: `${tr.nakshatra(nakshatra)} ${pada}`,
      detail: tr.t('nakshatraDetail', {
        lord: tr.planet(NAKSHATRA_LORD_CYCLE[nakshatra % 9]),
        p: percent(norm(moon), NAKSHATRA_SPAN),
      }),
    },
    {
      label: tr.text.yoga,
      value: tr.yoga(Math.floor(yogaRaw / NAKSHATRA_SPAN)),
      detail: tr.t('elapsed', { p: percent(yogaRaw, NAKSHATRA_SPAN) }),
    },
    {
      label: tr.text.karana,
      value: tr.karana(karana),
      detail: tr.t('karanaDetail', {
        kind: MOVABLE_KARANA_NAMES.includes(karana) ? tr.text.chara : tr.text.sthira,
        p: percent(phase, 6),
      }),
    },
  );
  if (day) {
    const { number, isDay, lord } = hora(birthTime, day);
    rows.push({
      label: tr.text.hora,
      value: tr.planet(lord),
      detail: tr.t(isDay ? 'dayHora' : 'nightHora', { n: isDay ? number : number - 12 }),
    });
  }
  return rows;
}
