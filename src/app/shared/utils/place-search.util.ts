import { CITIES, CITY_LABELS, City, findCityByLabel } from './ephemeris.constants';

// Place-of-birth search: the bundled world cities, plus ~470k Indian places (GeoNames, CC BY 4.0)
// fetched on demand from public/places/in/<prefix>.json. Shards are produced by
// scripts/build-india-places.mjs; see that script for the file format.

type PlaceShard = { s: string[]; d: string[]; p: [string, number, number, number, number][] };
type PlaceIndex = { minKeyLength: number; split: string[] };

const PLACES_URL = 'places/in/';
const INDIA_TIMEZONE = 'Asia/Kolkata';

/** Lowercase ASCII letters only; must match searchKey() in scripts/build-india-places.mjs. */
export function placeSearchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

let bundledKeys: string[] | undefined;
let indexRequest: Promise<PlaceIndex | null> | undefined;
const shardRequests = new Map<string, Promise<PlaceShard | null>>();
const loadedPlaces = new Map<string, City>();

function fetchJson<T>(file: string): Promise<T | null> {
  return fetch(PLACES_URL + file)
    .then((res) => (res.ok ? (res.json() as Promise<T>) : null))
    .catch(() => null);
}

function loadIndex(): Promise<PlaceIndex | null> {
  indexRequest ??= fetchJson<PlaceIndex>('index.json').then((index) => {
    if (!index) indexRequest = undefined; // retry next time
    return index;
  });
  return indexRequest;
}

function loadShard(prefix: string): Promise<PlaceShard | null> {
  let request = shardRequests.get(prefix);
  if (!request) {
    request = fetchJson<PlaceShard>(`${prefix}.json`).then((shard) => {
      if (!shard) shardRequests.delete(prefix);
      return shard;
    });
    shardRequests.set(prefix, request);
  }
  return request;
}

function searchBundled(key: string, limit: number): string[] {
  bundledKeys ??= CITIES.map(([name]) => placeSearchKey(name));
  const labels: string[] = [];
  for (let i = 0; i < bundledKeys.length && labels.length < limit; i++) {
    if (bundledKeys[i].startsWith(key)) labels.push(CITY_LABELS[i]);
  }
  return labels;
}

async function searchIndia(key: string, limit: number): Promise<string[]> {
  const index = await loadIndex();
  if (!index || key.length < index.minKeyLength) return [];

  let length = index.minKeyLength;
  while (index.split.includes(key.slice(0, length))) {
    if (key.length === length) return []; // shard is split further: wait for another letter
    length++;
  }

  const shard = await loadShard(key.slice(0, length));
  if (!shard) return [];

  const labels: string[] = [];
  for (const [name, stateIdx, districtIdx, lat, lng] of shard.p) {
    if (!placeSearchKey(name).startsWith(key)) continue;
    const state = shard.s[stateIdx];
    const district = districtIdx >= 0 ? shard.d[districtIdx] : '';
    const label = [name, district !== name ? district : '', state].filter(Boolean).join(', ');
    loadedPlaces.set(label, { name, countryCode: 'IN', countryName: 'India', lat, lng, timezone: INDIA_TIMEZONE });
    labels.push(label);
    if (labels.length >= limit) break;
  }
  return labels;
}

/** Labels of places whose name starts with the query, most important first. */
export async function searchPlaces(query: string, limit = 20): Promise<string[]> {
  const key = placeSearchKey(query.split(',')[0]);
  if (!key) return [];

  // Major cities first, but leave room for Indian towns and villages.
  const bundled = searchBundled(key, Math.ceil(limit * 0.4));
  const india = await searchIndia(key, limit - bundled.length);
  return [...bundled, ...india];
}

/** Resolves a label from the bundled cities or from places already returned by searchPlaces(). */
export function findPlaceByLabel(label: string): City | undefined {
  return findCityByLabel(label) ?? loadedPlaces.get(label);
}
