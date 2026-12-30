export type Graha = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

// Rahu/Ketu as the mean (always retrograde) or true (osculating, sometimes direct) lunar node.
export type NodeType = 'mean' | 'true';

export type Ayanamsa = 'lahiri' | 'raman' | 'kp' | 'yukteshwar' | 'fagan-bradley' | 'true-chitra';

export type GrahaPosition = {
  graha: Graha;
  longitude: number;
  rasi: number;
  isRetrograde: boolean;
  isCombust: boolean;
  isFast: boolean;
  // Daily motion in degrees (negative = retrograde).
  speed: number;
};

export type D1Chart = {
  ascendantRasi: number;
  ascendantLongitude?: number;
  grahas: GrahaPosition[];
};

export type SunTimes = {
  sunrise: Date;
  sunset: Date;
  nextSunrise: Date;
};

// The Vedic day a moment falls in: it runs from one sunrise to the next, so a birth before sunrise belongs to the
// previous weekday. weekday 0 = Sunday.
export type VedicDay = SunTimes & { weekday: number };

// The ayanamsas KP astrologers choose from.
export type KpAyanamsa = 'khullar' | 'kp-new' | 'kp-old' | 'kp-swiss';

export type OuterPlanet = 'Uranus' | 'Neptune' | 'Pluto';

// What the KP (Krishnamurti Paddhati) tables are worked out from.
export type KpPositions = {
  // Degrees.
  ayanamsa: number;
  grahas: GrahaPosition[];
  outerPlanets: { planet: OuterPlanet; longitude: number; isRetrograde: boolean }[];
  // Placidus cusps, 1st house first.
  cusps: number[];
};
