import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { D1Chart } from '../../../shared/services';
import { ChartExtraLabel, RasiChartComponent } from '../../../shared/ui';
import { PgChartStyle } from '../../pg/pg.model';
import { ASHTAKAVARGA_GRAHAS, buildAshtakavarga } from '../detailed-view-ashtakavarga.util';
import { DvTranslator } from '../detailed-view.i18n';

const total = (points: number[]) => points.reduce((sum, value) => sum + value, 0);

const toLabels = (points: number[]): ChartExtraLabel[] =>
  points.map((value, rasi) => ({ rasi, text: String(value) }));

// The Ashtakavarga tab: Sarvashtakavarga as a chart and a table of every planet's points by house, then a
// Bhinnashtakavarga chart for each of the seven planets. Charts follow the page's North or South Indian style.
@Component({
  selector: 'app-dv-ashtakavarga',
  imports: [RasiChartComponent],
  templateUrl: './dv-ashtakavarga.component.html',
  styleUrl: './dv-ashtakavarga.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvAshtakavargaComponent {
  tr = input.required<DvTranslator>();
  chart = input.required<D1Chart>();
  chartStyle = input.required<PgChartStyle>();

  private points = computed(() => buildAshtakavarga(this.chart()));

  // The signs and the Ascendant only: the points take the planets' place.
  protected emptyChart = computed<D1Chart>(() => ({
    ascendantRasi: this.chart().ascendantRasi,
    grahas: [],
  }));

  protected savLabels = computed(() => toLabels(this.points().sav));
  protected savTotal = computed(() => total(this.points().sav));

  protected planets = computed(() =>
    ASHTAKAVARGA_GRAHAS.map((graha) => {
      const points = this.points().bav[graha];
      const position = this.chart().grahas.find((item) => item.graha === graha)!;
      const signStart = position.rasi * 30;
      return {
        graha,
        total: total(points),
        labels: toLabels(points),
        // The planet itself, named in its own sign, which is shaded.
        chart: { ...this.emptyChart(), grahas: [position] },
        sign: { from: signStart, to: signStart + 30 },
      };
    }),
  );

  // One row per house, from the Ascendant's sign.
  protected rows = computed(() => {
    const { bav, sav } = this.points();
    return Array.from({ length: 12 }, (_, i) => {
      const rasi = (this.chart().ascendantRasi + i) % 12;
      return {
        house: i + 1,
        rasi,
        points: ASHTAKAVARGA_GRAHAS.map((graha) => bav[graha][rasi]),
        sav: sav[rasi],
      };
    });
  });

  protected summary = computed(() => {
    const tr = this.tr();
    const { sav } = this.points();
    const signsWith = (value: number) =>
      sav.flatMap((points, rasi) => (points === value ? [tr.rasi(rasi)] : [])).join(', ');
    const most = Math.max(...sav);
    const least = Math.min(...sav);
    return tr.tt('savSummary', {
      strong: signsWith(most),
      most,
      weak: signsWith(least),
      least,
    });
  });
}
