import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { KETU_NAKSHATRAS, KetuNakshatra } from '../../pg/ketu-nakshatra.data';
import { PgPositionRow } from '../../pg/pg.model';
import { DvTranslator } from '../detailed-view.i18n';

// The Planet details tab: sign, degree, nakshatra, avastha and speed of the ascendant and every planet.
@Component({
  selector: 'app-dv-planets',
  templateUrl: './dv-planets.component.html',
  styleUrl: './dv-planets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvPlanetsComponent {
  tr = input.required<DvTranslator>();
  rows = input<PgPositionRow[]>([]);

  // A planet's nakshatra was pressed: open its predictions (Ketu nakshatras) or basic facts.
  nakshatraOpen = output<PgPositionRow>();

  protected isKetuNakshatra(nakshatra: string): nakshatra is KetuNakshatra {
    return (KETU_NAKSHATRAS as string[]).includes(nakshatra);
  }
}
