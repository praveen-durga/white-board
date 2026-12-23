// Shadbala and Bhava Bala tables, ported from bhachakram's shadbala.data.ts (B.V. Raman's Graha and Bhava Balas,
// cross-checked there against Jagannatha Hora).
import { Graha } from '../../shared/services';

export type ShadbalaGraha = Exclude<Graha, 'Rahu' | 'Ketu'>;

export const SHADBALA_GRAHA_ORDER: ShadbalaGraha[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

// Minimum total strength, in rupas, for a graha to count as strong.
export const SHADBALA_MINIMUM_REQUIREMENT: Record<ShadbalaGraha, number> = {
  Sun: 5,
  Moon: 6,
  Mars: 5,
  Mercury: 7,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5,
};

export const NAISARGIKA_BALA: Record<ShadbalaGraha, number> = {
  Saturn: (1 / 7) * 60,
  Mars: (2 / 7) * 60,
  Mercury: (3 / 7) * 60,
  Jupiter: (4 / 7) * 60,
  Venus: (5 / 7) * 60,
  Moon: (6 / 7) * 60,
  Sun: 60,
};

// House (from the ascendant) where each graha has no directional strength.
export const DIG_BALA_WEAKEST_HOUSE: Record<ShadbalaGraha, number> = {
  Jupiter: 7,
  Mercury: 7,
  Sun: 4,
  Mars: 4,
  Moon: 10,
  Venus: 10,
  Saturn: 1,
};

export const OJHAYUGMA_ODD_SIGN_GRAHAS: Graha[] = ['Sun', 'Mars', 'Jupiter', 'Mercury', 'Saturn'];

export const DREKKANA_MALE_GRAHAS: Graha[] = ['Sun', 'Jupiter', 'Mars'];
export const DREKKANA_NEUTRAL_GRAHAS: Graha[] = ['Mercury', 'Saturn'];
export const DREKKANA_FEMALE_GRAHAS: Graha[] = ['Moon', 'Venus'];

export const NATA_UNNATA_DIURNAL_GRAHAS: Graha[] = ['Sun', 'Jupiter', 'Venus'];
export const NATA_UNNATA_NOCTURNAL_GRAHAS: Graha[] = ['Moon', 'Mars', 'Saturn'];

// Bhava Drishti Bala's own benefics (the Moon always counts).
export const BHAVA_DRISHTI_BENEFIC_GRAHAS: Graha[] = ['Moon', 'Mercury', 'Jupiter', 'Venus'];

// Paksha and Drig Bala benefics; the Moon joins them while waxing.
export const BENEFIC_SEED_GRAHAS: Graha[] = ['Jupiter', 'Venus', 'Mercury'];

// JHora's special-aspect overrides of the sphuta drishti curve: [from°, to°, value(angle)].
export const SPECIAL_DRISHTI: Partial<Record<Graha, [number, number, (angle: number) => number][]>> =
  {
    Saturn: [
      [30, 60, (angle) => 2 * (angle - 30)],
      [60, 90, (angle) => 45 + 0.5 * (90 - angle)],
      [270, 300, (angle) => 2 * (300 - angle)],
    ],
    Mars: [
      [90, 120, (angle) => 150 - angle],
      [180, 210, () => 60],
      [210, 240, (angle) => 270 - angle],
    ],
    Jupiter: [
      [90, 120, (angle) => 45 + 0.5 * (angle - 90)],
      [120, 150, (angle) => 2 * (150 - angle)],
      [210, 240, (angle) => 45 + 0.5 * (angle - 210)],
      [240, 270, (angle) => 2 * (270 - angle)],
    ],
  };

export const AYANA_NORTHERN_ADD_GRAHAS: Graha[] = ['Sun', 'Mars', 'Jupiter', 'Venus'];
export const AYANA_SOUTHERN_ADD_GRAHAS: Graha[] = ['Moon', 'Saturn'];

// Bhava Dig Bala sign groups by longitude, each strongest in its reference house (0-indexed).
export const BHAVA_DIG_BALA_GROUPS: { referenceHouse: number; longitudeRanges: [number, number][] }[] = [
  // Nara (human signs)
  {
    referenceHouse: 0,
    longitudeRanges: [
      [60, 90],
      [150, 180],
      [180, 210],
      [240, 255],
      [300, 330],
    ],
  },
  // Jalachara (watery signs)
  {
    referenceHouse: 3,
    longitudeRanges: [
      [90, 120],
      [285, 300],
      [330, 360],
    ],
  },
  // Chatushpada (quadrupeds)
  {
    referenceHouse: 9,
    longitudeRanges: [
      [0, 30],
      [30, 60],
      [120, 150],
      [255, 270],
      [270, 285],
    ],
  },
  // Keeta (Scorpio)
  { referenceHouse: 6, longitudeRanges: [[210, 240]] },
];

export const TRIBHAGA_DAY_LORDS: Graha[] = ['Mercury', 'Sun', 'Saturn'];
export const TRIBHAGA_NIGHT_LORDS: Graha[] = ['Moon', 'Venus', 'Mars'];

// Ahargana epoch JHora anchors the Varsha and Maasa lords to.
export const VARSHA_MAASA_EPOCH = { baseYear: 1951, baseDays: 174 };
export const ABDAHIPATHI_WEEKDAYS = [2, 3, 4, 5, 6, 0, 1];

export const YUDDHA_GRAHAS: ShadbalaGraha[] = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

export const DISC_DIAMETER_ARCSEC: Partial<Record<Graha, number>> = {
  Mars: 9.4,
  Mercury: 6.6,
  Jupiter: 190.4,
  Venus: 16.6,
  Saturn: 158.0,
};

export const MOOLATRIKONA: Partial<Record<Graha, { rasi: number; from: number; to: number }>> = {
  Sun: { rasi: 4, from: 0, to: 20 },
  Moon: { rasi: 1, from: 3, to: 30 },
  Mars: { rasi: 0, from: 0, to: 12 },
  Mercury: { rasi: 5, from: 15, to: 20 },
  Jupiter: { rasi: 8, from: 0, to: 10 },
  Venus: { rasi: 6, from: 0, to: 15 },
  Saturn: { rasi: 10, from: 0, to: 20 },
};

export type Relation = 'greatFriend' | 'friend' | 'neutral' | 'enemy' | 'greatEnemy';

export const NATURAL_RELATION: Record<ShadbalaGraha, Partial<Record<Graha, Relation>>> = {
  Sun: { Moon: 'friend', Mars: 'friend', Jupiter: 'friend', Mercury: 'neutral', Venus: 'enemy', Saturn: 'enemy' },
  Moon: { Sun: 'friend', Mercury: 'friend', Mars: 'neutral', Jupiter: 'neutral', Venus: 'neutral', Saturn: 'neutral' },
  Mars: { Sun: 'friend', Moon: 'friend', Jupiter: 'friend', Venus: 'neutral', Saturn: 'neutral', Mercury: 'enemy' },
  Mercury: { Sun: 'friend', Venus: 'friend', Mars: 'neutral', Jupiter: 'neutral', Saturn: 'neutral', Moon: 'enemy' },
  Jupiter: { Sun: 'friend', Moon: 'friend', Mars: 'friend', Saturn: 'neutral', Mercury: 'enemy', Venus: 'enemy' },
  Venus: { Mercury: 'friend', Saturn: 'friend', Mars: 'neutral', Jupiter: 'neutral', Sun: 'enemy', Moon: 'enemy' },
  Saturn: { Mercury: 'friend', Venus: 'friend', Jupiter: 'neutral', Sun: 'enemy', Moon: 'enemy', Mars: 'enemy' },
};

export const TEMPORARY_FRIEND_HOUSES = [2, 3, 4, 10, 11, 12];

export const DIGNITY_POINTS: Record<'moolatrikona' | 'own' | Relation, number> = {
  moolatrikona: 45,
  own: 30,
  greatFriend: 22.5,
  friend: 15,
  neutral: 7.5,
  enemy: 3.75,
  greatEnemy: 1.875,
};
