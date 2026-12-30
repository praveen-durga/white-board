import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { BirthDetails } from '../../../../shared/models';
import { D1Chart } from '../../../../shared/services';
import { RasiChartComponent } from '../../../../shared/ui';
import { findGraha, formatDegreeInRasi } from '../../../../shared/utils';
import { PgChartStyle } from '../../../pg/pg.model';
import { DvProgressionTextKey, progressionText } from '../../detailed-view-progression.i18n';
import {
  currentProgressionYear,
  MAX_PROGRESSION_AGE,
  nadiMainProgression,
} from '../../detailed-view-progression.util';
import { DvTranslator } from '../../detailed-view.i18n';
import { DvYearNavComponent } from '../dv-year-nav/dv-year-nav.component';

// Nadi main progression: Jupiter, Saturn, Rahu and Ketu moved at a fixed rate from their natal places, in the outer
// ring of the birth chart. Counted in whole months from the month of birth; opens at this year's birth month.
@Component({
  selector: 'app-dv-nadi-progression',
  imports: [RasiChartComponent, DvYearNavComponent],
  templateUrl: './dv-nadi-progression.component.html',
  styleUrl: './dv-nadi-progression.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvNadiProgressionComponent {
  tr = input.required<DvTranslator>();
  chart = input.required<D1Chart>();
  details = input.required<BirthDetails>();
  chartStyle = input.required<PgChartStyle>();

  protected birthYear = computed(() => Number(this.details().dob.slice(0, 4)));

  // Months are counted from January of year 0.
  protected birthMonthIndex = computed(
    () => this.birthYear() * 12 + Number(this.details().dob.slice(5, 7)) - 1,
  );
  protected lastMonthIndex = computed(() => this.birthMonthIndex() + MAX_PROGRESSION_AGE * 12);
  protected monthIndex = linkedSignal(
    () => currentProgressionYear(this.birthYear()) * 12 + (this.birthMonthIndex() % 12),
  );
  protected year = computed(() => Math.floor(this.monthIndex() / 12));
  protected month = computed(() => this.monthIndex() % 12);

  protected monthNames = computed(() =>
    Array.from({ length: 12 }, (_, month) =>
      new Date(Date.UTC(2000, month, 1)).toLocaleDateString(this.tr().locale, {
        timeZone: 'UTC',
        month: 'long',
      }),
    ),
  );

  private elapsedMonths = computed(() => this.monthIndex() - this.birthMonthIndex());
  protected age = computed(() =>
    this.t('nadiAge', {
      years: Math.floor(this.elapsedMonths() / 12),
      months: this.elapsedMonths() % 12,
    }),
  );

  protected progressed = computed(() =>
    nadiMainProgression(this.chart(), this.elapsedMonths() / 12),
  );

  protected rows = computed(() => {
    const { grahas, ascendantRasi } = this.chart();
    return this.progressed().map(({ graha, longitude, rasi }) => ({
      graha,
      natal: this.position(findGraha(grahas, graha).longitude),
      progressed: this.position(longitude),
      house: ((rasi - ascendantRasi + 12) % 12) + 1,
    }));
  });

  protected t(key: DvProgressionTextKey, params: Record<string, string | number> = {}): string {
    return progressionText(this.tr().lang, key, params);
  }

  protected setMonthIndex(index: number): void {
    this.monthIndex.set(
      Math.min(this.lastMonthIndex(), Math.max(this.birthMonthIndex(), index)),
    );
  }

  protected onMonthChange(event: Event): void {
    const field = event.target as HTMLSelectElement;
    this.setMonthIndex(this.year() * 12 + Number(field.value));
    // A month before birth is not taken.
    field.value = String(this.month());
  }

  private position(longitude: number): string {
    return `${this.tr().rasi(Math.floor(longitude / 30))} ${formatDegreeInRasi(longitude)}`;
  }
}
