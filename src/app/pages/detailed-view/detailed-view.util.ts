import { BirthDetails } from '../../shared/models';
import { Ayanamsa, NodeType } from '../../shared/services';

const AYANAMSAS: Ayanamsa[] = ['lahiri', 'raman', 'kp', 'yukteshwar', 'fagan-bradley', 'true-chitra'];
const NODE_TYPES: NodeType[] = ['mean', 'true'];

// Birth details for the detailed view are kept in this browser under a short id, and the link carries only that id
// (/detailed-view/<id>), so no personal detail shows in the URL. The new tab and later refreshes read them back here.
const STORAGE_KEY = 'bhachakram:detailed-view-charts';
// The most recent charts kept; older ids stop opening once they drop off.
const MAX_SAVED = 30;

type SavedCharts = { id: string; details: BirthDetails }[];

function readSaved(): SavedCharts {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// The id to open these details with; the same details keep their id.
export function saveDetailedViewDetails(details: BirthDetails): string {
  const saved = readSaved();
  const json = JSON.stringify(details);
  const existing = saved.find((entry) => JSON.stringify(entry.details) === json);
  const id = existing?.id ?? Math.random().toString(36).slice(2, 10);
  const next = [{ id, details }, ...saved.filter((entry) => entry.id !== id)].slice(0, MAX_SAVED);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error('Detailed view: could not save birth details', error);
  }
  return id;
}

// null when the id is unknown (e.g. opened in another browser) or the saved details are malformed.
export function loadDetailedViewDetails(id: string | null): BirthDetails | null {
  const details = id ? readSaved().find((entry) => entry.id === id)?.details : null;
  return details ? validBirthDetails(details) : null;
}

function validBirthDetails(details: Partial<BirthDetails>): BirthDetails | null {
  const lat = Number(details.lat);
  const lng = Number(details.lng);
  const dob = String(details.dob ?? '');
  const tob = String(details.tob ?? '');
  const timezone = String(details.timezone ?? '');
  const ayanamsa = details.ayanamsa as Ayanamsa;
  const nodeType = details.nodeType as NodeType;
  const isValid =
    /^\d{4}-\d{2}-\d{2}$/.test(dob) &&
    /^\d{2}:\d{2}(:\d{2})?$/.test(tob) &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    isTimeZone(timezone) &&
    AYANAMSAS.includes(ayanamsa) &&
    NODE_TYPES.includes(nodeType);
  if (!isValid) {
    return null;
  }
  return {
    name: String(details.name ?? '').trim(),
    dob,
    tob,
    cityLabel: String(details.cityLabel ?? '').trim(),
    lat,
    lng,
    timezone,
    ayanamsa,
    nodeType,
  };
}

function isTimeZone(timeZone: string): boolean {
  if (!timeZone) {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

// "12 March 1960" (or the same in the given language), read as a calendar date (no timezone shift).
export function formatBirthDate(dob: string, locale = 'en-GB'): string {
  const [year, month, day] = dob.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// "10:30 AM" (or the same in the given language), from the 24-hour wall time.
export function formatBirthTime(tob: string, locale = 'en-GB'): string {
  const [hour, minute] = tob.split(':').map(Number);
  return new Date(Date.UTC(2000, 0, 1, hour, minute)).toLocaleTimeString(locale, {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
