import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { DvKpTextKey, kpText } from '../../detailed-view-kp.i18n';
import { DvTranslator } from '../../detailed-view.i18n';

type TimeField = { label: DvKpTextKey; size: number; group: 'date' | 'time' };

// Index = position in the parts passed to Date.UTC.
const FIELDS: TimeField[] = [
  { label: 'year', size: 4, group: 'date' },
  { label: 'month', size: 2, group: 'date' },
  { label: 'day', size: 2, group: 'date' },
  { label: 'hours', size: 2, group: 'time' },
  { label: 'minutes', size: 2, group: 'time' },
  { label: 'seconds', size: 2, group: 'time' },
  { label: 'milliseconds', size: 3, group: 'time' },
];
// Day, month, year, then the clock, as on the screen.
const ORDER = [2, 1, 0, 3, 4, 5, 6];
const YEARS = [1800, 2399];

function timeParts(wall: number): number[] {
  const date = new Date(wall);
  return [
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
    date.getUTCMilliseconds(),
  ];
}

function toWall([year, month, day, ...clock]: number[]): number {
  return Date.UTC(year, month - 1, day, ...clock);
}

// The time slice tool: the birth time and place in small steps, for birth time rectification. The time is a wall-clock
// time at the birth place, held as if it were UTC.
@Component({
  selector: 'app-dv-kp-time',
  templateUrl: './dv-kp-time.component.html',
  styleUrl: './dv-kp-time.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvKpTimeComponent {
  tr = input.required<DvTranslator>();
  wall = model.required<number>();
  latitude = model.required<number>();
  longitude = model.required<number>();

  protected groups = computed(() => {
    const parts = timeParts(this.wall());
    return (['date', 'time'] as const).map((group) => ({
      group,
      fields: ORDER.filter((index) => FIELDS[index].group === group).map((index) => ({
        index,
        ...FIELDS[index],
        value: String(parts[index]).padStart(FIELDS[index].size, '0'),
      })),
    }));
  });

  protected places = computed(() =>
    (
      [
        { key: 'longitude', value: this.longitude(), directions: ['E', 'W'] },
        { key: 'latitude', value: this.latitude(), directions: ['N', 'S'] },
      ] as const
    ).map(({ key, value, directions }) => {
      const seconds = Math.round(Math.abs(value) * 3600);
      return {
        key,
        directions,
        direction: directions[value < 0 ? 1 : 0],
        parts: [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60],
      };
    }),
  );

  protected t(key: DvKpTextKey): string {
    return kpText(this.tr().lang, key);
  }

  // A step carries over: 59 seconds plus one is the next minute.
  protected step(index: number, by: 1 | -1): void {
    const parts = timeParts(this.wall());
    if (index < 2) {
      const [year, month] = index ? [parts[0], parts[1] + by] : [parts[0] + by, parts[1]];
      // The last day of a shorter month stands in for a day it does not have.
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      this.setWall(toWall([year, month, Math.min(parts[2], lastDay), ...parts.slice(3)]));
    } else {
      parts[index] += by;
      this.setWall(toWall(parts));
    }
  }

  protected onKey(event: KeyboardEvent, index: number): void {
    const by = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
    if (by) {
      event.preventDefault();
      this.step(index, by);
    }
  }

  // A value that makes no valid date or time is put back.
  protected onType(event: Event, index: number, current: string): void {
    const field = event.target as HTMLInputElement;
    const parts = timeParts(this.wall());
    parts[index] = /^\s*\d+\s*$/.test(field.value) ? Number(field.value) : NaN;
    const wall = toWall(parts);
    const isValid = timeParts(wall).every((part, i) => part === parts[i]);
    if (!isValid || !this.setWall(wall)) {
      field.value = current;
    } else {
      field.value = String(parts[index]).padStart(FIELDS[index].size, '0');
    }
  }

  protected onPlace(event: Event, key: 'latitude' | 'longitude'): void {
    const row = (event.target as HTMLElement).closest('.place')!;
    const inputs = [...row.querySelectorAll('input')];
    const [degrees, minutes, seconds] = inputs.map(({ value }) =>
      /^\s*\d+\s*$/.test(value) ? Number(value) : NaN,
    );
    const value = degrees + minutes / 60 + seconds / 3600;
    // Placidus houses do not exist beyond the polar circles.
    if (!(minutes < 60 && seconds < 60 && value <= (key === 'latitude' ? 66 : 180))) {
      const { parts } = this.places().find((place) => place.key === key)!;
      inputs.forEach((field, i) => (field.value = String(parts[i])));
      return;
    }
    const isNegative = ['W', 'S'].includes(row.querySelector('select')!.value);
    this[key].set(isNegative ? -value : value);
  }

  private setWall(wall: number): boolean {
    const year = new Date(wall).getUTCFullYear();
    if (!(year >= YEARS[0] && year <= YEARS[1])) {
      return false;
    }
    this.wall.set(wall);
    return true;
  }
}
