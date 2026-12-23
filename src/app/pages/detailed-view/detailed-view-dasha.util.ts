// Vimshottari dasha from the Moon, ported from bhachakram's dasha.util.ts: Maha Dasha down to Prana (5 levels).
import { Graha } from '../../shared/services';
import { NAKSHATRA_LORD_CYCLE, NAKSHATRA_SPAN } from '../pg/pg.data';

export const VIMSHOTTARI_YEARS: Record<Graha, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

const TOTAL_YEARS = 120;
const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

// Maha, Antar, Pratyantar, Sookshma, Prana.
export const DASHA_LEVELS = 5;

export type DashaPeriod = {
  id: string;
  lord: Graha;
  start: Date;
  end: Date;
  level: number;
  // Lords from the Maha Dasha down to this period.
  path: Graha[];
};

// Whole years step the calendar year (leap days fall naturally); the fraction uses a 365.25-day year.
function addYears(date: Date, years: number): Date {
  const whole = Math.trunc(years);
  const stepped = new Date(date.getTime());
  stepped.setUTCFullYear(stepped.getUTCFullYear() + whole);
  return new Date(stepped.getTime() + (years - whole) * YEAR_MS);
}

// The 9 sub-periods of a span, from `lord` on in Vimshottari order, each in proportion to its lord's years.
function subdivide(parent: Pick<DashaPeriod, 'id' | 'lord' | 'start' | 'level' | 'path'>, totalYears: number) {
  const first = NAKSHATRA_LORD_CYCLE.indexOf(parent.lord);
  let cursor = parent.start;
  return Array.from({ length: 9 }, (_, i): DashaPeriod => {
    const lord = NAKSHATRA_LORD_CYCLE[(first + i) % 9];
    const start = cursor;
    cursor = addYears(cursor, (totalYears * VIMSHOTTARI_YEARS[lord]) / TOTAL_YEARS);
    return {
      id: `${parent.id}${i}`,
      lord,
      start,
      end: cursor,
      level: parent.level + 1,
      path: [...parent.path, lord],
    };
  });
}

// The dasha running at birth, and the years of it still to run.
export function dashaBalance(moonLongitude: number): { lord: Graha; years: number } {
  const lord = NAKSHATRA_LORD_CYCLE[Math.floor(moonLongitude / NAKSHATRA_SPAN) % 9];
  const elapsed = (moonLongitude % NAKSHATRA_SPAN) / NAKSHATRA_SPAN;
  return { lord, years: VIMSHOTTARI_YEARS[lord] * (1 - elapsed) };
}

// The nine Maha Dashas of the 120-year cycle that contains the birth.
export function mahaDashas(moonLongitude: number, birth: Date): DashaPeriod[] {
  const { lord, years } = dashaBalance(moonLongitude);
  const cycleStart = addYears(birth, years - VIMSHOTTARI_YEARS[lord]);
  return subdivide({ id: 'd', lord, start: cycleStart, level: -1, path: [] }, TOTAL_YEARS);
}

// Sub-periods share out the parent's actual span (only a Maha Dasha spans its lord's full years).
export function subPeriods(parent: DashaPeriod): DashaPeriod[] {
  return subdivide(parent, (parent.end.getTime() - parent.start.getTime()) / YEAR_MS);
}

// Years, months and days of a span, for "12y 3m 4d"-style durations.
export function durationParts(years: number): { y: number; m: number; d: number } {
  const totalDays = Math.round(years * 365.25);
  const y = Math.floor(totalDays / 365.25);
  const rest = totalDays - Math.floor(y * 365.25);
  const m = Math.floor(rest / 30.44);
  return { y, m, d: Math.round(rest - m * 30.44) };
}

export function periodYears(period: { start: Date; end: Date }): number {
  return (period.end.getTime() - period.start.getTime()) / YEAR_MS;
}
