import { D1Chart, Graha } from '../../shared/services';
import { ChartExtraLabel } from '../../shared/ui';
import {
  calculateD3Rasi,
  calculateD9Rasi,
  findGraha,
  formatDegreeInRasi,
  GRAHA_ORDER,
  RASI_LORD,
  RASI_NAMES,
} from '../../shared/utils';
import { EXALTATION_LONGITUDE, NAKSHATRA_NAMES, NAKSHATRA_SPAN } from '../pg/pg.data';
import {
  BODY_CHIP_SPREAD,
  BODY_MALEFICS,
  DREKKANA_PARTS,
  DREKKANA_ZONE_LABELS,
  KALAPURUSHA_PARTS,
  MARK_CAUSE,
  NATURAL_FRIENDS,
  NODE_MIDPOINT_OFFSET,
  RESEARCH_GROUPS,
  RESEARCH_POINT_GROUP,
  RESEARCH_LABELS,
  RESEARCH_OFFSET,
  RESEARCH_SYMBOLS,
} from './research.data';
import {
  BodyChip,
  BodyFigure,
  BodyPartSpot,
  BodyPlacement,
  ResearchGroup,
  ResearchPoint,
  ResearchPointKey,
  ResearchPointRow,
} from './research.model';

const norm = (value: number) => ((value % 360) + 360) % 360;

const d1Rasi = (longitude: number) => Math.floor(norm(longitude) / 30);

const groupColor = (group: ResearchGroup) =>
  RESEARCH_GROUPS.find(({ key }) => key === group)!.color;

const badge = ({ rasi, symbol, color }: Pick<ResearchPoint, 'rasi' | 'symbol' | 'color'>) => ({
  rasi,
  text: symbol,
  badge: color,
});

function point(
  key: ResearchPointKey,
  longitude: number,
  varga: ResearchPoint['varga'],
): ResearchPoint {
  const at = norm(longitude);
  const toRasi = varga === 'D3' ? calculateD3Rasi : varga === 'D9' ? calculateD9Rasi : d1Rasi;
  const group = RESEARCH_POINT_GROUP[key];
  return {
    key,
    group,
    label: RESEARCH_LABELS[key],
    symbol: RESEARCH_SYMBOLS[key],
    color: groupColor(group),
    longitude: at,
    rasi: toRasi(at),
    varga,
  };
}

// 22nd Drekkana and 64th Navamsa from the (actual) Lagna and the Moon, and the 4th from Rahu and Ketu.
export function researchPoints(chart: D1Chart): ResearchPoint[] {
  const lagna = chart.ascendantLongitude ?? chart.ascendantRasi * 30;
  const moon = findGraha(chart.grahas, 'Moon').longitude;
  const rahu = findGraha(chart.grahas, 'Rahu').longitude;
  const ketu = findGraha(chart.grahas, 'Ketu').longitude;
  return [
    point('d22Lagna', lagna + RESEARCH_OFFSET, 'D3'),
    point('d22Moon', moon + RESEARCH_OFFSET, 'D3'),
    point('n64Lagna', lagna + RESEARCH_OFFSET, 'D9'),
    point('n64Moon', moon + RESEARCH_OFFSET, 'D9'),
    point('rahu4', rahu + NODE_MIDPOINT_OFFSET, 'D1'),
    point('ketu4', ketu + NODE_MIDPOINT_OFFSET, 'D1'),
  ];
}

export function researchRows(points: ResearchPoint[]): ResearchPointRow[] {
  return points.map(({ key, label, symbol, color, longitude, rasi, varga }) => ({
    key,
    label,
    symbol,
    color,
    position: `${RASI_NAMES[d1Rasi(longitude)]} ${formatDegreeInRasi(longitude)}`,
    nakshatra: NAKSHATRA_NAMES[Math.floor(longitude / NAKSHATRA_SPAN)],
    sign: varga === 'D1' ? RASI_NAMES[rasi] : `${RASI_NAMES[rasi]} (${varga})`,
    lord: RASI_LORD[rasi],
  }));
}

// Chart symbols for the D1 boards: every shown point at the sign it marks.
export function d1ResearchLabels(
  points: ResearchPoint[],
  shown: ResearchGroup[],
): ChartExtraLabel[] {
  return points.filter(({ group }) => shown.includes(group)).map(badge);
}

// Chart symbols for the varga boards: the 4th from the nodes counted in that chart, and the 22nd Drekkana or
// 64th Navamsa signs when the varga is D3 or D9.
export function vargaResearchLabels(
  points: ResearchPoint[],
  varga: D1Chart,
  vargaKey: string,
  shown: ResearchGroup[],
): ChartExtraLabel[] {
  const nodeFourth = (graha: Graha, key: ResearchPointKey) =>
    badge({
      rasi: (findGraha(varga.grahas, graha).rasi + 3) % 12,
      symbol: RESEARCH_SYMBOLS[key],
      color: groupColor('rkm'),
    });
  return [
    ...points.filter((item) => item.varga === vargaKey && shown.includes(item.group)).map(badge),
    ...(shown.includes('rkm') ? [nodeFourth('Rahu', 'rahu4'), nodeFourth('Ketu', 'ketu4')] : []),
  ];
}

// Body figures, ported from bhachakram's Body page (pages/body/body.util.ts).
const houseFrom = (rasi: number, ascendantRasi: number) => ((rasi - ascendantRasi + 12) % 12) + 1;

function isFromBirth(graha: Graha, rasi: number): boolean {
  const lord = RASI_LORD[rasi];
  return (
    lord === graha ||
    Math.floor(EXALTATION_LONGITUDE[graha] / 30) === rasi ||
    (NATURAL_FRIENDS[graha]?.includes(lord) ?? false)
  );
}

function markNote(graha: Graha, rasi: number, isMalefic: boolean): string {
  const timing = isFromBirth(graha, rasi) ? 'from birth' : 'acquired later';
  const cause = MARK_CAUSE[graha];
  return isMalefic
    ? `Scar / injury${cause ? ` (by ${cause})` : ''}, ${timing}`
    : `Mole / birthmark, ${timing}`;
}

function buildPlacements(
  chart: D1Chart,
  rasiOf: (longitude: number) => number,
  ascendantRasi: number,
  partFor: (house: number) => BodyPartSpot,
  noteFor: (graha: Graha, rasi: number, isMalefic: boolean) => string,
): BodyPlacement[] {
  return GRAHA_ORDER.map((graha) => {
    const rasi = rasiOf(findGraha(chart.grahas, graha).longitude);
    const house = houseFrom(rasi, ascendantRasi);
    const isMalefic = BODY_MALEFICS.includes(graha);
    return { graha, house, part: partFor(house), isMalefic, note: noteFor(graha, rasi, isMalefic) };
  });
}

function buildChips(placements: BodyPlacement[]): BodyChip[] {
  return placements.map((placement) => {
    const sameSpot = placements.filter((other) => other.part === placement.part);
    const index = sameSpot.indexOf(placement);
    return {
      graha: placement.graha,
      x: placement.part.x + (index - (sameSpot.length - 1) / 2) * BODY_CHIP_SPREAD,
      y: placement.part.y,
      isMalefic: placement.isMalefic,
      tooltip: `${placement.graha} – ${placement.part.label}: ${placement.note}`,
    };
  });
}

export function buildBodyFigures(chart: D1Chart): BodyFigure[] {
  const lagna = chart.ascendantLongitude ?? chart.ascendantRasi * 30;
  const zone = Math.floor((lagna % 30) / 10);
  const d3AscendantRasi = calculateD3Rasi(lagna);

  const d1 = buildPlacements(
    chart,
    d1Rasi,
    chart.ascendantRasi,
    (house) => KALAPURUSHA_PARTS[house],
    (graha, _rasi, isMalefic) =>
      isMalefic
        ? `${graha} afflicts this region – weakness, disease or injury-prone`
        : `${graha} protects and strengthens this region`,
  );
  const d3 = buildPlacements(
    chart,
    calculateD3Rasi,
    d3AscendantRasi,
    (house) => DREKKANA_PARTS[zone][house],
    markNote,
  );

  return [
    {
      key: 'D1',
      title: 'D1 – Kalapurusha',
      subtitle: `Lagna ${RASI_NAMES[chart.ascendantRasi]}; houses mapped head (1st) to feet (12th)`,
      placements: d1,
      chips: buildChips(d1),
    },
    {
      key: 'D3',
      title: 'D3 – Drekkana',
      subtitle: `D3 Lagna ${RASI_NAMES[d3AscendantRasi]}; Lagna in drekkana ${zone + 1} → ${DREKKANA_ZONE_LABELS[zone]} zone`,
      placements: d3,
      chips: buildChips(d3),
    },
  ];
}
