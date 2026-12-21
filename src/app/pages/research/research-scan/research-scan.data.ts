import { Graha } from '../../../shared/services';
import { ScanEngine, ScanPoint } from './research-scan.model';

export const SCAN_ENGINES_KEY = 'white-board:research-engines';

export const SCAN_YEARS = 100;

// Transits are sampled once a week from birth.
export const SCAN_STEP_DAYS = 7;

export const SCAN_POINT_LABELS: Record<ScanPoint, string> = {
  d22Lagna: '22D·L',
  d22Moon: '22D·M',
  n64Lagna: '64N·L',
  n64Moon: '64N·M',
  rkm: 'RKM',
};

export const SCAN_POINT_TITLES: Record<ScanPoint, string> = {
  d22Lagna: '22nd Drekkana from Lagna',
  d22Moon: '22nd Drekkana from Moon',
  n64Lagna: '64th Navamsa from Lagna',
  n64Moon: '64th Navamsa from Moon',
  rkm: 'Rahu–Ketu midpoints (4th from Rahu or Ketu)',
};

export const DASHA_LEVEL_OPTIONS = [
  { value: 'either', label: 'Dasha or Antar' },
  { value: 'maha', label: 'Dasha' },
  { value: 'antar', label: 'Antar' },
] as const;

// Saturn from the natal Moon, named as the classics do.
export const SATURN_FROM_MOON_NAMES: Record<number, string> = {
  12: 'Sade sati (12th)',
  1: 'Sade sati (1st)',
  2: 'Sade sati (2nd)',
  4: 'Ardhashtama Shani',
  8: 'Ashtama Shani',
};

const MALEFIC_TRANSITS: Graha[] = ['Saturn', 'Rahu', 'Ketu'];

export const DEFAULT_ENGINE: ScanEngine = {
  id: 'default',
  name: 'Default',
  expression: '2 of (R1, R2, R3) and R6',
  rules: [
    {
      id: 'R1',
      name: 'Sade sati / Ashtama / Ardhashtama Shani',
      conditions: [
        { kind: 'transitFrom', grahas: ['Saturn'], from: 'Moon', houses: [12, 1, 2, 8, 4] },
      ],
    },
    {
      id: 'R2',
      name: 'Rahu on natal Jupiter / Jupiter on natal Rahu',
      conditions: [
        { kind: 'transitOn', grahas: ['Rahu'], targets: ['Jupiter'] },
        { kind: 'transitOn', grahas: ['Jupiter'], targets: ['Rahu'] },
      ],
    },
    {
      id: 'R3',
      name: '6th / 8th / 12th lord dasha',
      conditions: [
        { kind: 'dashaLord', level: 'either', grahas: [], houses: [6, 8, 12], roles: [] },
      ],
    },
    {
      id: 'R4',
      name: 'Saturn / Rahu dasha',
      conditions: [
        { kind: 'dashaLord', level: 'either', grahas: ['Saturn', 'Rahu'], houses: [], roles: [] },
      ],
    },
    {
      id: 'R5',
      name: 'Badhaka / Maraka dasha',
      conditions: [
        {
          kind: 'dashaLord',
          level: 'either',
          grahas: [],
          houses: [],
          roles: ['badhaka', 'maraka'],
        },
      ],
    },
    {
      id: 'R6',
      name: 'Sa / Ra / Ke on 22D·L, 64N·L or RKM',
      conditions: [
        { kind: 'transitOn', grahas: MALEFIC_TRANSITS, targets: ['d22Lagna', 'n64Lagna', 'rkm'] },
      ],
    },
  ],
};
