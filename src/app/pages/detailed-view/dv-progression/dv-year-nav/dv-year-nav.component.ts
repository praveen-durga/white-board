import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { DvProgressionTextKey, progressionText } from '../../detailed-view-progression.i18n';
import {
  currentProgressionYear,
  MAX_PROGRESSION_AGE,
} from '../../detailed-view-progression.util';
import { DvTranslator } from '../../detailed-view.i18n';

// Previous year, the year itself, Next year and This year, from birth to the greatest age shown.
@Component({
  selector: 'app-dv-year-nav',
  templateUrl: './dv-year-nav.component.html',
  styleUrl: './dv-year-nav.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvYearNavComponent {
  tr = input.required<DvTranslator>();
  birthYear = input.required<number>();
  year = model.required<number>();

  protected maxAge = MAX_PROGRESSION_AGE;

  protected t(key: DvProgressionTextKey): string {
    return progressionText(this.tr().lang, key);
  }

  protected showCurrent(): void {
    this.year.set(currentProgressionYear(this.birthYear()));
  }

  protected onYearChange(event: Event): void {
    const field = event.target as HTMLInputElement;
    const value = Math.trunc(Number(field.value));
    if (value) {
      const first = this.birthYear();
      this.year.set(Math.min(first + MAX_PROGRESSION_AGE, Math.max(first, value)));
    }
    field.value = String(this.year());
  }
}
