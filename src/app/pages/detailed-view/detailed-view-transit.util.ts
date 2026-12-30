import { wallTimeToUtc } from '../../shared/utils';

export type TransitUnit = 'years' | 'months' | 'days' | 'hours' | 'minutes';

export const TRANSIT_UNITS: TransitUnit[] = ['years', 'months', 'days', 'hours', 'minutes'];

const HOUR_MS = 60 * 60 * 1000;
const pad = (value: number, length = 2) => String(value).padStart(length, '0');

// The date `count` units after `from`. Years, months and days keep the clock time of the time zone, and a month
// without the starting day uses its last day (31 Jan + 1 month = 28 or 29 Feb).
export function addTransitTime(from: Date, unit: TransitUnit, count: number, timeZone: string): Date {
  if (unit === 'hours' || unit === 'minutes') {
    return new Date(from.getTime() + count * (unit === 'hours' ? HOUR_MS : HOUR_MS / 60));
  }

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
      .formatToParts(from)
      .map(({ type, value }) => [type, Number(value)]),
  );
  const month = parts['month'] - 1 + (unit === 'months' ? count : 0);
  const year = parts['year'] + (unit === 'years' ? count : 0);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const date = new Date(
    Date.UTC(year, month, Math.min(parts['day'], lastDay) + (unit === 'days' ? count : 0)),
  );
  return wallTimeToUtc(
    `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`,
    `${pad(parts['hour'])}:${pad(parts['minute'])}:${pad(parts['second'])}`,
    timeZone,
  );
}

// Shortest way round from one longitude to another, -180 to 180.
export function shortestArc(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

// Whether a planet moving the shorter way between two longitudes passes over (or lands on) the target.
export function passesOver(from: number, to: number, target: number): boolean {
  const travelled = shortestArc(from, to);
  const distance = shortestArc(from, target);
  return distance * travelled > 0 && Math.abs(distance) <= Math.abs(travelled);
}

// Longitudes at which to write labels so that neighbours are at least `gap` degrees apart, each as close to its true
// longitude as possible. Same order as given.
export function spreadLongitudes(longitudes: number[], gap: number): number[] {
  const order = longitudes.map((_, i) => i).sort((a, b) => longitudes[a] - longitudes[b]);
  // Start after the widest empty stretch, so that a crowd around 0° Aries is not split.
  let start = 0;
  let widest = -1;
  order.forEach((index, i) => {
    const previous = longitudes[order[(i + order.length - 1) % order.length]];
    const space = (longitudes[index] - previous + 360) % 360;
    if (space > widest) {
      widest = space;
      start = i;
    }
  });
  const sorted = [...order.slice(start), ...order.slice(0, start)];
  const origin = longitudes[sorted[0]];

  // Neighbours that are too close merge into a group, spread evenly around the group's average.
  const groups: { sum: number; members: number[] }[] = [];
  sorted.forEach((index, i) => {
    let group = { sum: ((longitudes[index] - origin + 360) % 360) - i * gap, members: [index] };
    let last = groups.at(-1);
    while (last && last.sum / last.members.length > group.sum / group.members.length) {
      group = { sum: last.sum + group.sum, members: [...last.members, ...group.members] };
      groups.pop();
      last = groups.at(-1);
    }
    groups.push(group);
  });

  const result = new Array<number>(longitudes.length);
  let position = 0;
  for (const { sum, members } of groups) {
    for (const index of members) {
      result[index] = origin + sum / members.length + position++ * gap;
    }
  }
  return result;
}
