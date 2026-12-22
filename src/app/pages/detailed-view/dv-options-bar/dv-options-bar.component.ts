import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PG_ASPECT_OPTIONS } from '../../pg/pg.data';
import { PgAspectKind, PgAspectMode } from '../../pg/pg.model';
import { DvTranslator } from '../detailed-view.i18n';

// The options both charts share: transits, Arudha padas, the aspect system and Clear aspects.
@Component({
  selector: 'app-dv-options-bar',
  templateUrl: './dv-options-bar.component.html',
  styleUrl: './dv-options-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvOptionsBarComponent {
  tr = input.required<DvTranslator>();
  showTransit = input(false);
  showArudhas = input(false);
  aspectMode = input<PgAspectMode>('none');

  transitToggle = output<boolean>();
  arudhasToggle = output<boolean>();
  aspectPick = output<PgAspectKind>();
  clearAspects = output<void>();

  protected aspectOptions = PG_ASPECT_OPTIONS;
}
