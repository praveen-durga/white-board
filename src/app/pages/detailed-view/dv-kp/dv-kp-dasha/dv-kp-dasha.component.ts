import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { DvKpTextKey, kpText } from '../../detailed-view-kp.i18n';
import { KpPeriod, kpMahaDashas, kpSubPeriods } from '../../detailed-view-kp.util';
import { DvTranslator } from '../../detailed-view.i18n';
import { wallTimeToUtc } from '../../../../shared/utils';

// Dasha, Bhukti, Antara, Sookshma, Prana.
const LEVELS = ['D', 'B', 'A', 'S', 'P'];

// Vimshottari dasha from the KP Moon, one level at a time: a row opens its sub-periods.
@Component({
  selector: 'app-dv-kp-dasha',
  templateUrl: './dv-kp-dasha.component.html',
  styleUrl: './dv-kp-dasha.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvKpDashaComponent {
  tr = input.required<DvTranslator>();
  moonLongitude = input.required<number>();
  birth = input.required<Date>();
  timeZone = input.required<string>();

  protected levels = LEVELS;
  private mahas = computed(() => kpMahaDashas(this.moonLongitude(), this.birth()));

  // Which row was opened at each level. Rows keep their place while the birth time is being changed.
  private opened = linkedSignal<Date, number[]>({
    source: this.birth,
    computation: (_, previous) => previous?.value ?? [],
  });
  // The moment whose periods are marked: now, or a date that was looked up.
  private marked = linkedSignal<string, Date>({
    source: this.timeZone,
    computation: () => new Date(),
  });

  // The opened periods, and the list shown under them.
  protected view = computed(() => {
    const path: KpPeriod[] = [];
    let list = this.mahas();
    for (const index of this.opened()) {
      path.push(list[index]);
      list = kpSubPeriods(list[index]);
    }
    return { path, list };
  });

  protected rows = computed(() => {
    const { path, list } = this.view();
    const at = this.marked();
    const prefix = path.map(({ lord }) => this.tr().abbr(lord));
    return list.map((period) => ({
      lords: [...prefix, this.tr().abbr(period.lord)].join('-'),
      end: this.dateTime(period.end),
      isMarked: period.start <= at && at < period.end,
    }));
  });

  protected canOpen = computed(() => this.opened().length < LEVELS.length - 1);

  protected t(key: DvKpTextKey): string {
    return kpText(this.tr().lang, key);
  }

  protected open(index: number): void {
    if (this.canOpen()) {
      this.opened.update((path) => [...path, index]);
    }
  }

  protected goTo(level: number): void {
    this.opened.update((path) => path.slice(0, level));
  }

  // The period before or after the opened one, at the same level.
  protected canMove(by: 1 | -1): boolean {
    const index = this.opened().at(-1);
    return index !== undefined && index + by >= 0 && index + by < 9;
  }

  protected move(by: 1 | -1): void {
    this.opened.update((path) => [...path.slice(0, -1), path[path.length - 1] + by]);
  }

  protected showCurrent(): void {
    this.showAt(new Date());
  }

  protected onDate(event: Event): void {
    const { value } = event.target as HTMLInputElement;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      this.showAt(wallTimeToUtc(value, '12:00', this.timeZone()));
    }
  }

  private showAt(at: Date): void {
    this.marked.set(at);
    const path: number[] = [];
    let list = this.mahas();
    while (path.length < LEVELS.length - 1) {
      const index = list.findIndex(({ start, end }) => start <= at && at < end);
      if (index < 0) {
        break;
      }
      path.push(index);
      list = kpSubPeriods(list[index]);
    }
    this.opened.set(path);
  }

  private dateTime(date: Date): string {
    return date.toLocaleString('en-GB', {
      timeZone: this.timeZone(),
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
  }
}
