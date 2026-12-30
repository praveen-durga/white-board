import { Injectable } from '@angular/core';
import type SwissEphemeris from 'swisseph-wasm';
import {
  Ayanamsa,
  D1Chart,
  Graha,
  GrahaPosition,
  KpAyanamsa,
  KpPositions,
  NodeType,
  OuterPlanet,
  VedicDay,
  WesternBody,
  WesternChart,
} from './ephemeris.model';

const SWISSEPH_CDN_URL = 'https://cdn.jsdelivr.net/npm/swisseph-wasm@0.1.0/src/swisseph.js';

const GRAHA_PLANET_IDS: Record<Exclude<Graha, 'Rahu' | 'Ketu'>, number> = {
  Sun: 0,
  Moon: 1,
  Mercury: 2,
  Venus: 3,
  Mars: 4,
  Jupiter: 5,
  Saturn: 6,
};

// Swiss Ephemeris ids for Rahu (the north node); Ketu is always 180° from it.
const NODE_PLANET_IDS: Record<NodeType, number> = { mean: 10, true: 11 };

const OUTER_PLANET_IDS: Record<OuterPlanet, number> = { Uranus: 7, Neptune: 8, Pluto: 9 };

const EPHEMERIS_FLAG_SWISS = 2;
const EPHEMERIS_FLAG_SIDEREAL = 65536;
const EPHEMERIS_FLAG_SPEED = 256;
// calc_ut body id that returns the obliquity of the ecliptic (true, then mean).
const ECLIPTIC_OBLIQUITY_AND_NUTATION = -1;
const RISE_TRANSIT_RISE = 1;
const RISE_TRANSIT_SET = 2;
const DAY_MS = 24 * 60 * 60 * 1000;

// Classical combustion (Asta) orbs in degrees from the Sun - Sun/Rahu/Ketu
// are not subject to combustion, so they're intentionally absent here.
const COMBUSTION_ORB_DEG: Partial<Record<Graha, number>> = {
  Moon: 12,
  Mars: 17,
  Mercury: 14,
  Jupiter: 11,
  Venus: 10,
  Saturn: 15,
};

// Classical mean daily motion (degrees/day) - used only as a per-graha
// reference scale for isFast ("atichari"/unusually fast transit, per
// Sarvatobhadra Chakra's vedha rule), not as the position calculation
// itself. Relative, not a fixed absolute degrees/day cutoff, since grahas'
// normal speeds span two orders of magnitude (Saturn ~0.03/day vs Moon
// ~13/day).
export const MEAN_DAILY_MOTION: Record<Graha, number> = {
  Sun: 0.9856,
  Moon: 13.176,
  Mars: 0.524,
  Mercury: 1.383,
  Jupiter: 0.0831,
  Venus: 1.602,
  Saturn: 0.0334,
  Rahu: 0.0529,
  Ketu: 0.0529,
};

const SIDEREAL_MODE_BY_AYANAMSA: Record<Ayanamsa, number> = {
  lahiri: 1,
  raman: 3,
  kp: 5,
  yukteshwar: 7,
  'fagan-bradley': 0,
  'true-chitra': 27,
};

// Newcomb's precession in arc seconds a year, which all the KP ayanamsa formulas use.
const KP_PRECESSION = 50.2388475;
const JULIAN_YEAR_MS = 365.25 * DAY_MS;
const SIDEREAL_MODE_USER = 255;
// (1 - flattening)² of the Earth, to turn a geographic latitude into a geocentric one.
const GEOCENTRIC_FACTOR = 0.99330546;

// Ayanamsa in degrees by the KP formulas.
const KP_AYANAMSA_FORMULAS: Record<Exclude<KpAyanamsa, 'kp-swiss'>, (datetime: Date) => number> = {
  // S.P. Khullar: counted from (year - 292) + 261/365 years before the start of a year. 24°04'34" on 13 July 2016.
  khullar: (datetime) => {
    const year = datetime.getUTCFullYear();
    const start = Date.UTC(year, 0, 1);
    const yearFraction = (datetime.getTime() - start) / (Date.UTC(year + 1, 0, 1) - start);
    return ((year + yearFraction - (292 - 261 / 365)) * KP_PRECESSION) / 3600;
  },
  // K. Balachandran (KP & Astrology Year Book 2003): 22°22'30" on 15 April 1900, with a small yearly change in the rate.
  'kp-new': (datetime) => {
    const years = (datetime.getTime() - Date.UTC(1900, 3, 15)) / JULIAN_YEAR_MS;
    return 22.375 + (years * KP_PRECESSION + years ** 2 * 0.000111) / 3600;
  },
  // K.S. Krishnamurti's own table (Reader 1): 22°21'50" at the start of 1900, at an even rate.
  'kp-old': (datetime) => {
    const years = (datetime.getTime() - Date.UTC(1899, 11, 31, 12)) / JULIAN_YEAR_MS;
    return 22 + 21 / 60 + (50 + years * KP_PRECESSION) / 3600;
  },
};

type GrahaLongitudeSpeed = { longitude: number; longitudeSpeed: number };

type RawPositions = {
  grahaData: Record<Graha, GrahaLongitudeSpeed>;
  ascendantLongitude: number;
};

@Injectable({ providedIn: 'root' })
export class EphemerisService {
  #swissEphemeris: SwissEphemeris | null = null;
  #initPromise: Promise<SwissEphemeris> | null = null;

  async calculateD1Chart(
    datetime: Date,
    latitude: number,
    longitude: number,
    ayanamsa: Ayanamsa,
    nodeType: NodeType = 'true',
  ): Promise<D1Chart> {
    const { grahaData, ascendantLongitude } = await this.#calculateRawPositions(
      datetime,
      latitude,
      longitude,
      ayanamsa,
      nodeType,
    );

    const grahas = this.#toGrahaPositions(grahaData, this.#toRasi);
    return { ascendantRasi: this.#toRasi(ascendantLongitude), ascendantLongitude, grahas };
  }

  // Sidereal longitudes of all grahas at many moments at once (no houses), for scans over long spans.
  async calculateGrahaLongitudes(
    datetimes: Date[],
    ayanamsa: Ayanamsa,
    nodeType: NodeType = 'true',
  ): Promise<Record<Graha, number>[]> {
    const ephemeris = await this.#getEphemeris();
    ephemeris.set_sid_mode(SIDEREAL_MODE_BY_AYANAMSA[ayanamsa], 0, 0);
    return datetimes.map((datetime) => {
      const grahaData = this.#calculateGrahaData(
        ephemeris,
        this.#toJulianDay(ephemeris, datetime),
        nodeType,
      );
      return Object.fromEntries(
        Object.entries(grahaData).map(([graha, { longitude }]) => [graha, longitude]),
      ) as Record<Graha, number>;
    });
  }

  // The obliquity of the ecliptic and the ayanamsa (sidereal + ayanamsa = tropical) at a moment, which Shadbala's
  // Ayana Bala and the Sun's Chesta Bala need.
  async calculateShadbalaInputs(
    datetime: Date,
    ayanamsa: Ayanamsa,
  ): Promise<{ obliquity: number; ayanamsaDeg: number }> {
    const ephemeris = await this.#getEphemeris();
    ephemeris.set_sid_mode(SIDEREAL_MODE_BY_AYANAMSA[ayanamsa], 0, 0);
    const julianDay = this.#toJulianDay(ephemeris, datetime);
    const [, obliquity] = ephemeris.calc_ut(julianDay, ECLIPTIC_OBLIQUITY_AND_NUTATION, 0);
    return { obliquity, ayanamsaDeg: ephemeris.get_ayanamsa(julianDay) };
  }

  // Sripati house starts (Swiss Ephemeris 'S': Porphyry houses, which split each quadrant between the Ascendant
  // and MC into thirds, with every house starting at the midpoint of two Porphyry cusps). Index 0 is the 1st house.
  async calculateSripatiHouseStarts(
    datetime: Date,
    latitude: number,
    longitude: number,
    ayanamsa: Ayanamsa,
  ): Promise<number[]> {
    const ephemeris = await this.#getEphemeris();
    ephemeris.set_sid_mode(SIDEREAL_MODE_BY_AYANAMSA[ayanamsa], 0, 0);
    const julianDay = this.#toJulianDay(ephemeris, datetime);
    const houses = ephemeris.houses_ex(
      julianDay,
      EPHEMERIS_FLAG_SIDEREAL,
      latitude,
      longitude,
      'S',
    );
    return Array.from(houses.cusps).slice(1, 13);
  }

  // Planets and Placidus cusps by a KP ayanamsa. As KP software does, cusps use the geocentric latitude.
  async calculateKpPositions(
    datetime: Date,
    latitude: number,
    longitude: number,
    kpAyanamsa: KpAyanamsa,
    nodeType: NodeType,
  ): Promise<KpPositions> {
    const ephemeris = await this.#getEphemeris();
    const julianDay = this.#toJulianDay(ephemeris, datetime);
    let ayanamsa: number;
    if (kpAyanamsa === 'kp-swiss') {
      ephemeris.set_sid_mode(SIDEREAL_MODE_BY_AYANAMSA.kp, 0, 0);
      ayanamsa = ephemeris.get_ayanamsa(julianDay);
    } else {
      ayanamsa = KP_AYANAMSA_FORMULAS[kpAyanamsa](datetime);
    }
    ephemeris.set_sid_mode(SIDEREAL_MODE_USER, julianDay, ayanamsa);
    const grahaData = this.#calculateGrahaData(ephemeris, julianDay, nodeType);
    const radians = Math.PI / 180;
    const geocentricLatitude =
      Math.atan(GEOCENTRIC_FACTOR * Math.tan(latitude * radians)) / radians;
    // Tropical cusps less the ayanamsa, as KP software has them: the sidereal flag would also take the
    // nutation (a few arc seconds) out of the cusps, which changes some of their finest divisions.
    const houses = ephemeris.houses_ex(julianDay, 0, geocentricLatitude, longitude, 'P');
    return {
      ayanamsa,
      grahas: this.#toGrahaPositions(grahaData, this.#toRasi),
      outerPlanets: Object.entries(OUTER_PLANET_IDS).map(([planet, planetId]) => {
        const [longitude, , , speed] = ephemeris.calc_ut(
          julianDay,
          planetId,
          EPHEMERIS_FLAG_SWISS | EPHEMERIS_FLAG_SIDEREAL | EPHEMERIS_FLAG_SPEED,
        );
        return { planet: planet as OuterPlanet, longitude, isRetrograde: speed < 0 };
      }),
      cusps: Array.from(houses.cusps)
        .slice(1, 13)
        .map((cusp) => ephemeris.degnorm(cusp - ayanamsa)),
    };
  }

  // Tropical planets, angles and Placidus cusps.
  async calculateWesternChart(
    datetime: Date,
    latitude: number,
    longitude: number,
    nodeType: NodeType,
  ): Promise<WesternChart> {
    const ephemeris = await this.#getEphemeris();
    const julianDay = this.#toJulianDay(ephemeris, datetime);
    const houses = ephemeris.houses_ex(julianDay, 0, latitude, longitude, 'P');
    const planetIds = { ...GRAHA_PLANET_IDS, ...OUTER_PLANET_IDS, Rahu: NODE_PLANET_IDS[nodeType] };
    return {
      ascendant: houses.ascmc[0],
      midheaven: houses.ascmc[1],
      cusps: Array.from(houses.cusps).slice(1, 13),
      bodies: Object.entries(planetIds).map(([body, planetId]) => {
        const [bodyLongitude, , , speed] = ephemeris.calc_ut(
          julianDay,
          planetId,
          EPHEMERIS_FLAG_SWISS | EPHEMERIS_FLAG_SPEED,
        );
        return {
          body: body as WesternBody,
          longitude: bodyLongitude,
          isRetrograde: speed < 0,
        };
      }),
    };
  }

  // Sunrise, sunset and the next sunrise around a birth, with the weekday counted from sunrise.
  async calculateVedicDay(
    datetime: Date,
    latitude: number,
    longitude: number,
    timeZone: string,
  ): Promise<VedicDay> {
    const sunTimesOn = (offsetDays: number) =>
      this.calculateSunriseSunset(
        new Date(datetime.getTime() + offsetDays * DAY_MS),
        latitude,
        longitude,
        timeZone,
      );
    const today = await sunTimesOn(0);
    const [year, month, day] = this.#localDateParts(datetime, timeZone);
    const weekday = new Date(Date.UTC(year, month, day)).getUTCDay();
    if (datetime >= today.sunrise) {
      const tomorrow = await sunTimesOn(1);
      return { ...today, nextSunrise: tomorrow.sunrise, weekday };
    }
    const yesterday = await sunTimesOn(-1);
    return { ...yesterday, nextSunrise: today.sunrise, weekday: (weekday + 6) % 7 };
  }

  // Sunrise and sunset of the birth's local calendar day. rise_trans searches forward, so it starts from that
  // day's midnight rather than from the birth instant.
  async calculateSunriseSunset(
    datetime: Date,
    latitude: number,
    longitude: number,
    timeZone: string,
  ): Promise<{ sunrise: Date; sunset: Date }> {
    const ephemeris = await this.#getEphemeris();
    const midnightUtc = new Date(Date.UTC(...this.#localDateParts(datetime, timeZone)));
    const julianDay = this.#toJulianDay(ephemeris, midnightUtc);
    const geopos = [longitude, latitude, 0];
    const find = (kind: number) =>
      ephemeris.rise_trans(
        julianDay,
        ephemeris.SE_SUN,
        '',
        EPHEMERIS_FLAG_SWISS,
        kind,
        geopos,
        0,
        0,
      );
    const rise = find(RISE_TRANSIT_RISE);
    const set = find(RISE_TRANSIT_SET);
    if (!rise || !set) {
      throw new Error('Unable to calculate sunrise/sunset for the given date and location');
    }
    return {
      sunrise: this.#julianDayToUtcDate(ephemeris, rise[0]),
      sunset: this.#julianDayToUtcDate(ephemeris, set[0]),
    };
  }

  #localDateParts(datetime: Date, timeZone: string): [number, number, number] {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = Object.fromEntries(
      formatter.formatToParts(datetime).map((part) => [part.type, part.value]),
    );
    return [Number(parts['year']), Number(parts['month']) - 1, Number(parts['day'])];
  }

  #julianDayToUtcDate(ephemeris: SwissEphemeris, julianDay: number): Date {
    const utc = ephemeris.jdut1_to_utc(julianDay, ephemeris.SE_GREG_CAL);
    return new Date(Date.UTC(utc.year, utc.month - 1, utc.day, utc.hour, utc.minute, utc.second));
  }

  #toGrahaPositions(
    grahaData: Record<Graha, GrahaLongitudeSpeed>,
    toRasi: (longitude: number) => number,
  ): GrahaPosition[] {
    const sunLongitude = grahaData.Sun.longitude;

    return Object.entries(grahaData).map(([graha, { longitude, longitudeSpeed }]) => {
      const combustionOrb = COMBUSTION_ORB_DEG[graha as Graha];
      const meanDailyMotion = MEAN_DAILY_MOTION[graha as Graha];
      return {
        graha: graha as Graha,
        longitude,
        rasi: toRasi(longitude),
        isRetrograde: longitudeSpeed < 0,
        isCombust:
          combustionOrb !== undefined &&
          this.#angularDistance(longitude, sunLongitude) <= combustionOrb,
        isFast: Math.abs(longitudeSpeed) > meanDailyMotion,
        speed: longitudeSpeed,
      };
    });
  }

  #angularDistance(a: number, b: number): number {
    const diff = Math.abs(a - b) % 360;
    return diff > 180 ? 360 - diff : diff;
  }

  async #calculateRawPositions(
    datetime: Date,
    latitude: number,
    longitude: number,
    ayanamsa: Ayanamsa,
    nodeType: NodeType,
  ): Promise<RawPositions> {
    const ephemeris = await this.#getEphemeris();
    ephemeris.set_sid_mode(SIDEREAL_MODE_BY_AYANAMSA[ayanamsa], 0, 0);
    const julianDay = this.#toJulianDay(ephemeris, datetime);

    const grahaData = this.#calculateGrahaData(ephemeris, julianDay, nodeType);
    const houses = ephemeris.houses_ex(
      julianDay,
      EPHEMERIS_FLAG_SIDEREAL,
      latitude,
      longitude,
      'W',
    );

    return { grahaData, ascendantLongitude: houses.ascmc[0] };
  }

  #calculateGrahaData(
    ephemeris: SwissEphemeris,
    julianDay: number,
    nodeType: NodeType,
  ): Record<Graha, GrahaLongitudeSpeed> {
    const grahaData = {} as Record<Graha, GrahaLongitudeSpeed>;
    const planetIds = { ...GRAHA_PLANET_IDS, Rahu: NODE_PLANET_IDS[nodeType] };
    for (const [graha, planetId] of Object.entries(planetIds)) {
      const [longitude, , , longitudeSpeed] = ephemeris.calc_ut(
        julianDay,
        planetId,
        EPHEMERIS_FLAG_SWISS | EPHEMERIS_FLAG_SIDEREAL | EPHEMERIS_FLAG_SPEED,
      );
      grahaData[graha as Graha] = { longitude, longitudeSpeed };
    }
    grahaData.Ketu = {
      longitude: ephemeris.degnorm(grahaData.Rahu.longitude + 180),
      longitudeSpeed: grahaData.Rahu.longitudeSpeed,
    };
    return grahaData;
  }

  #toJulianDay(ephemeris: SwissEphemeris, datetime: Date): number {
    return ephemeris.julday(
      datetime.getUTCFullYear(),
      datetime.getUTCMonth() + 1,
      datetime.getUTCDate(),
      datetime.getUTCHours() +
        datetime.getUTCMinutes() / 60 +
        (datetime.getUTCSeconds() + datetime.getUTCMilliseconds() / 1000) / 3600,
    );
  }

  #toRasi(longitude: number): number {
    return Math.floor(longitude / 30);
  }

  async #getEphemeris(): Promise<SwissEphemeris> {
    if (this.#swissEphemeris) {
      return this.#swissEphemeris;
    }
    this.#initPromise ??= this.#init();
    return this.#initPromise;
  }

  async #init(): Promise<SwissEphemeris> {
    const { default: SwissEphCtor } = await import(/* @vite-ignore */ SWISSEPH_CDN_URL);
    const ephemeris: SwissEphemeris = new SwissEphCtor();
    await ephemeris.initSwissEph();
    this.#swissEphemeris = ephemeris;
    return ephemeris;
  }
}
