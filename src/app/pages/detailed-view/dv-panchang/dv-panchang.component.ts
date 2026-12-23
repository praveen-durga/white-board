import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PgPanchangRow } from '../../pg/pg.model';
import { DvTranslator } from '../detailed-view.i18n';

// The Panchang tab: the five limbs and the rest of the birth day's panchang, then the special points.
@Component({
  selector: 'app-dv-panchang',
  imports: [NgTemplateOutlet],
  templateUrl: './dv-panchang.component.html',
  styleUrl: './dv-panchang.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvPanchangComponent {
  tr = input.required<DvTranslator>();
  panchangRows = input<PgPanchangRow[]>([]);
  specialPointRows = input<PgPanchangRow[]>([]);
}
