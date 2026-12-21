import { D1Chart, Graha } from '../../../shared/services';
import { findGraha, GRAHA_ABBREVIATIONS, RASI_LORD } from '../../../shared/utils';
import { NAKSHATRA_SPAN } from '../../pg/pg.data';
import { researchPoints } from '../research.util';
import {
  SATURN_FROM_MOON_NAMES,
  SCAN_POINT_LABELS,
  SCAN_STEP_DAYS,
  SCAN_YEARS,
} from './research-scan.data';
import { evaluateScanExpression, ScanExpression } from './research-scan-expression.util';
import {
  DashaLordCondition,
  ScanCondition,
  ScanEngine,
  ScanPoint,
  ScanRow,
  ScanTarget,
} from './research-scan.model';

const DAY_MS = 24 * 60 * 60 * 1000;
const YEAR_MS = 365.25 * DAY_MS;

// Vimshottari order and years (bhachakram-lite's NAKSHATRA_LORD_CYCLE and VIMSHOTTARI_DASHA_YEARS).
const DASHA_ORDER: Graha[] = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
];
const DASHA_YEARS: Record<Graha, number> = {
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

const ORDINALS = [
  '1st',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '11th',
  '12th',
];

// Movable Lagna -> 11th, Fixed -> 9th, Dual -> 7th (bhachakram-lite's findBadhaka).
const BADHAKA_HOUSE_BY_MODALITY = [11, 9, 7];
const MARAKA_HOUSES = [2, 7];

export type DashaAntar = { maha: Graha; antar: Graha; start: Date; end: Date };

const addYears = (date: Date, years: number) => new Date(date.getTime() + years * YEAR_MS);

// Vimshottari Dasha–Antar periods from the Moon's nakshatra, cut to the span from birth to `years` on.
export function dashaAntarPeriods(moonLongitude: number, birth: Date, years: number): DashaAntar[] {
  const nakshatra = Math.floor(moonLongitude / NAKSHATRA_SPAN);
  const first = DASHA_ORDER[nakshatra % 9];
  const elapsed = (moonLongitude % NAKSHATRA_SPAN) / NAKSHATRA_SPAN;
  const end = addYears(birth, years);
  const periods: DashaAntar[] = [];
  let cursor = addYears(birth, -DASHA_YEARS[first] * elapsed);
  for (let step = 0; cursor < end; step++) {
    const maha = DASHA_ORDER[(DASHA_ORDER.indexOf(first) + step) % 9];
    for (let index = 0; index < 9; index++) {
      const antar = DASHA_ORDER[(DASHA_ORDER.indexOf(maha) + index) % 9];
      const next = addYears(cursor, (DASHA_YEARS[maha] * DASHA_YEARS[antar]) / 120);
      if (next > birth && cursor < end) {
        periods.push({
          maha,
          antar,
          start: cursor < birth ? birth : cursor,
          end: next > end ? end : next,
        });
      }
      cursor = next;
    }
  }
  return periods;
}

// What the rules need from the birth chart: signs, lordships and roles counted from the actual Lagna.
type NatalContext = {
  lagna: number;
  rasi: Record<Graha, number>;
  points: Record<ScanPoint, number[]>;
  housesRuled: Record<Graha, number[]>;
  badhaka: Graha;
  marakas: Graha[];
};

function natalContext(chart: D1Chart): NatalContext {
  const lagna = chart.ascendantRasi;
  const lordOf = (house: number) => RASI_LORD[(lagna + house - 1) % 12];
  const rasi = Object.fromEntries(
    DASHA_ORDER.map((graha) => [graha, findGraha(chart.grahas, graha).rasi]),
  ) as Record<Graha, number>;
  const research = Object.fromEntries(researchPoints(chart).map(({ key, rasi }) => [key, rasi]));
  const housesRuled = Object.fromEntries(
    DASHA_ORDER.map((graha) => [
      graha,
      Array.from({ length: 12 }, (_, index) => index + 1).filter(
        (house) => lordOf(house) === graha,
      ),
    ]),
  ) as Record<Graha, number[]>;
  return {
    lagna,
    rasi,
    points: {
      d22Lagna: [research['d22Lagna']],
      d22Moon: [research['d22Moon']],
      n64Lagna: [research['n64Lagna']],
      n64Moon: [research['n64Moon']],
      rkm: [research['rahu4'], research['ketu4']],
    },
    housesRuled,
    badhaka: lordOf(BADHAKA_HOUSE_BY_MODALITY[lagna % 3]),
    marakas: [...new Set(MARAKA_HOUSES.map(lordOf))],
  };
}

const abbr = (graha: Graha) => GRAHA_ABBREVIATIONS[graha];

const isPoint = (target: ScanTarget): target is ScanPoint => target in SCAN_POINT_LABELS;

function targetRasis(natal: NatalContext, target: ScanTarget): number[] {
  return isPoint(target) ? natal.points[target] : [natal.rasi[target]];
}

function dashaLabels(
  condition: DashaLordCondition,
  natal: NatalContext,
  period: DashaAntar,
): string[] {
  const levels =
    condition.level === 'either'
      ? ([
          ['MD', period.maha],
          ['AD', period.antar],
        ] as const)
      : condition.level === 'maha'
        ? ([['MD', period.maha]] as const)
        : ([['AD', period.antar]] as const);
  return levels.flatMap(([level, lord]) => {
    const houses = natal.housesRuled[lord].filter((house) => condition.houses.includes(house));
    const roles = [
      ...(condition.roles.includes('badhaka') && natal.badhaka === lord ? ['badhaka'] : []),
      ...(condition.roles.includes('maraka') && natal.marakas.includes(lord) ? ['maraka'] : []),
    ];
    const isGraha = condition.grahas.includes(lord);
    if (!isGraha && !houses.length && !roles.length) {
      return [];
    }
    const reasons = [...houses.map((house) => `${house}L`), ...roles];
    return [`${abbr(lord)} ${level}${reasons.length ? ` (${reasons.join(', ')})` : ''}`];
  });
}

function conditionLabels(
  condition: ScanCondition,
  natal: NatalContext,
  period: DashaAntar,
  transit: Record<Graha, number>,
): string[] {
  if (condition.kind === 'dashaLord') {
    return dashaLabels(condition, natal, period);
  }
  return condition.grahas.flatMap((graha) => {
    const at = Math.floor(transit[graha] / 30);
    if (condition.kind === 'transitFrom') {
      const from = condition.from === 'Lagna' ? natal.lagna : natal.rasi[condition.from];
      const house = ((at - from + 12) % 12) + 1;
      if (!condition.houses.includes(house)) {
        return [];
      }
      const named =
        graha === 'Saturn' && condition.from === 'Moon' && SATURN_FROM_MOON_NAMES[house];
      const fromLabel = condition.from === 'Lagna' ? 'Lagna' : abbr(condition.from);
      return [named || `${abbr(graha)} ${ORDINALS[house - 1]} from ${fromLabel}`];
    }
    return condition.targets
      .filter((target) => targetRasis(natal, target).includes(at))
      .map(
        (target) =>
          `${abbr(graha)} on ${isPoint(target) ? SCAN_POINT_LABELS[target] : abbr(target)}`,
      );
  });
}

// Planets the engine's transit conditions look at.
function transitGrahas(engine: ScanEngine): Graha[] {
  return [
    ...new Set(
      engine.rules.flatMap(({ conditions }) =>
        conditions.flatMap((condition) => (condition.kind === 'dashaLord' ? [] : condition.grahas)),
      ),
    ),
  ];
}

// Runs the engine week by week from birth to 100 years and sums it up per Dasha–Antar period.
export async function runScan(
  engine: ScanEngine,
  expression: ScanExpression,
  chart: D1Chart,
  birth: Date,
  transitsAt: (dates: Date[]) => Promise<Record<Graha, number>[]>,
): Promise<ScanRow[]> {
  const natal = natalContext(chart);
  const periods = dashaAntarPeriods(findGraha(chart.grahas, 'Moon').longitude, birth, SCAN_YEARS);
  // Weekly checks; a week in which a transiting planet the rules use changes sign is re-checked daily.
  const weekly = periods.flatMap(({ start, end }, periodIndex) => {
    const samples: { date: Date; periodIndex: number }[] = [];
    for (let time = start.getTime(); time < end.getTime(); time += SCAN_STEP_DAYS * DAY_MS) {
      samples.push({ date: new Date(time), periodIndex });
    }
    return samples;
  });
  const weeklyTransits = await transitsAt(weekly.map(({ date }) => date));
  const watched = transitGrahas(engine);
  const signChanged = (from: Record<Graha, number>, to: Record<Graha, number>) =>
    watched.some((graha) => Math.floor(from[graha] / 30) !== Math.floor(to[graha] / 30));
  const daily: { date: Date; periodIndex: number }[] = [];
  weekly.forEach((sample, index) => {
    const next = weekly[index + 1];
    if (!next || !signChanged(weeklyTransits[index], weeklyTransits[index + 1])) {
      return;
    }
    for (let time = sample.date.getTime() + DAY_MS; time < next.date.getTime(); time += DAY_MS) {
      // A day past the next period's start belongs to that period.
      const periodIndex =
        time >= periods[next.periodIndex].start.getTime() ? next.periodIndex : sample.periodIndex;
      daily.push({ date: new Date(time), periodIndex });
    }
  });
  const dailyTransits = daily.length ? await transitsAt(daily.map(({ date }) => date)) : [];

  const samplesPerPeriod = periods.map(
    () => [] as { date: Date; transit: Record<Graha, number> }[],
  );
  weekly.forEach(({ date, periodIndex }, index) =>
    samplesPerPeriod[periodIndex].push({ date, transit: weeklyTransits[index] }),
  );
  daily.forEach(({ date, periodIndex }, index) =>
    samplesPerPeriod[periodIndex].push({ date, transit: dailyTransits[index] }),
  );
  samplesPerPeriod.forEach((samples) =>
    samples.sort((a, b) => a.date.getTime() - b.date.getTime()),
  );

  return periods.map((period, periodIndex) => {
    const samples = samplesPerPeriod[periodIndex];
    const labels: Record<string, Set<string>> = Object.fromEntries(
      engine.rules.map(({ id }) => [id, new Set<string>()]),
    );
    const matches: { start: Date; end: Date }[] = [];
    samples.forEach(({ date, transit }, index) => {
      const active = new Set<string>();
      for (const rule of engine.rules) {
        const found = rule.conditions.flatMap((condition) =>
          conditionLabels(condition, natal, period, transit),
        );
        if (found.length) {
          active.add(rule.id);
          found.forEach((label) => labels[rule.id].add(label));
        }
      }
      if (evaluateScanExpression(expression, active)) {
        const until = samples[index + 1]?.date ?? period.end;
        const last = matches.at(-1);
        if (last && last.end.getTime() === date.getTime()) {
          last.end = until;
        } else {
          matches.push({ start: date, end: until });
        }
      }
    });
    const rules = Object.fromEntries(Object.entries(labels).map(([id, found]) => [id, [...found]]));
    return {
      key: `${period.maha}-${period.antar}-${period.start.getTime()}`,
      maha: period.maha,
      antar: period.antar,
      start: period.start,
      end: period.end,
      ageFrom: (period.start.getTime() - birth.getTime()) / YEAR_MS,
      ageTo: (period.end.getTime() - birth.getTime()) / YEAR_MS,
      rules,
      count: Object.values(rules).filter((found) => found.length).length,
      matches,
    };
  });
}
