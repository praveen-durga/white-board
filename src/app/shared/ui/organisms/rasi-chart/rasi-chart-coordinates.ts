import { ChartStyle } from '../../../models';

export const NORTH_REGION_POLYGONS = [
  '200,0 300,100 200,200 100,100',
  '400,0 200,0 300,100',
  '400,0 400,200 300,100',
  '400,200 300,100 200,200 300,300',
  '400,200 400,400 300,300',
  '400,400 200,400 300,300',
  '200,400 300,300 200,200 100,300',
  '0,400 200,400 100,300',
  '0,200 0,400 100,300',
  '0,200 100,100 200,200 100,300',
  '0,0 0,200 100,100',
  '0,0 200,0 100,100',
];

// [x, y] — where each region's rasi number is placed.
export const NORTH_RASI_LABEL_POSITIONS: [number, number][] = [
  [200, 18],
  [370, 18],
  [385, 35],
  [385, 205],
  [385, 375],
  [305, 320],
  [200, 380],
  [30, 392],
  [15, 365],
  [15, 205],
  [15, 40],
  [30, 20],
];

// South Indian chart: fixed 4x4 grid, center 2x2 merged/empty, 12 outer
// 100x100 cells. Array position here is NOT "relative to Ascendant" like
// north's — it's indexed directly by rasi (0=Aries..11=Pisces), since South
// Indian rasi positions are fixed and never rotate. Cell order below follows
// the standard clockwise-from-Aries convention (Aries at row 0 col 1, Pisces
// at row 0 col 0): https://en.wikipedia.org/wiki/Kundali_(astrology).
export const SOUTH_REGION_POLYGONS = [
  '100,0 200,0 200,100 100,100', // Aries
  '200,0 300,0 300,100 200,100', // Taurus
  '300,0 400,0 400,100 300,100', // Gemini
  '300,100 400,100 400,200 300,200', // Cancer
  '300,200 400,200 400,300 300,300', // Leo
  '300,300 400,300 400,400 300,400', // Virgo
  '200,300 300,300 300,400 200,400', // Libra
  '100,300 200,300 200,400 100,400', // Scorpio
  '0,300 100,300 100,400 0,400', // Sagittarius
  '0,200 100,200 100,300 0,300', // Capricorn
  '0,100 100,100 100,200 0,200', // Aquarius
  '0,0 100,0 100,100 0,100', // Pisces
];

// [x, y] per rasi (same fixed order as SOUTH_REGION_POLYGONS) — near each
// cell's top-left corner. Placeholder positions, meant to be fine-tuned.
export const SOUTH_RASI_LABEL_POSITIONS: [number, number][] = [
  [115, 18], // Aries
  [215, 18], // Taurus
  [315, 18], // Gemini
  [385, 118], // Cancer
  [385, 218], // Leo
  [385, 318], // Virgo
  [285, 388], // Libra
  [185, 388], // Scorpio
  [15, 388], // Sagittarius
  [15, 288], // Capricorn
  [15, 118], // Aquarius
  [15, 18], // Pisces
];

// When transit planets are shown, the chart grows a band OUTER_MARGIN wide on
// every side (see rasi-chart.component.html's expanded viewBox). Divider lines
// split that band into one section per house, so each transit planet sits just
// outside the house it is transiting: north extends the box corners
// diagonally and fans a V out from each diamond tip; south extends the grid
// lines straight out.
export const OUTER_MARGIN = 70;
const M = OUTER_MARGIN;
const FAR = 400 + M;
// Half-width, at the outer border, of the V that fans out from a diamond tip.
const V = 55;

// Band section per north position (same order as NORTH_REGION_POLYGONS).
export const NORTH_MARGIN_POLYGONS = [
  `200,0 ${200 + V},${-M} ${200 - V},${-M}`,
  `400,0 ${FAR},${-M} ${200 + V},${-M} 200,0`,
  `400,0 400,200 ${FAR},${200 - V} ${FAR},${-M}`,
  `400,200 ${FAR},${200 - V} ${FAR},${200 + V}`,
  `400,200 400,400 ${FAR},${FAR} ${FAR},${200 + V}`,
  `400,400 200,400 ${200 + V},${FAR} ${FAR},${FAR}`,
  `200,400 ${200 + V},${FAR} ${200 - V},${FAR}`,
  `0,400 200,400 ${200 - V},${FAR} ${-M},${FAR}`,
  `0,200 0,400 ${-M},${FAR} ${-M},${200 + V}`,
  `0,200 ${-M},${200 + V} ${-M},${200 - V}`,
  `0,0 0,200 ${-M},${200 - V} ${-M},${-M}`,
  `0,0 200,0 ${200 - V},${-M} ${-M},${-M}`,
];

// Where transit labels go per rasi. A corner cell's band section is an L;
// its labels use the arm along the top or bottom edge, corner square included.
export const SOUTH_MARGIN_POLYGONS = [
  `100,${-M} 200,${-M} 200,0 100,0`, // Aries
  `200,${-M} 300,${-M} 300,0 200,0`, // Taurus
  `300,${-M} ${FAR},${-M} ${FAR},0 300,0`, // Gemini
  `400,100 ${FAR},100 ${FAR},200 400,200`, // Cancer
  `400,200 ${FAR},200 ${FAR},300 400,300`, // Leo
  `300,400 ${FAR},400 ${FAR},${FAR} 300,${FAR}`, // Virgo
  `200,400 300,400 300,${FAR} 200,${FAR}`, // Libra
  `100,400 200,400 200,${FAR} 100,${FAR}`, // Scorpio
  `${-M},400 100,400 100,${FAR} ${-M},${FAR}`, // Sagittarius
  `${-M},200 0,200 0,300 ${-M},300`, // Capricorn
  `${-M},100 0,100 0,200 ${-M},200`, // Aquarius
  `${-M},${-M} 100,${-M} 100,0 ${-M},0`, // Pisces
];

type Line = [number, number, number, number];

const NORTH_MARGIN_LINES: Line[] = [
  [0, 0, -M, -M],
  [400, 0, FAR, -M],
  [400, 400, FAR, FAR],
  [0, 400, -M, FAR],
  ...[
    [200, 0, 0, -1],
    [400, 200, 1, 0],
    [200, 400, 0, 1],
    [0, 200, -1, 0],
  ].flatMap(([x, y, dx, dy]): Line[] => [
    [x, y, x + dx * M + dy * V, y + dy * M + dx * V],
    [x, y, x + dx * M - dy * V, y + dy * M - dx * V],
  ]),
];

const SOUTH_MARGIN_LINES: Line[] = [100, 200, 300].flatMap((at): Line[] => [
  [at, 0, at, -M],
  [at, 400, at, FAR],
  [0, at, -M, at],
  [400, at, FAR, at],
]);

// east geometry is not designed yet (awaiting reference images) — it
// temporarily aliases north's layout so the chartStyle input has something
// to render rather than being unusable.
export const REGION_POLYGONS_BY_STYLE: Record<ChartStyle, string[]> = {
  north: NORTH_REGION_POLYGONS,
  south: SOUTH_REGION_POLYGONS,
  east: NORTH_REGION_POLYGONS,
};

export const RASI_LABEL_POSITIONS_BY_STYLE: Record<ChartStyle, [number, number][]> = {
  north: NORTH_RASI_LABEL_POSITIONS,
  south: SOUTH_RASI_LABEL_POSITIONS,
  east: NORTH_RASI_LABEL_POSITIONS,
};

export const MARGIN_POLYGONS_BY_STYLE: Record<ChartStyle, string[]> = {
  north: NORTH_MARGIN_POLYGONS,
  south: SOUTH_MARGIN_POLYGONS,
  east: NORTH_MARGIN_POLYGONS,
};

export const MARGIN_LINES_BY_STYLE: Record<ChartStyle, Line[]> = {
  north: NORTH_MARGIN_LINES,
  south: SOUTH_MARGIN_LINES,
  east: NORTH_MARGIN_LINES,
};
