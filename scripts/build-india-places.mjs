#!/usr/bin/env node
// Generates public/places/in/<prefix>.json shards for the place-of-birth autocomplete.
//
// Data: GeoNames (https://www.geonames.org), CC BY 4.0.
//   curl -LO https://download.geonames.org/export/dump/IN.zip && unzip IN.zip
//   curl -LO https://download.geonames.org/export/dump/admin1CodesASCII.txt
//   curl -LO https://download.geonames.org/export/dump/admin2Codes.txt
//
// Usage: node scripts/build-india-places.mjs <dir-with-geonames-files>
//
// Each shard holds every place whose normalised name starts with its prefix (3 letters, or more
// where index.json lists the shorter prefix as split):
//   { "s": [state names], "d": [district names], "p": [[name, stateIdx, districtIdx, lat, lng], ...] }
// Rows are sorted by importance (population, then administrative rank). districtIdx is -1 when unknown.
// Places already bundled in src/app/shared/utils/ephemeris.constants.ts are left out.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcDir = process.argv[2];
if (!srcDir) {
  console.error('Usage: node scripts/build-india-places.mjs <dir-with-geonames-files>');
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'places', 'in');

const SKIPPED_CODES = new Set(['PPLH', 'PPLQ', 'PPLW']); // historical, abandoned, destroyed
const RANK = { PPLC: 6, PPLA: 5, PPLA2: 4, PPLA3: 3, PPLA4: 2, PPLA5: 2 };

const MAX_SHARD_BYTES = 100_000;
const MIN_KEY_LENGTH = 3;

// Must match placeSearchKey() in src/app/shared/utils/place-search.util.ts.
function searchKey(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

const prefixOf = (key, length) => (key + '_'.repeat(length)).slice(0, length);

function readTsv(file) {
  return readFileSync(join(srcDir, file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));
}

const admin1 = new Map(readTsv('admin1CodesASCII.txt').filter(([c]) => c.startsWith('IN.')).map(([c, n]) => [c, n]));
const admin2 = new Map(readTsv('admin2Codes.txt').filter(([c]) => c.startsWith('IN.')).map(([c, n]) => [c, n]));

// Indian places already bundled in the app, to avoid listing them twice.
const constants = readFileSync(join(root, 'src/app/shared/utils/ephemeris.constants.ts'), 'utf8');
const bundled = [...constants.matchAll(/^\s*\[(['"])(.+?)\1, 'IN', (-?[\d.]+), (-?[\d.]+), \d+\],?$/gm)].map(
  (m) => ({ name: m[2].toLowerCase(), lat: Number(m[3]), lng: Number(m[4]) }),
);
const bundledByName = Map.groupBy(bundled, (c) => c.name);

function km(aLat, aLng, bLat, bLng) {
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

const round = (n) => Math.round(n * 1000) / 1000;

// One entry per name + district + state; the most important one wins.
const places = new Map();
let skippedBundled = 0;
for (const f of readTsv('IN.txt')) {
  const [, name, , , latS, lngS, featureClass, featureCode, , , a1, a2, , , popS] = f;
  if (featureClass !== 'P' || SKIPPED_CODES.has(featureCode) || !name) continue;

  const lat = Number(latS);
  const lng = Number(lngS);
  const near = bundledByName.get(name.toLowerCase());
  if (near?.some((c) => km(c.lat, c.lng, lat, lng) < 10)) {
    skippedBundled++;
    continue;
  }

  const state = admin1.get(`IN.${a1}`) ?? '';
  const district = admin2.get(`IN.${a1}.${a2}`) ?? '';
  const score = Number(popS || 0) * 10 + (RANK[featureCode] ?? 0);
  const key = `${name}|${district}|${state}`;
  const prev = places.get(key);
  if (!prev || score > prev.score) {
    places.set(key, { name, state, district, lat: round(lat), lng: round(lng), score });
  }
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

function encode(list) {
  const states = [...new Set(list.map((p) => p.state))];
  const districts = [...new Set(list.map((p) => p.district).filter(Boolean))];
  const stateIdx = new Map(states.map((s, i) => [s, i]));
  const districtIdx = new Map(districts.map((d, i) => [d, i]));
  return JSON.stringify({
    s: states,
    d: districts,
    p: list.map((p) => [p.name, stateIdx.get(p.state), p.district ? districtIdx.get(p.district) : -1, p.lat, p.lng]),
  });
}

// A shard over MAX_SHARD_BYTES is split one letter deeper; index.json lists the split prefixes.
const split = [];
let files = 0;
let bytes = 0;
let largest = 0;
function writeShards(list, length) {
  for (const [prefix, group] of Map.groupBy(list, (p) => prefixOf(p.key, length))) {
    group.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    const json = encode(group);
    if (json.length > MAX_SHARD_BYTES && !prefix.endsWith('_')) {
      split.push(prefix);
      writeShards(group, length + 1);
      continue;
    }
    writeFileSync(join(outDir, `${prefix}.json`), json);
    files++;
    bytes += json.length;
    largest = Math.max(largest, json.length);
  }
}

const all = [...places.values()].map((p) => ({ ...p, key: searchKey(p.name) }));
writeShards(all, MIN_KEY_LENGTH);
split.sort();
writeFileSync(
  join(outDir, 'index.json'),
  JSON.stringify({ source: 'GeoNames (geonames.org), CC BY 4.0', minKeyLength: MIN_KEY_LENGTH, split }),
);

console.log(
  `${places.size} places in ${files} shards (${split.length} prefixes split), ${(bytes / 1e6).toFixed(1)} MB total, ` +
    `largest ${(largest / 1e3).toFixed(0)} KB; ${skippedBundled} skipped as already bundled (${bundled.length} bundled IN rows).`,
);
