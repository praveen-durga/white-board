// Saved Research profiles as CSV, ported from bhachakram-lite's profiles-csv.util.ts
// (no gender or prashna question here; adds the Rahu/Ketu node type, Mean when missing).
import { BirthDetails } from '../../shared/models';
import type { Ayanamsa, NodeType } from '../../shared/services';
import { RESEARCH_DEFAULT_NODE_TYPE } from './research.data';

export const PROFILE_CSV_COLUMNS: (keyof BirthDetails)[] = [
  'name',
  'dob',
  'tob',
  'cityLabel',
  'lat',
  'lng',
  'timezone',
  'ayanamsa',
  'nodeType',
];

const AYANAMSAS: Ayanamsa[] = ['lahiri', 'raman', 'kp', 'yukteshwar', 'fagan-bradley'];
const NODE_TYPES: NodeType[] = ['mean', 'true'];
const OPTIONAL_COLUMNS: (keyof BirthDetails)[] = ['ayanamsa', 'nodeType'];

export type ProfileCsvRow = { line: number; details: BirthDetails | null; error: string };

// Same person, moment and place: re-importing or re-showing it updates the saved profile.
export function profileKey(details: BirthDetails): string {
  return [
    details.name.trim().toLowerCase(),
    details.dob,
    details.tob,
    details.lat,
    details.lng,
  ].join('|');
}

function escapeCell(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toProfilesCsv(profiles: BirthDetails[]): string {
  return [
    PROFILE_CSV_COLUMNS.join(','),
    ...profiles.map((details) =>
      PROFILE_CSV_COLUMNS.map((column) => escapeCell(details[column] ?? '')).join(','),
    ),
  ].join('\r\n');
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') {
        index++;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((value) => value.trim() !== ''));
}

function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

function toDetails(record: Record<string, string>): BirthDetails | string {
  const lat = Number(record['lat']);
  const lng = Number(record['lng']);
  const tob = record['tob'].length === 5 ? `${record['tob']}:00` : record['tob'];
  const ayanamsa = (record['ayanamsa'] || 'lahiri').toLowerCase() as Ayanamsa;
  const nodeType = (record['nodeType'] || RESEARCH_DEFAULT_NODE_TYPE).toLowerCase() as NodeType;

  if (!record['name']) return 'name is missing';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(record['dob'])) return 'dob must be YYYY-MM-DD';
  if (!/^\d{2}:\d{2}:\d{2}$/.test(tob)) return 'tob must be HH:MM or HH:MM:SS';
  if (!record['lat'] || Number.isNaN(lat) || Math.abs(lat) > 90) return 'lat is invalid';
  if (!record['lng'] || Number.isNaN(lng) || Math.abs(lng) > 180) return 'lng is invalid';
  if (!isValidTimezone(record['timezone'])) return 'timezone is invalid';
  if (!AYANAMSAS.includes(ayanamsa)) return `ayanamsa must be one of ${AYANAMSAS.join(', ')}`;
  if (!NODE_TYPES.includes(nodeType)) return `nodeType must be one of ${NODE_TYPES.join(', ')}`;

  return {
    name: record['name'],
    dob: record['dob'],
    tob,
    cityLabel: record['cityLabel'],
    lat,
    lng,
    timezone: record['timezone'],
    ayanamsa,
    nodeType,
  };
}

export function parseProfilesCsv(text: string): ProfileCsvRow[] {
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, ''));
  const columns = (header ?? []).map((value) => value.trim());
  const missing = PROFILE_CSV_COLUMNS.filter(
    (column) => !OPTIONAL_COLUMNS.includes(column) && !columns.includes(column),
  );
  if (missing.length) {
    return [{ line: 1, details: null, error: `missing columns: ${missing.join(', ')}` }];
  }

  return rows.map((cells, index) => {
    const record = Object.fromEntries(
      columns.map((column, position) => [column, (cells[position] ?? '').trim()]),
    );
    const details = toDetails(record);
    return typeof details === 'string'
      ? { line: index + 2, details: null, error: details }
      : { line: index + 2, details, error: '' };
  });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "Name · 21 Dec 2026 · 10:05:09 AM · Place", as bhachakram-lite's header shows the current chart.
export function profileLine(details: BirthDetails): string {
  const [year, month, day] = details.dob.split('-').map(Number);
  const [hour = 0, minute = '00', second = '00'] = details.tob.split(':');
  const hours = Number(hour);
  const time = `${hours % 12 || 12}:${minute}:${second} ${hours < 12 ? 'AM' : 'PM'}`;
  const date = `${day} ${MONTHS[month - 1] ?? ''} ${year}`;
  return [details.name, date, time, details.cityLabel].filter(Boolean).join(' · ');
}
