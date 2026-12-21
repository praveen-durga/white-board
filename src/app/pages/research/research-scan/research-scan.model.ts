import { Graha } from '../../../shared/services';

// Natal targets a transit can fall on: a natal planet, or one of the research points' signs
// (rkm = either Rahu–Ketu midpoint, the 4th from Rahu or from Ketu).
export type ScanPoint = 'd22Lagna' | 'd22Moon' | 'n64Lagna' | 'n64Moon' | 'rkm';
export type ScanTarget = Graha | ScanPoint;

export type DashaLevel = 'maha' | 'antar' | 'either';
export type DashaRole = 'badhaka' | 'maraka';

// Transit planet(s) in the given houses counted from a natal reference (Lagna or a planet's sign).
export type TransitFromCondition = {
  kind: 'transitFrom';
  grahas: Graha[];
  from: 'Lagna' | Graha;
  houses: number[];
};

// Transit planet(s) in the same sign as a natal planet or research point.
export type TransitOnCondition = { kind: 'transitOn'; grahas: Graha[]; targets: ScanTarget[] };

// The running dasha and/or antar dasha lord is one of the planets, lords one of the houses
// (counted from Lagna) or holds one of the roles.
export type DashaLordCondition = {
  kind: 'dashaLord';
  level: DashaLevel;
  grahas: Graha[];
  houses: number[];
  roles: DashaRole[];
};

export type ScanCondition = TransitFromCondition | TransitOnCondition | DashaLordCondition;

// A rule is active when any of its conditions holds.
export type ScanRule = { id: string; name: string; conditions: ScanCondition[] };

// expression combines the rules by id, e.g. "2 of (R1, R2, R3) and R6".
export type ScanEngine = { id: string; name: string; rules: ScanRule[]; expression: string };

// One Dasha–Antar period of the scan. rules: what each rule matched during the period (empty = inactive).
export type ScanRow = {
  key: string;
  maha: Graha;
  antar: Graha;
  start: Date;
  end: Date;
  ageFrom: number;
  ageTo: number;
  rules: Record<string, string[]>;
  count: number;
  matches: { start: Date; end: Date }[];
};
