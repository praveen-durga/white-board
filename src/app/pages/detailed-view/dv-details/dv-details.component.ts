import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { KETU_NAKSHATRAS, KetuNakshatra } from '../../pg/ketu-nakshatra.data';
import { PgPanchangRow, PgPositionRow } from '../../pg/pg.model';
import { DvTranslator } from '../detailed-view.i18n';

// Below the charts: the planet positions table, and the panchang with its special points.
@Component({
  selector: 'app-dv-details',
  templateUrl: './dv-details.component.html',
  styleUrl: './dv-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvDetailsComponent {
  tr = input.required<DvTranslator>();
  positionRows = input<PgPositionRow[]>([]);
  panchangRows = input<PgPanchangRow[]>([]);
  specialPointRows = input<PgPanchangRow[]>([]);

  // A planet in a Ketu nakshatra was pressed: open its predictions.
  ketuNakshatraOpen = output<PgPositionRow>();

  protected isKetuNakshatra(nakshatra: string): nakshatra is KetuNakshatra {
    return (KETU_NAKSHATRAS as string[]).includes(nakshatra);
  }
}
