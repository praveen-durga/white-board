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

// What the KP (Krishnamurti Paddhati) tables are worked out from: sidereal positions by the Khullar
// ayanamsa, with the true node.
export type KpPositions = {
  // Degrees.
  ayanamsa: number;
  grahas: GrahaPosition[];
  // Placidus cusps, 1st house first.
  cusps: number[];
};
