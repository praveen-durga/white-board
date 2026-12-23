import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
} from '@angular/core';
import { NAKSHATRA_SPAN } from '../../pg/pg.data';
import {
  DASHA_LEVELS,
  dashaBalance,
  DashaPeriod,
  durationParts,
  mahaDashas,
  periodYears,
  subPeriods,
} from '../detailed-view-dasha.util';
import { DvTabTextKey } from '../detailed-view-tabs.i18n';
import { DvTranslator } from '../detailed-view.i18n';
import { DvDashaNowComponent, DvDashaNowItem } from '../dv-dasha-now/dv-dasha-now.component';

const DAY_MS = 24 * 60 * 60 * 1000;

// The Dasha tab: Vimshottari from the Moon. The nine Maha Dashas are listed with their dates; any period opens to
// show its nine sub-periods, down to Prana (five levels), and the periods running today are marked.
@Component({
  selector: 'app-dv-dasha',
  imports: [NgTemplateOutlet, DvDashaNowComponent],
  templateUrl: './dv-dasha.component.html',
  styleUrl: './dv-dasha.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvDashaComponent {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  tr = input.required<DvTranslator>();
  moonLongitude = input.required<number>();
  birth = input.required<Date>();
  timeZone = input.required<string>();

  protected readonly lastLevel = DASHA_LEVELS - 1;
  private now = new Date();

  // The Maha Dashas, with a fresh cache for the sub-periods worked out from them.
  private tree = computed(() => ({
    mahas: mahaDashas(this.moonLongitude(), this.birth()),
    children: new Map<string, DashaPeriod[]>(),
  }));
  protected mahas = computed(() => this.tree().mahas);

  // Ids of the periods whose sub-periods are open.
  protected expanded = signal<ReadonlySet<string>>(new Set());

  // The chain of periods running today, Maha Dasha first.
  protected current = computed(() => {
    const chain: DashaPeriod[] = [];
    let periods = this.mahas();
    for (let level = 0; level < DASHA_LEVELS; level++) {
      const running = periods.find((period) => period.start <= this.now && this.now < period.end);
      if (!running) {
        break;
      }
      chain.push(running);
      periods = this.children(running);
    }
    return chain;
  });
  protected nowItems = computed(() =>
    this.current().map(
      (period): DvDashaNowItem => ({
        id: period.id,
        level: this.levelName(period.level),
        lord: this.tr().planet(period.lord),
        until: this.date(period.end, period.level),
      }),
    ),
  );
  protected currentIds = computed(() => new Set(this.current().map(({ id }) => id)));

  protected intro = computed(() => {
    const tr = this.tr();
    const moon = this.moonLongitude();
    const { lord, years } = dashaBalance(moon);
    return tr.tt('dashaIntro', {
      nakshatra: tr.nakshatra(Math.floor(moon / NAKSHATRA_SPAN)),
      lord: tr.planet(lord),
      duration: this.duration(years),
    });
  });

  protected children(period: DashaPeriod): DashaPeriod[] {
    const cache = this.tree().children;
    let list = cache.get(period.id);
    if (!list) {
      list = subPeriods(period);
      cache.set(period.id, list);
    }
    return list;
  }

  protected levelName(level: number): string {
    return this.tr().tab[`level${level}` as DvTabTextKey];
  }

  // "Jupiter › Saturn": the lords above a sub-period list, so its place in the tree is always clear.
  protected pathLabel(period: DashaPeriod): string {
    return period.path.map((lord) => this.tr().planet(lord)).join(' › ');
  }

  protected toggle(period: DashaPeriod): void {
    this.expanded.update((ids) => {
      const next = new Set(ids);
      if (next.has(period.id)) {
        // Closing a period closes everything inside it too.
        [...next].filter((id) => id.startsWith(period.id)).forEach((id) => next.delete(id));
      } else {
        next.add(period.id);
      }
      return next;
    });
  }

  // Opens the tree down to today's Prana Dasha and moves focus there.
  protected showCurrent(): void {
    const chain = this.current();
    if (!chain.length) {
      return;
    }
    this.expanded.update((ids) => new Set([...ids, ...chain.slice(0, -1).map(({ id }) => id)]));
    this.focusPeriod(chain[chain.length - 1].id);
  }

  protected collapseAll(): void {
    this.expanded.set(new Set());
  }

  // Dates down to Pratyantar; Sookshma and Prana periods last hours to days, so they show the time too.
  protected date(value: Date, level: number): string {
    return value.toLocaleString(this.tr().locale, {
      timeZone: this.timeZone(),
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(level >= 3 ? { hour: 'numeric', minute: '2-digit' } : {}),
    });
  }

  protected periodDuration(period: DashaPeriod): string {
    return this.duration(periodYears(period));
  }

  private duration(years: number): string {
    const tr = this.tr();
    const ms = years * 365.25 * DAY_MS;
    if (ms >= 30 * DAY_MS) {
      const parts = durationParts(years);
      return tr.tt(parts.y ? 'durationYmd' : 'durationMd', parts);
    }
    const totalMinutes = Math.round(ms / 60000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    return days
      ? tr.tt('durationDh', { d: days, h: hours })
      : tr.tt('durationHm', { h: hours, m: totalMinutes % 60 });
  }

  private focusPeriod(id: string): void {
    afterNextRender(
      () => {
        const element = this.host.nativeElement.querySelector<HTMLElement>(`[data-period="${id}"]`);
        element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        element?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
