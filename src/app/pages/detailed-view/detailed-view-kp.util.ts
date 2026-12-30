import { Graha, KpPositions, OuterPlanet } from '../../shared/services';
import { GRAHA_ORDER, RASI_LORD } from '../../shared/utils';
import { NAKSHATRA_LORD_CYCLE, NAKSHATRA_SPAN } from '../pg/pg.data';
import { VIMSHOTTARI_YEARS } from './detailed-view-dasha.util';

// The KP tables as KP software lays them out. The rules were checked
// against its published sample reports.

export type KpBody = Graha | 'Fortuna';

export type KpLords = {
  sign: Graha;
  star: Graha;
  sub: Graha;
  subSub: Graha;
  sookshma: Graha;
  prana: Graha;
  // How much of the sub-sub and of the prana the point has crossed, in percent.
  subSubPercent: number;
  pranaPercent: number;
};

export type KpPlanet = {
  body: KpBody;
  longitude: number;
  isRetrograde: boolean;
  house: number;
  lords: KpLords;
  // In its own star.
  inOwnStar: boolean;
  // No planet is in its star.
  isUntenanted: boolean;
  // In the star of a planet that is in its star.
  inExchange: boolean;
  // Positional status: any of the three.
  hasStatus: boolean;
};

// Uranus, Neptune and Pluto are only placed: they signify nothing and count in no other planet's status.
export type KpOuterPlanet = Pick<KpPlanet, 'longitude' | 'isRetrograde' | 'house' | 'lords'> & {
  body: OuterPlanet;
};

export type KpCusp = { house: number; longitude: number; lords: KpLords };

export type KpHouseSignificators = {
  house: number;
  // Planets in the stars of the occupants, the occupants, planets in the star of the owner, and the owner.
  a: KpBody[];
  b: KpBody[];
  c: KpBody[];
  d: Graha;
  aspects: KpBody[];
};

export type KpPlanetSignificators = {
  body: KpBody;
  // Houses, by the same four grades.
  a: number[];
  b: number[];
  c: number[];
  d: number[];
  aspectedBodies: KpBody[];
  aspectedHouses: number[];
  // Every house signified; the nodes add those of their sign lord.
  all: number[];
};

export type KpStep = { lord: KpBody; house: number; owns: number[] };

export type KpInterlink = {
  graha: Graha;
  // Houses whose cusp has this planet as sign, star, sub and sub-sub lord.
  asSign: number[];
  asStar: number[];
  asSub: number[];
  asSubSub: number[];
  house: number;
  // Houses reached through the planet's star, sub and sub-sub lords.
  viaStar: { lord: Graha; houses: number[] };
  viaSub: { lord: Graha; houses: number[] };
  viaSubSub: { lord: Graha; houses: number[] };
  // Null without positional status.
  status: number[] | null;
};

export type KpChart = {
  planets: KpPlanet[];
  outerPlanets: KpOuterPlanet[];
  cusps: KpCusp[];
  houses: KpHouseSignificators[];
  significators: KpPlanetSignificators[];
  // Four steps: the planet (or the cusp's sign lord), its star lord, sub lord and the sub lord's star lord.
  planetSteps: KpStep[][];
  cuspSteps: KpStep[][];
  // Planets that Rahu and Ketu act for: their sign and star lords.
  agents: Record<'Rahu' | 'Ketu', Graha[]>;
  interlinks: KpInterlink[];
};

const norm = (degrees: number) => ((degrees % 360) + 360) % 360;
const rasiOf = (longitude: number) => Math.floor(norm(longitude) / 30);
const isNode = (body: KpBody): body is 'Rahu' | 'Ketu' => body === 'Rahu' || body === 'Ketu';
const otherNode = (node: 'Rahu' | 'Ketu') => (node === 'Rahu' ? 'Ketu' : 'Rahu');
const union = (...lists: number[][]) => [...new Set(lists.flat())].sort((a, b) => a - b);

// Parashari aspects by sign (besides the 7th), as counts from the planet's sign.
const SPECIAL_ASPECTS: Partial<Record<KpBody, number[]>> = {
  Mars: [4, 8],
  Jupiter: [5, 9],
  Saturn: [3, 10],
};

// A star is split into nine subs in the proportions of the Vimshottari periods, starting from its own lord; each
// sub is split the same way, and so on.
export function kpLords(longitude: number): KpLords {
  const position = norm(longitude);
  let index = Math.floor(position / NAKSHATRA_SPAN) % 9;
  let size = NAKSHATRA_SPAN;
  let rest = position % NAKSHATRA_SPAN;
  const lords = [NAKSHATRA_LORD_CYCLE[index]];
  const crossed: number[] = [];
  for (let level = 0; level < 4; level++) {
    let part = (size * VIMSHOTTARI_YEARS[NAKSHATRA_LORD_CYCLE[index]]) / 120;
    for (let i = 0; i < 8 && rest >= part; i++) {
      rest -= part;
      index = (index + 1) % 9;
      part = (size * VIMSHOTTARI_YEARS[NAKSHATRA_LORD_CYCLE[index]]) / 120;
    }
    size = part;
    lords.push(NAKSHATRA_LORD_CYCLE[index]);
    crossed.push((rest / size) * 100);
  }
  const [star, sub, subSub, sookshma, prana] = lords;
  return {
    sign: RASI_LORD[rasiOf(position)],
    star,
    sub,
    subSub,
    sookshma,
    prana,
    subSubPercent: crossed[1],
    pranaPercent: crossed[3],
  };
}

// Vimshottari periods as KP software counts them: every year is 365.25 days.
export type KpPeriod = { lord: Graha; start: Date; end: Date };

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

function kpPeriods(first: Graha, start: number, span: number): KpPeriod[] {
  const index = NAKSHATRA_LORD_CYCLE.indexOf(first);
  let cursor = start;
  return NAKSHATRA_LORD_CYCLE.map((_, i) => {
    const lord = NAKSHATRA_LORD_CYCLE[(index + i) % 9];
    const from = cursor;
    cursor += (span * VIMSHOTTARI_YEARS[lord]) / 120;
    return { lord, start: new Date(from), end: new Date(cursor) };
  });
}

export function kpMahaDashas(moonLongitude: number, birth: Date): KpPeriod[] {
  const lord = kpLords(moonLongitude).star;
  const elapsed = (norm(moonLongitude) % NAKSHATRA_SPAN) / NAKSHATRA_SPAN;
  const start = birth.getTime() - elapsed * VIMSHOTTARI_YEARS[lord] * YEAR_MS;
  return kpPeriods(lord, start, 120 * YEAR_MS);
}

export function kpSubPeriods({ lord, start, end }: KpPeriod): KpPeriod[] {
  return kpPeriods(lord, start.getTime(), end.getTime() - start.getTime());
}

// With a rotation, that house's cusp is read as the 1st.
export function buildKpChart(positions: KpPositions, rotation = 1): KpChart {
  const { grahas, cusps: natalCusps } = positions;
  const cuspLongitudes = natalCusps.map((_, i) => natalCusps[(i + rotation - 1) % 12]);
  const cusps = cuspLongitudes.map((longitude, i): KpCusp => ({
    house: i + 1,
    longitude,
    lords: kpLords(longitude),
  }));
  // A house runs from its cusp to the next one.
  const houseOf = (longitude: number) =>
    cuspLongitudes.findIndex(
      (cusp, i) => norm(longitude - cusp) < norm(cuspLongitudes[(i + 1) % 12] - cusp),
    ) + 1;

  const position = (graha: Graha) => grahas.find((item) => item.graha === graha)!;
  const sun = position('Sun').longitude;
  const moon = position('Moon').longitude;
  // Fortuna: Ascendant + Moon - Sun by day, Ascendant + Sun - Moon by night (Sun below the horizon). It keeps its
  // place when the chart is rotated.
  const isDay = norm(sun - natalCusps[0]) >= 180;
  const fortuna = norm(natalCusps[0] + (isDay ? moon - sun : sun - moon));

  const placed = [
    ...GRAHA_ORDER.map((graha) => ({ body: graha as KpBody, ...position(graha) })),
    { body: 'Fortuna' as KpBody, longitude: fortuna, isRetrograde: false },
  ].map(({ body, longitude, isRetrograde }) => ({
    body,
    longitude,
    isRetrograde,
    house: houseOf(longitude),
    lords: kpLords(longitude),
  }));
  const planets = placed.map((planet): KpPlanet => {
    const inOwnStar = planet.lords.star === planet.body;
    // Fortuna is not a planet, so it does not count as a tenant.
    const isUntenanted = !placed.some(
      ({ body, lords }) => body !== 'Fortuna' && lords.star === planet.body,
    );
    const inExchange =
      !inOwnStar &&
      placed.some(({ body, lords }) => body === planet.lords.star && lords.star === planet.body);
    return {
      ...planet,
      inOwnStar,
      isUntenanted,
      inExchange,
      hasStatus: inOwnStar || isUntenanted || inExchange,
    };
  });
  const planet = (body: KpBody) => planets.find((item) => item.body === body)!;

  const ownedBy = (body: KpBody) =>
    cusps.filter(({ lords }) => lords.sign === body).map(({ house }) => house);
  // Rahu and Ketu own no sign: in the four steps they stand for their sign lord.
  const owns = (body: KpBody) => ownedBy(isNode(body) ? planet(body).lords.sign : body);
  const inStarOf = (body: KpBody) =>
    planets.filter(({ lords }) => lords.star === body).map((item) => item.body);

  // Aspects by sign. The nodes and Fortuna aspect the 7th only; Rahu and Ketu's aspect on each other is left out.
  const aspectedRasis = ({ body, longitude }: KpPlanet) =>
    [7, ...(SPECIAL_ASPECTS[body] ?? [])].map((count) => (rasiOf(longitude) + count - 1) % 12);

  const houses = cusps.map(({ house, longitude, lords }): KpHouseSignificators => {
    const occupants = planets.filter((item) => item.house === house).map(({ body }) => body);
    return {
      house,
      a: planets.filter(({ lords: { star } }) => occupants.includes(star)).map(({ body }) => body),
      b: occupants,
      c: inStarOf(lords.sign),
      d: lords.sign,
      aspects: planets
        .filter((item) => aspectedRasis(item).includes(rasiOf(longitude)))
        .map(({ body }) => body),
    };
  });

  const significators = planets.map((item): KpPlanetSignificators => {
    const { body, lords } = item;
    const rasis = aspectedRasis(item);
    const a = [planet(lords.star).house];
    const b = [item.house];
    const c = ownedBy(lords.star);
    const d = ownedBy(body);
    const signLord = isNode(body) ? [planet(lords.sign).house, ...ownedBy(lords.sign)] : [];
    return {
      body,
      a,
      b,
      c,
      d,
      aspectedBodies: planets
        .filter(
          (other) =>
            rasis.includes(rasiOf(other.longitude)) && !(isNode(body) && isNode(other.body)),
        )
        .map((other) => other.body),
      aspectedHouses: cusps
        .filter(({ longitude }) => rasis.includes(rasiOf(longitude)))
        .map(({ house }) => house),
      all: union(a, b, c, d, signLord),
    };
  });

  const step = (lord: KpBody): KpStep => ({ lord, house: planet(lord).house, owns: owns(lord) });
  const steps = (first: KpBody, { star, sub }: KpLords) =>
    [first, star, sub, planet(sub).lords.star].map(step);

  const agentsOf = (node: 'Rahu' | 'Ketu') => [
    ...new Set([planet(node).lords.sign, planet(node).lords.star]),
  ];
  const agents = { Rahu: agentsOf('Rahu'), Ketu: agentsOf('Ketu') };

  // Cuspal interlinks. The nodes' part follows the one sample report that shows it.
  const cuspsWith = (level: 'sign' | 'star' | 'sub' | 'subSub', graha: Graha) =>
    cusps.filter(({ lords }) => lords[level] === graha).map(({ house }) => house);
  const ownLinks = (graha: Graha) =>
    union(
      cuspsWith('sign', graha),
      cuspsWith('star', graha),
      cuspsWith('sub', graha),
      cuspsWith('subSub', graha),
      planet(graha).hasStatus ? [planet(graha).house] : [],
    );
  // A planet acting for a node also gives the house the node is in.
  const planetLinks = (graha: Graha) =>
    union(
      ownLinks(graha),
      ...(['Rahu', 'Ketu'] as const)
        .filter((node) => node !== graha && agents[node].includes(graha))
        .map((node) => [planet(node).house]),
    );
  const links = (graha: Graha) =>
    isNode(graha) ? union(ownLinks(graha), ...agents[graha].map(planetLinks)) : planetLinks(graha);

  const interlinks = GRAHA_ORDER.map((graha): KpInterlink => {
    const { house, lords, hasStatus } = planet(graha);
    const status = hasStatus ? ownLinks(graha) : null;
    return {
      graha,
      asSign: cuspsWith('sign', graha),
      asStar: cuspsWith('star', graha),
      asSub: cuspsWith('sub', graha),
      asSubSub: cuspsWith('subSub', graha),
      house,
      viaStar: {
        lord: lords.star,
        houses: union(
          links(lords.star),
          [planet(lords.star).house],
          status ?? [],
          isNode(graha) ? links(planet(otherNode(graha)).lords.star) : [],
        ),
      },
      viaSub: { lord: lords.sub, houses: links(lords.sub) },
      viaSubSub: { lord: lords.subSub, houses: links(lords.subSub) },
      status,
    };
  });

  return {
    planets,
    outerPlanets: positions.outerPlanets.map(({ planet: body, longitude, isRetrograde }) => ({
      body,
      longitude,
      isRetrograde,
      house: houseOf(longitude),
      lords: kpLords(longitude),
    })),
    cusps,
    houses,
    significators,
    planetSteps: planets.map(({ body, lords }) => steps(body, lords)),
    cuspSteps: cusps.map(({ lords }) => steps(lords.sign, lords)),
    agents,
    interlinks,
  };
}

// "17:22 N, 78:26 E" (degrees, minutes and optional seconds) or "17.384, 78.456"; null for anything else. Without
// letters, north and east are meant.
export function parseCoordinates(text: string): { lat: number; lng: number } | null {
  const angle = String.raw`(\d+(?:\.\d+)?)(?::([0-5]?\d))?(?::([0-5]?\d))?\s*`;
  const match = new RegExp(String.raw`^\s*${angle}([NS])?[\s,]+${angle}([EW])?\s*$`, 'i').exec(text);
  if (!match) {
    return null;
  }
  const value = (first: number) => {
    const [degrees, minutes = '0', seconds = '0', letter = ''] = match.slice(first, first + 4);
    const size = Number(degrees) + Number(minutes) / 60 + Number(seconds) / 3600;
    return /[SW]/i.test(letter) ? -size : size;
  };
  const [lat, lng] = [value(1), value(5)];
  // Placidus houses do not exist beyond the polar circles.
  return Math.abs(lat) <= 66 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
