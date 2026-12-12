// Jaimini: Arudha padas (AL, A2-A11, UL), Karakamsha and Hora Lagnas, and the 7 chara karakas.
import { D1Chart, Graha } from '../../../shared/services';
import { calculateD9Rasi, RASI_LORD } from '../../../shared/utils';
import { EXALTATION_LONGITUDE } from '../pg.data';

// 7-karaka scheme: Sun to Saturn (no Rahu), ranked by degrees within the sign, highest first.
const KARAKA_GRAHAS: Graha[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const KARAKA_NAMES = ['AK', 'AmK', 'BK', 'MK', 'PK', 'GK', 'DK'];

// Scorpio and Aquarius each have a second lord in Jaimini.
const CO_LORD: Partial<Record<number, Graha>> = { 7: 'Ketu', 10: 'Rahu' };

const degreeInSign = (longitude: number) => (((longitude % 360) + 360) % 360) % 30;

export function charaKarakas(chart: D1Chart): Partial<Record<Graha, string>> {
  const ranked = chart.grahas
    .filter(({ graha }) => KARAKA_GRAHAS.includes(graha))
    .sort((a, b) => degreeInSign(b.longitude) - degreeInSign(a.longitude));
  return Object.fromEntries(ranked.map(({ graha }, i) => [graha, KARAKA_NAMES[i]]));
}

// Sign that stands for the lord of `rasi`. For a dual-lorded sign: a lord sitting in the sign
// defers to the other one; then the lord with more planets beside it, then the exalted one, then
// the one further advanced in its sign.
function lordRasi(chart: D1Chart, rasi: number): number {
  const rasiOf = (graha: Graha) => chart.grahas.find((position) => position.graha === graha)!;
  const lords = [RASI_LORD[rasi], CO_LORD[rasi]]
    .filter((graha): graha is Graha => !!graha)
    .map(rasiOf);
  if (lords.length === 1) {
    return lords[0].rasi;
  }
  const outside = lords.filter((position) => position.rasi !== rasi);
  if (outside.length !== 2) {
    return outside[0]?.rasi ?? rasi;
  }
  const company = (at: number) => chart.grahas.filter((position) => position.rasi === at).length;
  const isExalted = ({ graha, rasi: at }: (typeof lords)[number]) =>
    Math.floor(EXALTATION_LONGITUDE[graha] / 30) === at;
  const [a, b] = outside;
  if (company(a.rasi) !== company(b.rasi)) {
    return company(a.rasi) > company(b.rasi) ? a.rasi : b.rasi;
  }
  if (isExalted(a) !== isExalted(b)) {
    return isExalted(a) ? a.rasi : b.rasi;
  }
  return degreeInSign(a.longitude) >= degreeInSign(b.longitude) ? a.rasi : b.rasi;
}

export type JaiminiPoint = { rasi: number; name: string };

// Arudha of each house: as far from the lord as the lord is from the house. A pada landing on
// the house itself or on its 7th moves to the 10th from the house. The 12th's pada is the
// Upapada Lagna (UL).
export function arudhaPadas(chart: D1Chart): JaiminiPoint[] {
  return Array.from({ length: 12 }, (_, house) => {
    const rasi = (chart.ascendantRasi + house) % 12;
    const lord = lordRasi(chart, rasi);
    let pada = (lord + ((lord - rasi + 12) % 12)) % 12;
    if (pada === rasi || pada === (rasi + 6) % 12) {
      pada = (rasi + 9) % 12;
    }
    return { rasi: pada, name: house === 0 ? 'AL' : house === 11 ? 'UL' : `A${house + 1}` };
  });
}

// Karakamsha Lagna (KL): the Navamsa sign of the Atmakaraka.
export function karakamshaRasi(chart: D1Chart): number | null {
  const karakas = charaKarakas(chart);
  const atmakaraka = chart.grahas.find(({ graha }) => karakas[graha] === 'AK');
  return atmakaraka ? calculateD9Rasi(atmakaraka.longitude) : null;
}

// Hora Lagna (HL): starts at the Sun's longitude at sunrise and moves one sign (30°) per hour.
// The Sun at sunrise is worked back from its birth position and daily speed.
export function horaLagnaLongitude(chart: D1Chart, birth: Date, sunrise: Date): number | null {
  const sun = chart.grahas.find(({ graha }) => graha === 'Sun');
  if (!sun) {
    return null;
  }
  const hours = (birth.getTime() - sunrise.getTime()) / 3_600_000;
  const sunAtSunrise = sun.longitude - (sun.speed * hours) / 24;
  return (((sunAtSunrise + hours * 30) % 360) + 360) % 360;
}

// Points in the same sign share one label, e.g. "AL A7 HL".
export function groupJaiminiLabels(points: JaiminiPoint[]): { rasi: number; text: string }[] {
  const bySign = new Map<number, string[]>();
  for (const { rasi, name } of points) {
    bySign.set(rasi, [...(bySign.get(rasi) ?? []), name]);
  }
  return [...bySign].map(([rasi, names]) => ({ rasi, text: names.join(' ') }));
}
