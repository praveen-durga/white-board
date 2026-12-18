import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Graha } from '../../../shared/services';
import {
  KETU_NAKSHATRA_NOTES,
  KETU_NAKSHATRA_RASI,
  KETU_NAKSHATRAS,
  KETU_PADA_NAVAMSA,
  KetuNakshatra,
  KnBlock,
} from '../ketu-nakshatra.data';

// Predictions for a planet in a Ketu nakshatra (Ashwini, Magha, Moola), opened from the planet positions table
// as a panel on the right, over the positions table.
// Shows only the planet's own nakshatra column of each table.
// A table row label naming one nakshatra pada, such as "Ashwini Pada 1".
const PADA_ROW = /^(Ashwini|Magha|Moola) Pada [1-4]$/;

@Component({
  selector: 'app-pg-ketu-nakshatra-dialog',
  templateUrl: './pg-ketu-nakshatra-dialog.component.html',
  styleUrl: './pg-ketu-nakshatra-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'dialog().nativeElement.close()' },
})
export class PgKetuNakshatraDialogComponent {
  graha = input.required<Graha>();
  nakshatra = input.required<KetuNakshatra>();
  pada = input.required<number>();

  closed = output<void>();

  protected dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected rasi = computed(() => KETU_NAKSHATRA_RASI[this.nakshatra()]);
  protected column = computed(() => KETU_NAKSHATRAS.indexOf(this.nakshatra()));
  protected navamsa = computed(() => KETU_PADA_NAVAMSA[this.pada() - 1]);

  protected blocks = computed<KnBlock[]>(() => KETU_NAKSHATRA_NOTES[this.graha()]);

  // Every pada-wise line for this nakshatra and pada, gathered at the top of the dialog.
  protected padaHighlights = computed(() =>
    this.blocks().flatMap((block) =>
      block.kind === 'padas'
        ? [{ title: block.title, lines: block.padas[this.nakshatra()][this.pada() - 1] }]
        : [],
    ),
  );

  // Blocks about one nakshatra only are shown for that nakshatra alone.
  // Tables with one row per nakshatra pada (e.g. "Magha Pada 1") keep only this planet's pada, and are dropped
  // when it has none.
  protected visibleBlocks = computed(() => {
    const ownPada = `${this.nakshatra()} Pada ${this.pada()}`;
    return this.blocks().flatMap((block): KnBlock[] => {
      if (block.kind === 'fields') {
        return block.nakshatra === this.nakshatra() ? [block] : [];
      }
      if (block.kind === 'table' && block.rows.some((row) => PADA_ROW.test(row[0]))) {
        const rows = block.rows.filter((row) => row[0] === ownPada);
        return rows.length ? [{ ...block, rows }] : [];
      }
      return [block];
    });
  });

  // Opened without a backdrop, as a panel over the planet positions, so the charts stay visible and usable.
  constructor() {
    afterNextRender(() => this.dialog().nativeElement.show());
  }
}
