// Body figure data, ported from bhachakram's Body page (pages/body/body.data.ts).
import { Graha, NodeType } from '../../shared/services';
import {
  BodyPartSpot,
  ResearchGroup,
  ResearchGroupOption,
  ResearchPointKey,
} from './research.model';

// Varga shown beside D1 when the page opens.
export const RESEARCH_DEFAULT_VARGA = 'D3';

// Rahu/Ketu node type the page opens with, and imported profiles take when the CSV has none.
export const RESEARCH_DEFAULT_NODE_TYPE: NodeType = 'mean';

// Saved Research profiles (Research only; the Whiteboard keeps none).
export const RESEARCH_PROFILES_KEY = 'white-board:research-profiles';

// Toolbar toggles; color fills the symbols' badges on the charts. icon = SVG path data on a 24x24 stroked grid.
export const RESEARCH_GROUPS: ResearchGroupOption[] = [
  { key: 'd22', label: '22nd Drekkana', color: '#d9480f', icon: 'M12 4l8.5 15h-17zM7.8 12.5h8.4' },
  {
    key: 'n64',
    label: '64th Navamsa',
    color: '#7048e8',
    icon: 'M5 5h14v14H5zM9.7 5v14M14.3 5v14M5 9.7h14M5 14.3h14',
  },
  {
    key: 'rkm',
    label: 'Rahu–Ketu midpoint',
    color: '#0c8599',
    icon: 'M4 20L20 4M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z',
  },
];

export const RESEARCH_POINT_GROUP: Record<ResearchPointKey, ResearchGroup> = {
  d22Lagna: 'd22',
  d22Moon: 'd22',
  n64Lagna: 'n64',
  n64Moon: 'n64',
  rahu4: 'rkm',
  ketu4: 'rkm',
};

// Chart symbols of the research points, explained in the legend under the charts.
export const RESEARCH_SYMBOLS: Record<ResearchPointKey, string> = {
  d22Lagna: '22D·L',
  d22Moon: '22D·M',
  n64Lagna: '64N·L',
  n64Moon: '64N·M',
  rahu4: 'RKM',
  ketu4: 'RKM',
};

export const RESEARCH_LABELS: Record<ResearchPointKey, string> = {
  d22Lagna: '22nd Drekkana from Lagna',
  d22Moon: '22nd Drekkana from Moon',
  n64Lagna: '64th Navamsa from Lagna',
  n64Moon: '64th Navamsa from Moon',
  rahu4: '4th from Rahu (node midpoint)',
  ketu4: '4th from Ketu (node midpoint)',
};

// 21 drekkanas of 10° and 63 navamsas of 3°20' are both 210°: the 22nd Drekkana and the 64th Navamsa fall at the
// same degree in the 8th sign from the starting point.
export const RESEARCH_OFFSET = 210;

// The 4th from a node is 90° on, the midpoint of the Rahu–Ketu axis.
export const NODE_MIDPOINT_OFFSET = 90;

const spot = (label: string, x: number, y: number): BodyPartSpot => ({ label, x, y });

// D1 Kalapurusha: house from Lagna -> body region (BPHS).
export const KALAPURUSHA_PARTS: Record<number, BodyPartSpot> = {
  1: spot('Head', 100, 18),
  2: spot('Face', 100, 44),
  3: spot('Neck, shoulders, arms', 100, 84),
  4: spot('Chest, heart', 100, 116),
  5: spot('Upper abdomen', 100, 146),
  6: spot('Navel, waist', 100, 178),
  7: spot('Lower abdomen', 100, 200),
  8: spot('Private parts', 100, 224),
  9: spot('Thighs', 80, 265),
  10: spot('Knees', 80, 310),
  11: spot('Shins', 80, 355),
  12: spot('Feet', 80, 405),
};

// Brihat Jataka drekkana body parts; index 0 = head zone, 1 = neck-navel, 2 = navel-feet.
// Houses 2-6 are the right side, 8-12 the left.
export const DREKKANA_PARTS: Record<number, BodyPartSpot>[] = [
  {
    1: spot('Head', 100, 18),
    2: spot('Right eye', 91, 34),
    3: spot('Right ear', 78, 38),
    4: spot('Right nostril', 97, 43),
    5: spot('Right cheek', 87, 44),
    6: spot('Right jaw', 89, 52),
    7: spot('Mouth', 100, 50),
    8: spot('Left jaw', 111, 52),
    9: spot('Left cheek', 113, 44),
    10: spot('Left nostril', 103, 43),
    11: spot('Left ear', 122, 38),
    12: spot('Left eye', 109, 34),
  },
  {
    1: spot('Neck', 100, 80),
    2: spot('Right shoulder', 70, 94),
    3: spot('Right arm', 52, 140),
    4: spot('Right side', 76, 152),
    5: spot('Right chest (heart side)', 86, 116),
    6: spot('Right belly', 88, 160),
    7: spot('Navel', 100, 178),
    8: spot('Left belly', 112, 160),
    9: spot('Left chest (heart)', 114, 116),
    10: spot('Left side', 124, 152),
    11: spot('Left arm', 148, 140),
    12: spot('Left shoulder', 130, 94),
  },
  {
    1: spot('Pelvis (bladder)', 100, 202),
    2: spot('Right genital side', 84, 220),
    3: spot('Right testicle / groin', 84, 240),
    4: spot('Right thigh', 80, 265),
    5: spot('Right knee', 80, 310),
    6: spot('Right calf', 80, 355),
    7: spot('Feet', 100, 412),
    8: spot('Left calf', 120, 355),
    9: spot('Left knee', 120, 310),
    10: spot('Left thigh', 120, 265),
    11: spot('Left testicle / groin', 116, 240),
    12: spot('Left genital side', 116, 220),
  },
];

export const BODY_MALEFICS: Graha[] = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];

// Classical cause of a wound/mark by the planet (Saravali).
export const MARK_CAUSE: Partial<Record<Graha, string>> = {
  Sun: 'wood or animals',
  Moon: 'horned animals or water',
  Mars: 'fire, weapon or poison',
  Mercury: 'a fall (earth)',
  Saturn: 'stone or disease',
  Rahu: 'serpent or poison',
};

// Naisargika friends (BPHS), for whether a D3 mark is from birth.
export const NATURAL_FRIENDS: Partial<Record<Graha, Graha[]>> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

// Chip spacing when several planets share a body part.
export const BODY_CHIP_SPREAD = 21;
