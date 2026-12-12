import { Graha } from '../../../services';

export type GrahaLabelPosition = {
  baseText: string;
  isCombust: boolean;
  degreeSuffix: string;
  isOverlay?: boolean;
  graha?: Graha;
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
