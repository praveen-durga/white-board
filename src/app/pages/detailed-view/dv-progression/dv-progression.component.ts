import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { BirthDetails } from '../../../shared/models';
import { D1Chart } from '../../../shared/services';
import { PgChartStyle } from '../../pg/pg.model';
import { progressionText } from '../detailed-view-progression.i18n';
import { DvTranslator } from '../detailed-view.i18n';
import { DvNadiProgressionComponent } from './dv-nadi-progression/dv-nadi-progression.component';
import { DvWesternProgressionComponent } from './dv-western-progression/dv-western-progression.component';

type ProgressionSystem = 'nadi' | 'western';

// The Progression tab, with a tab each for the Nadi and the Western progression. Western is built when first opened;
// both then keep their year.
@Component({
  selector: 'app-dv-progression',
  imports: [DvNadiProgressionComponent, DvWesternProgressionComponent],
  templateUrl: './dv-progression.component.html',
  styleUrl: './dv-progression.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvProgressionComponent {
  tr = input.required<DvTranslator>();
  chart = input.required<D1Chart>();
  details = input.required<BirthDetails>();
  chartStyle = input.required<PgChartStyle>();
  birth = input.required<Date>();

  protected systems: ProgressionSystem[] = ['nadi', 'western'];
  protected active = signal<ProgressionSystem>('nadi');
  protected isWesternOpened = signal(false);

  protected t(key: ProgressionSystem | 'systems'): string {
    return progressionText(this.tr().lang, key);
  }

  protected select(system: ProgressionSystem): void {
    this.active.set(system);
    if (system === 'western') {
      this.isWesternOpened.set(true);
    }
  }

  // With two tabs, either arrow goes to the other one.
  protected onTabKey(event: KeyboardEvent): void {
    const next =
      event.key === 'ArrowLeft' || event.key === 'ArrowRight'
        ? this.active() === 'nadi'
          ? 'western'
          : 'nadi'
        : event.key === 'Home'
          ? 'nadi'
          : event.key === 'End'
            ? 'western'
            : null;
    if (next) {
      event.preventDefault();
      this.select(next);
      document.getElementById(`dv-progression-tab-${next}`)?.focus({ preventScroll: true });
    }
  }
}
