import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type DvBar = {
  id: string;
  badge: string;
  label: string;
  // A smaller line under the label (e.g. the house's sign).
  labelDetail?: string;
  // The value written above the column, its unit, and a smaller line under the label.
  value: string;
  unit: string;
  valueDetail?: string;
  // "Rank 1": columns run strongest first.
  rank: string;
  // Column height and the optional minimum marker, as percentages of the scale.
  percent: number;
  markPercent?: number;
  tone: 'strong' | 'weak' | 'top' | 'plain';
  // A word under the column (with an icon) so strength never rests on colour alone.
  status?: { strong: boolean; label: string };
};

// A vertical column graph with each value written above its column and the name under it. The columns are
// decoration for sighted readers; the list's text carries every value, so screen readers read a plain list.
@Component({
  selector: 'app-dv-bars',
  templateUrl: './dv-bars.component.html',
  styleUrl: './dv-bars.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvBarsComponent {
  bars = input.required<DvBar[]>();
  // Whole units on the scale; a faint grid line marks each one.
  steps = input(10);
  caption = input('');
  captionHidden = input(false);

  // The value sits above its column, or above the minimum line when that is higher, so the two never collide.
  protected valueBottom(bar: DvBar): number {
    return Math.max(bar.percent, bar.markPercent ?? 0);
  }
}
