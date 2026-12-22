import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BirthDetails } from '../../../shared/models';
import { PgChartStyle } from '../../pg/pg.model';
import { DV_LANGUAGES, DvLang, DvTranslator } from '../detailed-view.i18n';

// The detailed view's header: Home, the name and birth details, and the language, chart style and text-size controls.
@Component({
  selector: 'app-dv-header',
  imports: [RouterLink],
  templateUrl: './dv-header.component.html',
  styleUrl: './dv-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvHeaderComponent {
  tr = input.required<DvTranslator>();
  details = input<BirthDetails | null>(null);
  birthDate = input('');
  birthTime = input('');
  lang = input.required<DvLang>();
  chartStyle = input.required<PgChartStyle>();
  textPercent = input.required<number>();
  canShrinkText = input(true);
  canGrowText = input(true);

  langChange = output<DvLang>();
  styleChange = output<PgChartStyle>();
  // -1 = smaller, 1 = larger.
  textSize = output<1 | -1>();

  protected languages = DV_LANGUAGES;
  protected styleOptions: { value: PgChartStyle }[] = [{ value: 'north' }, { value: 'south' }];
}
