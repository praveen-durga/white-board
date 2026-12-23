import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type DvDashaNowItem = { id: string; level: string; lord: string; until: string };

// The dasha periods running today, Maha Dasha first, each with the date it ends.
@Component({
  selector: 'app-dv-dasha-now',
  templateUrl: './dv-dasha-now.component.html',
  styleUrl: './dv-dasha-now.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvDashaNowComponent {
  title = input.required<string>();
  items = input.required<DvDashaNowItem[]>();
}
