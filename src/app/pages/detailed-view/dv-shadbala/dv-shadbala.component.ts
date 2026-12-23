import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { D1Chart } from '../../../shared/services';
import {
  BhavaBalaRow,
  buildBhavaBalaRows,
  buildShadbalaRows,
  ShadbalaInputs,
  ShadbalaRow,
} from '../detailed-view-shadbala.util';
import { DvTabTextKey } from '../detailed-view-tabs.i18n';
import { DvBar, DvBarsComponent } from '../dv-bars/dv-bars.component';
import { DvTranslator } from '../detailed-view.i18n';

type TableLine = {
  key: DvTabTextKey;
  value: (row: ShadbalaRow) => number;
  digits?: number;
  // Sub-components show only with the breakdown open.
  part?: boolean;
  // Totals stand out.
  total?: boolean;
};

const TABLE_LINES: TableLine[] = [
  { key: 'sthana', value: (row) => row.sthana.total },
  { key: 'uccha', value: (row) => row.sthana.uccha, part: true },
  { key: 'saptavargaja', value: (row) => row.sthana.saptavargaja, part: true },
  { key: 'ojhayugma', value: (row) => row.sthana.ojhayugma, part: true },
  { key: 'kendradi', value: (row) => row.sthana.kendradi, part: true },
  { key: 'drekkana', value: (row) => row.sthana.drekkana, part: true },
  { key: 'dig', value: (row) => row.dig },
  { key: 'kaala', value: (row) => row.kaala.total },
  { key: 'nataUnnata', value: (row) => row.kaala.nataUnnata, part: true },
  { key: 'paksha', value: (row) => row.kaala.paksha, part: true },
  { key: 'tribhaga', value: (row) => row.kaala.tribhaga, part: true },
  { key: 'varsha', value: (row) => row.kaala.varsha, part: true },
  { key: 'maasa', value: (row) => row.kaala.maasa, part: true },
  { key: 'vaara', value: (row) => row.kaala.vaara, part: true },
  { key: 'horaBala', value: (row) => row.kaala.hora, part: true },
  { key: 'ayana', value: (row) => row.kaala.ayana, part: true },
  { key: 'yuddha', value: (row) => row.kaala.yuddha, part: true },
  { key: 'chesta', value: (row) => row.chesta },
  { key: 'naisargika', value: (row) => row.naisargika },
  { key: 'drig', value: (row) => row.drig },
  { key: 'totalVirupas', value: (row) => row.total, total: true },
  { key: 'totalRupas', value: (row) => row.rupas, total: true },
  { key: 'minRupas', value: (row) => row.minimum },
  { key: 'ratio', value: (row) => row.percent / 100 },
  { key: 'rank', value: (row) => row.rank, digits: 0 },
  { key: 'ishta', value: (row) => row.ishta },
  { key: 'kashta', value: (row) => row.kashta },
];

// Bar lengths run from 0 to the next whole rupa above the largest value.
function scaleFor(values: number[]): number {
  return Math.max(1, Math.ceil(Math.max(...values) + 0.25));
}

// The Shadbala tab: each planet's six-fold strength against its minimum, and the strength of each house, as column
// graphs (planets by rank, houses 1st to 12th) with every value written on them, then the full tables.
@Component({
  selector: 'app-dv-shadbala',
  imports: [DvBarsComponent],
  templateUrl: './dv-shadbala.component.html',
  styleUrl: './dv-shadbala.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvShadbalaComponent {
  tr = input.required<DvTranslator>();
  chart = input.required<D1Chart>();
  // Null when the birth day's sunrise could not be worked out.
  inputs = input<ShadbalaInputs | null>(null);

  protected showBreakdown = signal(false);

  protected rows = computed(() => {
    const inputs = this.inputs();
    return inputs ? buildShadbalaRows(this.chart(), inputs) : [];
  });

  protected bhavaRows = computed(() => {
    const rows = this.rows();
    return rows.length ? buildBhavaBalaRows(this.chart(), rows) : [];
  });

  protected lines = computed(() =>
    TABLE_LINES.filter((line) => !line.part || this.showBreakdown()),
  );

  protected planetScale = computed(() =>
    scaleFor(this.rows().flatMap(({ rupas, minimum }) => [rupas, minimum])),
  );
  protected bhavaScale = computed(() => scaleFor(this.bhavaRows().map(({ rupas }) => rupas)));

  protected planetBars = computed(() => {
    const tr = this.tr();
    const scale = this.planetScale();
    return this.byRank(this.rows()).map((row): DvBar => {
      const strong = row.percent >= 100;
      return {
        id: row.graha,
        badge: tr.abbr(row.graha),
        label: tr.planet(row.graha),
        value: tr.num(row.rupas),
        unit: tr.tab.rupas,
        valueDetail: `${tr.tt('required', { value: tr.num(row.minimum, 1) })} · ${tr.tt('percentOfRequired', { value: tr.num(row.percent, 0) })}`,
        percent: this.percentOf(row.rupas, scale),
        markPercent: this.percentOf(row.minimum, scale),
        rank: `${tr.tab.rank} ${row.rank}`,
        tone: strong ? 'strong' : 'weak',
        status: { strong, label: strong ? tr.tab.strong : tr.tab.weak },
      };
    });
  });

  // Houses in their own order, 1st to 12th; the three strongest stand out.
  protected bhavaBars = computed(() => {
    const tr = this.tr();
    const scale = this.bhavaScale();
    return this.bhavaRows().map(
      (row): DvBar => ({
        id: String(row.house),
        badge: String(row.house),
        label: this.house(row),
        labelDetail: tr.rasi(row.rasi),
        value: tr.num(row.rupas),
        unit: tr.tab.rupas,
        rank: `${tr.tab.rank} ${row.rank}`,
        percent: this.percentOf(row.rupas, scale),
        tone: row.rank <= 3 ? 'top' : 'plain',
      }),
    );
  });

  protected planetSummary = computed(() => {
    const rows = this.rows();
    const tr = this.tr();
    const byRank = (rank: number) => rows.find((row) => row.rank === rank)!;
    return rows.length
      ? tr.tt('shadbalaSummary', {
          strong: tr.planet(byRank(1).graha),
          weak: tr.planet(byRank(rows.length).graha),
        })
      : '';
  });

  protected bhavaSummary = computed(() => {
    const rows = this.bhavaRows();
    const byRank = (rank: number) => rows.find((row) => row.rank === rank)!;
    return rows.length
      ? this.tr().tt('bhavaSummary', {
          strong: this.house(byRank(1)),
          weak: this.house(byRank(rows.length)),
        })
      : '';
  });

  protected house(row: BhavaBalaRow): string {
    const tr = this.tr();
    return tr.tt('houseN', { n: tr.ordinal(row.house) });
  }

  // The planet graph runs strongest first.
  private byRank<T extends { rank: number }>(rows: T[]): T[] {
    return [...rows].sort((a, b) => a.rank - b.rank);
  }

  private percentOf(value: number, scale: number): number {
    return Math.min(100, Math.max(0, (value / scale) * 100));
  }
}
