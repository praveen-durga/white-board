import { Graha } from '../../../services';

// An extra label in a sign (e.g. Arudha padas). badge = fill colour of a pill drawn behind the text, to mark it out.
export type ChartExtraLabel = { rasi: number; text: string; badge?: string };

// Pill behind a badge label, in chart units.
export type LabelBadge = { x: number; y: number; width: number; height: number; fill: string };

export type GrahaLabelPosition = {
  baseText: string;
  isCombust: boolean;
  degreeSuffix: string;
  isOverlay?: boolean;
  graha?: Graha;
  badge?: LabelBadge;
  x: number;
  y: number;
};

export type MarginTextLine = {
  x: number;
  y: number;
  text: string;
};

export type LongitudeArc = { from: number; to: number };

export type RasiHouseRegion = {
  rasi: number;
  polygon: string;
  rasiLabelX: number;
  rasiLabelY: number;
  labelFit: number;
  grahaLabels: GrahaLabelPosition[];
  outerFit: number;
  outerLines: MarginTextLine[];
};
