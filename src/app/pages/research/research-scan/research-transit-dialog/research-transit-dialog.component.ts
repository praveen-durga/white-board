import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  Ayanamsa,
  D1Chart,
  EphemerisService,
  GrahaPosition,
  NodeType,
} from '../../../../shared/services';
import { RasiChartComponent } from '../../../../shared/ui';
import { formatDegreeInRasi, GRAHA_ABBREVIATIONS, RASI_NAMES } from '../../../../shared/utils';
import { RESEARCH_GROUPS } from '../../research.data';
import { d1ResearchLabels, researchPoints } from '../../research.util';
import { ScanRow } from '../research-scan.model';

const DAY_MS = 24 * 60 * 60 * 1000;

// "YYYY-MM-DD" for a date input, in UTC as the scan's dates are.
const toInputDate = (date: Date) => date.toISOString().slice(0, 10);

export type TransitView = { row: ScanRow; start: Date; end: Date };

// Natal chart with the transit planets of a chosen day of a match window on the outer ring.
@Component({
  selector: 'app-research-transit-dialog',
  imports: [KeyValuePipe, FormsModule, RasiChartComponent],
  templateUrl: './research-transit-dialog.component.html',
  styleUrl: './research-transit-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResearchTransitDialogComponent {
  chart = input.required<D1Chart>();
  ayanamsa = input.required<Ayanamsa>();
  nodeType = input.required<NodeType>();
  view = input<TransitView | null>(null);
  closed = output<void>();

  private ephemeris = inject(EphemerisService);
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected date = signal('');
  protected transit = signal<GrahaPosition[] | null>(null);
  protected abbreviations = GRAHA_ABBREVIATIONS;

  // The window's last day is the day before its end.
  protected minDate = computed(() => {
    const view = this.view();
    return view ? toInputDate(view.start) : '';
  });
  protected maxDate = computed(() => {
    const view = this.view();
    return view
      ? toInputDate(new Date(Math.max(view.start.getTime(), view.end.getTime() - DAY_MS)))
      : '';
  });

  // Research points as badges on the natal chart, so transits over them are easy to see.
  protected labels = computed(() =>
    d1ResearchLabels(
      researchPoints(this.chart()),
      RESEARCH_GROUPS.map(({ key }) => key),
    ),
  );

  protected transitRows = computed(() =>
    (this.transit() ?? []).map(({ graha, longitude, isRetrograde }) => ({
      graha,
      position: `${RASI_NAMES[Math.floor(longitude / 30)]} ${formatDegreeInRasi(longitude)}${isRetrograde ? ' (R)' : ''}`,
    })),
  );

  constructor() {
    effect(() => {
      const view = this.view();
      const dialog = this.dialog().nativeElement;
      if (!view) {
        dialog.close();
        return;
      }
      if (!dialog.open) {
        dialog.showModal();
      }
      void this.onDateChange(toInputDate(view.start));
    });
  }

  // Transits are cast at noon UTC of the chosen day; planet positions don't depend on the place.
  protected async onDateChange(value: string): Promise<void> {
    this.date.set(value);
    if (!value) {
      return;
    }
    const chart = await this.ephemeris.calculateD1Chart(
      new Date(`${value}T12:00:00Z`),
      0,
      0,
      this.ayanamsa(),
      this.nodeType(),
    );
    if (this.date() === value) {
      this.transit.set(chart.grahas);
    }
  }

  protected onStep(days: number): void {
    const next = toInputDate(
      new Date(new Date(`${this.date()}T00:00:00Z`).getTime() + days * DAY_MS),
    );
    if (next >= this.minDate() && next <= this.maxDate()) {
      void this.onDateChange(next);
    }
  }

  // Backdrop clicks close it. Returns nothing: a handler returning false would cancel the click.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.dialog().nativeElement.close();
    }
  }
}
