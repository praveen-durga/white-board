import { Graha } from '../../shared/services';

export type PgChartStyle = 'north' | 'south';

// The chart section's two board pairs: the birth chart and the selected varga. Each keeps its own drawings and hover state.
export type PgBoardGroup = 'd1' | 'varga';

export type PgGroupShapes = Record<PgBoardGroup, PgShape[]>;

// One line of the birth panchang: value is the main reading, detail a short note under it.
export type PgPanchangRow = { label: string; value: string; detail: string };

// One row of the planet positions table (Lagna first, then the grahas).
export type PgPositionRow = {
  body: string;
  // The planet the row is about (null for the Lagna row).
  graha: Graha | null;
  rasi: string;
  degree: string;
  nakshatra: string;
  pada: number;
  flags: string;
  karaka: string;
  jagradadi: string;
  baladi: string;
  speed: string;
  gati: string;
};

// lagnaRasi null = use the chart's current Lagna (or no sign numbers when there is no chart).
// Parashari: each planet's own aspects (7th for all; Mars 4, 8; Saturn 3, 10; Jupiter, Rahu, Ketu 5, 9).
// Rasi: Jaimini sign aspects. Nadi: 5th, 7th and 9th.
export type PgAspectKind = 'parashari' | 'rasi' | 'nadi';

// The aspect system the chart section draws, or none.
export type PgAspectMode = PgAspectKind | 'none';

// Aspects drawn from one sign of the chart section's boards.
export type PgChartAspect = { kind: PgAspectKind; rasi: number };

// house = 0-based offset from Lagna, so it stays put when the chart's Lagna changes.
export type WbChartAspect = { kind: PgAspectKind; house: number };

export type WbChartStyle = PgChartStyle | 'sudarshana';

// resolvedLagna = the sign actually in the 1st house when rendered (null when unknown, e.g. a blank chart).
// resolvedMoon/resolvedSun, hidePlanets, highlights (0-based houses) and year (running year of life) are Sudarshana only.
export type WbChartMeta = {
  style: WbChartStyle;
  lagnaRasi: number | null;
  resolvedLagna?: number | null;
  resolvedMoon?: number | null;
  resolvedSun?: number | null;
  aspect?: WbChartAspect;
  hidePlanets?: boolean;
  highlights?: number[];
  year?: number;
  hotspots?: WbSudarshanaHotspot[];
};

// Where a planet label sits on a Sudarshana Chakra (400x400 chart grid), so hovering it can show its aspects.
export type WbSudarshanaHotspot = {
  graha: Graha;
  ring: number;
  house: number;
  x: number;
  y: number;
};

// graha = the hovered planet (its outgoing aspects); null = the hovered sign itself (aspects coming into it).
export type WbHoverAspect = { id: number; graha: Graha | null; ring: number; house: number };

export type WbChartRendered = {
  href: string;
  resolvedLagna: number | null;
  resolvedMoon?: number | null;
  resolvedSun?: number | null;
  hotspots?: WbSudarshanaHotspot[];
};

export type WbChartRenderer = (meta: WbChartMeta) => WbChartRendered;

export type RenderedChartAspects = { source: string; lines: RenderedAspect[] };

export type PgTool =
  | 'select'
  | 'line'
  | 'free'
  | 'dotted'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'ellipse'
  | 'polygon'
  | 'text'
  | 'write'
  | 'eraser';

export type PgShapeTool = Exclude<PgTool, 'select' | 'eraser' | 'write'>;

export type ChartPoint = { x: number; y: number };

export type InkPoint = ChartPoint & { t: number };

export type InkShape = { tool: WbStrokeTool; points: ChartPoint[] };

// u/v = offset from the sign cell's centre in half-widths; rasi null = outside every cell, u/v = raw chart x/y.
export type SignPoint = { rasi: number | null; u: number; v: number };

export type PgShape = {
  id: number;
  tool: PgShapeTool;
  points: SignPoint[];
  color: string;
  width: number;
  text?: string;
};

export type PgDraft = Omit<PgShape, 'id'>;

export type RenderedShape = {
  id: number;
  path: string;
  arrowHead: string | null;
  color: string;
  width: number;
  isDotted: boolean;
  text: { x: number; y: number; value: string } | null;
};

export type PgCell = {
  polygon: ChartPoint[];
  centre: ChartPoint;
  halfWidth: number;
  halfHeight: number;
};

export type PgAspect = { rasi: number; aspect: number; grahas: Graha[] };

export type PgAspectView = { graha: Graha; fromRasi: number; aspects: PgAspect[] };

// A planet aspecting a target cell: from = the planet's cell index, aspect = the count from it (inclusive).
export type PgIncomingAspect = { graha: Graha; from: number; aspect: number };

export type RenderedIncomingAspect = RenderedAspect & { key: string; text: string };

export type RenderedAspect = {
  aspect: number;
  // Index of the aspected cell (the zodiac sign on the chart section's boards).
  rasi: number;
  path: string;
  arrowHead: string | null;
  label: ChartPoint;
  cell: string;
};

export type WbTool = PgTool;

export type WbStrokeTool = Exclude<PgShapeTool, 'text'>;

export type WbBox = { x: number; y: number; width: number; height: number };

export type WbItem =
  | { id: number; kind: 'image'; box: WbBox; href: string; chart?: WbChartMeta }
  | {
      id: number;
      kind: 'shape';
      tool: WbStrokeTool;
      points: ChartPoint[];
      color: string;
      width: number;
    }
  | { id: number; kind: 'text'; point: ChartPoint; value: string; color: string; size: number };

export type WbRenderedItem = {
  item: WbItem;
  path: string;
  arrowHead: string | null;
  isDotted: boolean;
  chartAspects: (RenderedChartAspects & { transform: string }) | null;
};

export type WbDrag = {
  mode: 'move' | 'resize';
  start: ChartPoint;
  original: WbItem;
  bounds: WbBox;
  before: WbItem[];
};

export type WbImage = { href: string; width: number; height: number };

export type HandwritingStroke = { addPoint(point: InkPoint): void };

export type HandwritingRecognizer = {
  startDrawing(hints: { recognitionType: 'text'; alternatives: number }): {
    addStroke(stroke: HandwritingStroke): void;
    getPrediction(): Promise<{ text: string }[]>;
  };
  finish(): void;
};

export type HandwritingNavigator = Navigator & {
  createHandwritingRecognizer(constraint: { languages: string[] }): Promise<HandwritingRecognizer>;
};

export type HandwritingGlobal = typeof globalThis & {
  HandwritingStroke: new () => HandwritingStroke;
};
