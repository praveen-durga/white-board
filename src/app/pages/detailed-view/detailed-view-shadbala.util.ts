// Shadbala (six-fold planetary strength) and Bhava Bala (house strength), ported from bhachakram's shadbala.util.ts
// and shadbala-rows.util.ts. Values are in virupas (60 virupas = 1 rupa).
import { D1Chart, Graha, GrahaPosition, VedicDay } from '../../shared/services';
import {
  calculateD2UmaShambhuRasi,
  calculateD3Rasi,
  calculateD7Rasi,
  calculateD9Rasi,
  calculateD12Rasi,
  calculateD30Rasi,
  findGraha,
  RASI_LORD,
} from '../../shared/utils';
import { EXALTATION_LONGITUDE, WEEKDAY_LORD } from '../pg/pg.data';
import { hora } from '../pg/utils/pg-panchang.util';
import {
  ABDAHIPATHI_WEEKDAYS,
  AYANA_NORTHERN_ADD_GRAHAS,
  AYANA_SOUTHERN_ADD_GRAHAS,
  BENEFIC_SEED_GRAHAS,
  BHAVA_DIG_BALA_GROUPS,
  BHAVA_DRISHTI_BENEFIC_GRAHAS,
  DIG_BALA_WEAKEST_HOUSE,
  DIGNITY_POINTS,
  DISC_DIAMETER_ARCSEC,
  DREKKANA_FEMALE_GRAHAS,
  DREKKANA_MALE_GRAHAS,
  DREKKANA_NEUTRAL_GRAHAS,
  MOOLATRIKONA,
  NAISARGIKA_BALA,
  NATA_UNNATA_DIURNAL_GRAHAS,
  NATA_UNNATA_NOCTURNAL_GRAHAS,
  NATURAL_RELATION,
  OJHAYUGMA_ODD_SIGN_GRAHAS,
  Relation,
  SHADBALA_GRAHA_ORDER,
  SHADBALA_MINIMUM_REQUIREMENT,
  ShadbalaGraha,
  SPECIAL_DRISHTI,
  TEMPORARY_FRIEND_HOUSES,
  TRIBHAGA_DAY_LORDS,
  TRIBHAGA_NIGHT_LORDS,
  VARSHA_MAASA_EPOCH,
  YUDDHA_GRAHAS,
} from './detailed-view-shadbala.data';

export type SthanaBala = {
  uccha: number;
  saptavargaja: number;
  ojhayugma: number;
  kendradi: number;
  drekkana: number;
  total: number;
};

export type KaalaBala = {
  nataUnnata: number;
  paksha: number;
  tribhaga: number;
  varsha: number;
  maasa: number;
  vaara: number;
  hora: number;
  ayana: number;
  yuddha: number;
  total: number;
};

export type ShadbalaRow = {
  graha: ShadbalaGraha;
  sthana: SthanaBala;
  dig: number;
  kaala: KaalaBala;
  chesta: number;
  naisargika: number;
  drig: number;
  total: number;
  rupas: number;
  minimum: number;
  percent: number;
  rank: number;
  ishta: number;
  kashta: number;
};

export type BhavaBalaRow = {
  house: number;
  rasi: number;
  lord: Graha;
  lordBala: number;
  dig: number;
  drishti: number;
  total: number;
  rupas: number;
  rank: number;
};

// The birth facts Shadbala needs beyond the chart itself.
export type ShadbalaInputs = {
  instant: Date;
  day: VedicDay;
  geoLongitude: number;
  obliquity: number;
  ayanamsaDeg: number;
};

const norm = (degrees: number) => ((degrees % 360) + 360) % 360;
const arc = (a: number, b: number) => {
  const diff = Math.abs(a - b);
  return Math.min(diff, 360 - diff);
};
const houseFrom = (fromRasi: number, toRasi: number) => ((toRasi - fromRasi + 12) % 12) + 1;

// ── Sthana Bala ─────────────────────────────────────────────────────────
function compoundRelation(graha: Graha, lord: Graha, grahas: GrahaPosition[]): 'own' | Relation {
  if (graha === lord) {
    return 'own';
  }
  const natural = NATURAL_RELATION[graha as ShadbalaGraha]?.[lord] ?? 'neutral';
  const distance = houseFrom(findGraha(grahas, graha).rasi, findGraha(grahas, lord).rasi);
  const isTemporalFriend = TEMPORARY_FRIEND_HOUSES.includes(distance);
  if (natural === 'friend') {
    return isTemporalFriend ? 'greatFriend' : 'neutral';
  }
  if (natural === 'enemy') {
    return isTemporalFriend ? 'neutral' : 'greatEnemy';
  }
  return isTemporalFriend ? 'friend' : 'enemy';
}

function dignityPoints(graha: Graha, rasi: number, longitude: number, isD1: boolean, grahas: GrahaPosition[]) {
  const moolatrikona = MOOLATRIKONA[graha];
  if (isD1 && moolatrikona?.rasi === rasi) {
    const degree = longitude % 30;
    if (degree >= moolatrikona.from && degree < moolatrikona.to) {
      return DIGNITY_POINTS.moolatrikona;
    }
  }
  return DIGNITY_POINTS[compoundRelation(graha, RASI_LORD[rasi], grahas)];
}

function saptavargajaBala(graha: Graha, longitude: number, grahas: GrahaPosition[]): number {
  const vargas = [
    calculateD2UmaShambhuRasi,
    calculateD3Rasi,
    calculateD7Rasi,
    calculateD9Rasi,
    calculateD12Rasi,
    calculateD30Rasi,
  ];
  return vargas.reduce(
    (sum, varga) => sum + dignityPoints(graha, varga(longitude), longitude, false, grahas),
    dignityPoints(graha, Math.floor(longitude / 30), longitude, true, grahas),
  );
}

function ojhayugmaBala(graha: Graha, d1Rasi: number, d9Rasi: number): number {
  const wantsOdd = OJHAYUGMA_ODD_SIGN_GRAHAS.includes(graha);
  const isOdd = (rasi: number) => rasi % 2 === 0;
  return (isOdd(d1Rasi) === wantsOdd ? 15 : 0) + (isOdd(d9Rasi) === wantsOdd ? 15 : 0);
}

function kendradiBala(house: number): number {
  return [1, 4, 7, 10].includes(house) ? 60 : [2, 5, 8, 11].includes(house) ? 30 : 15;
}

function drekkanaBala(graha: Graha, longitude: number): number {
  const groups = [DREKKANA_MALE_GRAHAS, DREKKANA_NEUTRAL_GRAHAS, DREKKANA_FEMALE_GRAHAS];
  return groups[Math.floor((longitude % 30) / 10)].includes(graha) ? 15 : 0;
}

// ── Kaala Bala ──────────────────────────────────────────────────────────
// JHora: the Sun's distance from the ascendant's 10th kendra point stands in for the time from noon.
function nataUnnataBala(graha: Graha, sunFromTenthPoint: number): number {
  if (graha === 'Mercury') {
    return 60;
  }
  if (NATA_UNNATA_DIURNAL_GRAHAS.includes(graha)) {
    return 60 - sunFromTenthPoint / 3;
  }
  return NATA_UNNATA_NOCTURNAL_GRAHAS.includes(graha) ? sunFromTenthPoint / 3 : 0;
}

function pakshaBala(graha: Graha, elongation: number, benefics: Set<Graha>): number {
  const pb = (elongation > 180 ? 360 - elongation : elongation) / 3;
  const score = benefics.has(graha) ? pb : 60 - pb;
  return graha === 'Moon' ? score * 2 : score;
}

function tribhagaBala(graha: Graha, instant: Date, day: VedicDay): number {
  if (graha === 'Jupiter') {
    return 60;
  }
  const isDay = instant >= day.sunrise && instant < day.sunset;
  const start = isDay ? day.sunrise : day.sunset;
  const end = isDay ? day.sunset : day.nextSunrise;
  const third = Math.min(
    2,
    Math.floor(((instant.getTime() - start.getTime()) * 3) / (end.getTime() - start.getTime())),
  );
  return (isDay ? TRIBHAGA_DAY_LORDS : TRIBHAGA_NIGHT_LORDS)[third] === graha ? 60 : 0;
}

// Days since JHora's Varsha/Maasa epoch, counted by civil (UTC) dates.
function birthAhargana(instant: Date): number {
  const { baseYear, baseDays } = VARSHA_MAASA_EPOCH;
  const year = instant.getUTCFullYear();
  const startOfYear = Date.UTC(year, 0, 1);
  const elapsedInYear = Math.floor((instant.getTime() - startOfYear) / 86400000) + 1;
  return baseDays + Math.round((startOfYear - Date.UTC(baseYear + 1, 0, 1)) / 86400000) + elapsedInYear;
}

const abdaLord = (days: number) => WEEKDAY_LORD[ABDAHIPATHI_WEEKDAYS[(Math.floor(days / 360) * 3 + 1) % 7]];
const masaLord = (days: number) => WEEKDAY_LORD[ABDAHIPATHI_WEEKDAYS[(Math.floor(days / 30) * 2 + 1) % 7]];

// Ayana Bala from the kranti (declination) of the sayana longitude, on JHora's 24° scale.
function ayanaBala(graha: Graha, sayanaLongitude: number, obliquity: number): number {
  const rad = Math.PI / 180;
  const declination = Math.asin(Math.sin(obliquity * rad) * Math.sin(sayanaLongitude * rad)) / rad;
  if (graha === 'Mercury') {
    return 30 * (1 + Math.abs(declination) / 24);
  }
  const isNorthern = declination >= 0;
  const adds =
    (isNorthern && AYANA_NORTHERN_ADD_GRAHAS.includes(graha)) ||
    (!isNorthern && AYANA_SOUTHERN_ADD_GRAHAS.includes(graha));
  const bala = 30 * (1 + ((adds ? 1 : -1) * Math.abs(declination)) / 24);
  return graha === 'Sun' ? bala * 2 : bala;
}

// ── Chesta Bala ─────────────────────────────────────────────────────────
const KALI_YUGA_EPOCH_JULIAN_DAY = 588465.0;
const CIVIL_DAYS_IN_MAHAYUGA = 1577917828;
const UJJAIN_LONGITUDE = 75.7885;

// Surya Siddhanta mean revolutions per Mahayuga, and approximate mean daily motion for the desantara correction.
const MEAN_REVOLUTIONS: Partial<Record<Graha, number>> = {
  Sun: 4320000,
  Mars: 2296832,
  Mercury: 17937060,
  Jupiter: 364220,
  Venus: 7022376,
  Saturn: 146568,
};

const DAILY_MEAN_MOTION: Partial<Record<Graha, number>> = {
  Sun: 0.9855609323563241,
  Mars: 0.5240193,
  Mercury: 4.0923181,
  Jupiter: 0.0830963,
  Venus: 1.6021464,
  Saturn: 0.0334393,
};

function meanLongitude(graha: Graha, instant: Date, geoLongitude: number): number {
  const dailyMotion = Math.round((MEAN_REVOLUTIONS[graha]! / CIVIL_DAYS_IN_MAHAYUGA) * 360 * 1e7) / 1e7;
  const ahargana = Math.trunc(instant.getTime() / 86400000 + 2440587.5 - KALI_YUGA_EPOCH_JULIAN_DAY);
  const desantara = ((UJJAIN_LONGITUDE - geoLongitude) / 360) * DAILY_MEAN_MOTION[graha]!;
  return norm(((ahargana * dailyMotion) % 360) + desantara);
}

// Seeghra Kendra Chesta Bala of Mars…Saturn, the Sun's mean-vs-true gap aligning Surya Siddhanta to sidereal.
function chestaBala(graha: Graha, instant: Date, geoLongitude: number, longitude: number, sunLongitude: number) {
  const offset = norm(meanLongitude('Sun', instant, geoLongitude) - sunLongitude);
  const planetMean = norm(meanLongitude(graha, instant, geoLongitude) - offset);
  const isInferior = graha === 'Mercury' || graha === 'Venus';
  const seeghrochcha = isInferior ? planetMean : sunLongitude;
  const average = 0.5 * (longitude + (isInferior ? sunLongitude : planetMean));
  const kendra = Math.abs(seeghrochcha - average);
  return (kendra <= 180 ? kendra : 360 - kendra) / 3;
}

// ── Drig Bala ───────────────────────────────────────────────────────────
function baseDrishti(angle: number): number {
  if (angle < 30) return 0;
  if (angle < 60) return 0.5 * (angle - 30);
  if (angle < 90) return angle - 45;
  if (angle < 120) return 0.5 * (120 - angle) + 30;
  if (angle < 150) return 150 - angle;
  if (angle < 180) return 2 * (angle - 150);
  if (angle < 300) return 0.5 * (300 - angle);
  return 0;
}

// Sphuta drishti (0-60) of the angle aspected − aspecting, with the special aspects of Saturn, Mars and Jupiter.
function drishti(angle: number, aspecting: Graha): number {
  const a = norm(angle);
  const special = SPECIAL_DRISHTI[aspecting]?.find(([from, to]) => a >= from && a < to);
  return Math.min(60, Math.max(0, special ? special[2](a) : baseDrishti(a)));
}

// ── Rows ────────────────────────────────────────────────────────────────
type Base = Omit<ShadbalaRow, 'naisargika' | 'total' | 'rupas' | 'minimum' | 'percent' | 'rank' | 'ishta' | 'kashta'> & {
  upToHora: number;
};

export function buildShadbalaRows(chart: D1Chart, inputs: ShadbalaInputs): ShadbalaRow[] {
  const { instant, day, geoLongitude, obliquity, ayanamsaDeg } = inputs;
  const ascendant = chart.ascendantLongitude ?? chart.ascendantRasi * 30;
  const sun = findGraha(chart.grahas, 'Sun').longitude;
  const moon = findGraha(chart.grahas, 'Moon').longitude;
  const elongation = norm(moon - sun);
  const benefics = new Set<Graha>(BENEFIC_SEED_GRAHAS);
  if (elongation < 180) {
    benefics.add('Moon');
  }
  const sunFromTenthPoint = arc(sun, norm(ascendant + 270));
  const ahargana = birthAhargana(instant);
  const horaLord = hora(instant, day).lord;
  const vaaraLord = WEEKDAY_LORD[day.weekday];

  const bases = new Map<ShadbalaGraha, Base>(
    SHADBALA_GRAHA_ORDER.map((graha) => {
      const { longitude, rasi } = findGraha(chart.grahas, graha);
      const uccha = arc(longitude, norm(EXALTATION_LONGITUDE[graha] + 180)) / 3;
      const sthana: SthanaBala = {
        uccha,
        saptavargaja: saptavargajaBala(graha, longitude, chart.grahas),
        ojhayugma: ojhayugmaBala(graha, rasi, calculateD9Rasi(longitude)),
        kendradi: kendradiBala(houseFrom(chart.ascendantRasi, rasi)),
        drekkana: drekkanaBala(graha, longitude),
        total: 0,
      };
      sthana.total = sthana.uccha + sthana.saptavargaja + sthana.ojhayugma + sthana.kendradi + sthana.drekkana;
      // JHora measures Dig Bala from the ascendant's kendra points.
      const dig = arc(longitude, norm(ascendant + (DIG_BALA_WEAKEST_HOUSE[graha] - 1) * 30)) / 3;
      const kaala: KaalaBala = {
        nataUnnata: nataUnnataBala(graha, sunFromTenthPoint),
        paksha: pakshaBala(graha, elongation, benefics),
        tribhaga: tribhagaBala(graha, instant, day),
        varsha: abdaLord(ahargana) === graha ? 15 : 0,
        maasa: masaLord(ahargana) === graha ? 30 : 0,
        vaara: vaaraLord === graha ? 45 : 0,
        hora: horaLord === graha ? 60 : 0,
        ayana: ayanaBala(graha, longitude + ayanamsaDeg, obliquity),
        yuddha: 0,
        total: 0,
      };
      // The Sun and Moon never retrogress: their Chesta Bala comes from the sayana Sun and the Moon's phase.
      const chesta =
        graha === 'Sun'
          ? arc(norm(sun + ayanamsaDeg + 90), 0) / 3
          : graha === 'Moon'
            ? arc(elongation, 0) / 3
            : chestaBala(graha, instant, geoLongitude, longitude, sun);
      const drig =
        SHADBALA_GRAHA_ORDER.filter((other) => other !== graha).reduce((sum, other) => {
          const strength = drishti(longitude - findGraha(chart.grahas, other).longitude, other);
          return sum + (benefics.has(other) ? strength : -strength);
        }, 0) / 4;
      const upToHora = sthana.total + dig + kaala.nataUnnata + kaala.paksha + kaala.tribhaga + kaala.hora;
      return [graha, { graha, sthana, dig, kaala, chesta, drig, upToHora }];
    }),
  );

  // Graha Yuddha: star planets within 1° are at war; the lower longitude wins.
  YUDDHA_GRAHAS.forEach((a, i) =>
    YUDDHA_GRAHAS.slice(i + 1).forEach((b) => {
      const la = findGraha(chart.grahas, a).longitude;
      const lb = findGraha(chart.grahas, b).longitude;
      if (arc(la, lb) >= 1) {
        return;
      }
      const [winner, loser] = la <= lb ? [a, b] : [b, a];
      const magnitude =
        Math.abs(bases.get(a)!.upToHora - bases.get(b)!.upToHora) /
        Math.abs((DISC_DIAMETER_ARCSEC[a] ?? 0) - (DISC_DIAMETER_ARCSEC[b] ?? 0));
      bases.get(winner)!.kaala.yuddha += magnitude;
      bases.get(loser)!.kaala.yuddha -= magnitude;
    }),
  );

  const rows = SHADBALA_GRAHA_ORDER.map((graha): ShadbalaRow => {
    const { sthana, dig, kaala, chesta, drig } = bases.get(graha)!;
    kaala.total =
      kaala.nataUnnata +
      kaala.paksha +
      kaala.tribhaga +
      kaala.varsha +
      kaala.maasa +
      kaala.vaara +
      kaala.hora +
      kaala.ayana +
      kaala.yuddha;
    const naisargika = NAISARGIKA_BALA[graha];
    // The Sun's and Moon's Chesta repeats their Ayana/Paksha Bala, so JHora leaves it out of their totals.
    const chestaInTotal = graha === 'Sun' || graha === 'Moon' ? 0 : chesta;
    const total = sthana.total + dig + kaala.total + chestaInTotal + naisargika + drig;
    const minimum = SHADBALA_MINIMUM_REQUIREMENT[graha];
    return {
      graha,
      sthana,
      dig,
      kaala,
      chesta,
      naisargika,
      drig,
      total,
      rupas: total / 60,
      minimum,
      percent: (total / 60 / minimum) * 100,
      rank: 0,
      ishta: Math.sqrt(sthana.uccha * chesta),
      kashta: Math.sqrt((60 - sthana.uccha) * (60 - chesta)),
    };
  });
  return withRanks(rows, (row) => row.percent);
}

// JHora takes equal bhavas, the ascendant degree being each bhava madhya.
export function buildBhavaBalaRows(chart: D1Chart, shadbala: ShadbalaRow[]): BhavaBalaRow[] {
  const ascendant = chart.ascendantLongitude ?? chart.ascendantRasi * 30;
  const rows = Array.from({ length: 12 }, (_, index): BhavaBalaRow => {
    const house = index + 1;
    const cusp = norm(ascendant + index * 30);
    const rasi = (chart.ascendantRasi + index) % 12;
    const lord = RASI_LORD[rasi];
    const lordBala = shadbala.find((row) => row.graha === lord)?.total ?? 0;
    const group = BHAVA_DIG_BALA_GROUPS.find(({ longitudeRanges }) =>
      longitudeRanges.some(([from, to]) => cusp >= from && cusp < to),
    )!;
    const offset = ((index - group.referenceHouse + 18) % 12) - 6;
    const dig = Math.abs(60 - Math.abs(offset) * 10);
    // Drishti on the bhava madhya: Mercury and Jupiter in full, the other planets a quarter.
    const drishtiBala = chart.grahas
      .filter(({ graha }) => graha !== 'Rahu' && graha !== 'Ketu')
      .reduce((sum, { graha, longitude }) => {
        const curve = drishti(cusp - longitude, graha);
        const strength = graha === 'Mercury' || graha === 'Jupiter' ? curve : curve * 0.25;
        return sum + (BHAVA_DRISHTI_BENEFIC_GRAHAS.includes(graha) ? strength : -strength);
      }, 0);
    const total = lordBala + dig + drishtiBala;
    return { house, rasi, lord, lordBala, dig, drishti: drishtiBala, total, rupas: total / 60, rank: 0 };
  });
  return withRanks(rows, (row) => row.total);
}

function withRanks<T extends { rank: number }>(rows: T[], score: (row: T) => number): T[] {
  const order = [...rows].sort((a, b) => score(b) - score(a));
  return rows.map((row) => ({ ...row, rank: order.indexOf(row) + 1 }));
}
