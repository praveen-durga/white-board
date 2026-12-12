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

export type RasiHouseRegion = {
  rasi: number;
  rasiLabelX: number;
  rasiLabelY: number;
  labelFit: number;
  grahaLabels: GrahaLabelPosition[];
  outerFit: number;
  outerLines: MarginTextLine[];
};
