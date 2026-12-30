import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { BirthDetails } from '../../../shared/models';
import { D1Chart } from '../../../shared/services';
import { PgChartStyle, PgPanchangRow, PgPositionRow } from '../../pg/pg.model';
import { DvAshtakavargaComponent } from '../dv-ashtakavarga/dv-ashtakavarga.component';
import { DvDashaComponent } from '../dv-dasha/dv-dasha.component';
import { DvKpComponent } from '../dv-kp/dv-kp.component';
import { DvPanchangComponent } from '../dv-panchang/dv-panchang.component';
import { DvPlanetsComponent } from '../dv-planets/dv-planets.component';
import { DvProgressionComponent } from '../dv-progression/dv-progression.component';
import { DvShadbalaComponent } from '../dv-shadbala/dv-shadbala.component';
import { DvTransitComponent } from '../dv-transit/dv-transit.component';
import { ShadbalaInputs } from '../detailed-view-shadbala.util';
import { DvTabTextKey } from '../detailed-view-tabs.i18n';
import { DvTranslator } from '../detailed-view.i18n';

export type DvTab =
  'planets' | 'panchang' | 'dasha' | 'shadbala' | 'ashtakavarga' | 'progression' | 'transit' | 'kp';

// Tabs that fit the screen are scrolled into place when opened.
const TABS: { key: DvTab; label: DvTabTextKey; fits?: boolean }[] = [
  { key: 'planets', label: 'tabPlanets' },
  { key: 'panchang', label: 'tabPanchang' },
  { key: 'dasha', label: 'tabDasha' },
  { key: 'shadbala', label: 'tabShadbala' },
  { key: 'ashtakavarga', label: 'tabAshtakavarga' },
  { key: 'progression', label: 'tabProgression', fits: true },
  { key: 'transit', label: 'tabTransit', fits: true },
  { key: 'kp', label: 'tabKp', fits: true },
];

// Below the charts: tabs for the planet details, the panchang, the Vimshottari dasha, Shadbala, Ashtakavarga,
// progressions, transits and KP.
// A tab is built the first time it is opened and then kept, so an opened dasha tree survives switching tabs.
@Component({
  selector: 'app-dv-details',
  imports: [
    DvPlanetsComponent,
    DvPanchangComponent,
    DvDashaComponent,
    DvShadbalaComponent,
    DvAshtakavargaComponent,
    DvProgressionComponent,
    DvTransitComponent,
    DvKpComponent,
  ],
  templateUrl: './dv-details.component.html',
  styleUrl: './dv-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvDetailsComponent {
  tr = input.required<DvTranslator>();
  details = input.required<BirthDetails>();
  chart = input.required<D1Chart>();
  chartStyle = input.required<PgChartStyle>();
  birth = input.required<Date>();
  timeZone = input.required<string>();
  positionRows = input<PgPositionRow[]>([]);
  panchangRows = input<PgPanchangRow[]>([]);
  specialPointRows = input<PgPanchangRow[]>([]);
  shadbalaInputs = input<ShadbalaInputs | null>(null);

  // A planet's nakshatra was pressed: open its predictions (Ketu nakshatras) or basic facts.
  nakshatraOpen = output<PgPositionRow>();

  private injector = inject(Injector);
  private section = viewChild.required<ElementRef<HTMLElement>>('section');

  protected tabs = TABS;
  protected active = signal<DvTab>('planets');
  protected opened = signal<ReadonlySet<DvTab>>(new Set(['planets']));

  protected moonLongitude(): number {
    return this.chart().grahas.find(({ graha }) => graha === 'Moon')!.longitude;
  }

  protected select(tab: DvTab): void {
    this.active.set(tab);
    this.opened.update((tabs) => (tabs.has(tab) ? tabs : new Set([...tabs, tab])));
    if (TABS.find(({ key }) => key === tab)?.fits) {
      afterNextRender(() => this.section().nativeElement.scrollIntoView({ block: 'start' }), {
        injector: this.injector,
      });
    }
  }

  // Arrow keys, Home and End move between tabs (and open them), as the ARIA tabs pattern expects.
  protected onTabKey(event: KeyboardEvent): void {
    const index = TABS.findIndex(({ key }) => key === this.active());
    const last = TABS.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : event.key === 'ArrowLeft'
          ? (index + last) % TABS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : -1;
    if (next < 0) {
      return;
    }
    event.preventDefault();
    this.select(TABS[next].key);
    document.getElementById(`dv-tab-${TABS[next].key}`)?.focus({ preventScroll: true });
  }
}
