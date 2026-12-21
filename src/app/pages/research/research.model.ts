import { Graha } from '../../shared/services';

// The sensitive points the Research page adds to the charts and the Additional information table.
export type ResearchPointKey = 'd22Lagna' | 'd22Moon' | 'n64Lagna' | 'n64Moon' | 'rahu4' | 'ketu4';

// The points as the toolbar shows and hides them: 22nd Drekkana, 64th Navamsa, Rahu-Ketu midpoints.
export type ResearchGroup = 'd22' | 'n64' | 'rkm';

export type ResearchGroupOption = {
  key: ResearchGroup;
  label: string;
  color: string;
  icon: string;
};

// longitude = the point's D1 longitude; rasi = the sign it marks (D3 sign for the 22nd Drekkana, D9 sign for the
// 64th Navamsa, D1 sign for the nodes' 4th); varga = the chart that sign belongs to.
export type ResearchPoint = {
  key: ResearchPointKey;
  group: ResearchGroup;
  label: string;
  symbol: string;
  color: string;
  longitude: number;
  rasi: number;
  varga: 'D1' | 'D3' | 'D9';
};

// One row of the Additional information table.
export type ResearchPointRow = {
  key: ResearchPointKey;
  label: string;
  symbol: string;
  color: string;
  position: string;
  nakshatra: string;
  sign: string;
  lord: Graha;
};

// Figure coordinates use a 200 x 440 view box; the person's right is the viewer's left.
export type BodyPartSpot = { label: string; x: number; y: number };

export type BodyPlacement = {
  graha: Graha;
  house: number;
  part: BodyPartSpot;
  isMalefic: boolean;
  note: string;
};

export type BodyChip = { graha: Graha; x: number; y: number; isMalefic: boolean; tooltip: string };

export type BodyFigure = {
  key: 'D1' | 'D3';
  title: string;
  subtitle: string;
  placements: BodyPlacement[];
  chips: BodyChip[];
};
