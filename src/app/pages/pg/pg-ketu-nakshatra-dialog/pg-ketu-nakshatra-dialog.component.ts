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
import { KETU_NAKSHATRAS, KetuNakshatra, KnLabelKey, KnLang } from '../ketu-nakshatra.data';
import { KN_CONTENT } from '../ketu-nakshatra.i18n';

// Notes for a planet in a Ketu nakshatra (Ashwini, Magha, Moola), from the "Nakshatra Study – Quick Reference"
// PDF. Opened from the planet positions table as a panel on the right, over the positions table.
// Shows only the planet's own nakshatra column of each table, with its pada highlighted.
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
  // The detailed view shows the dialog in its own language; other pages use English.
  lang = input<KnLang>('en');

  closed = output<void>();

  protected dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected content = computed(() => KN_CONTENT[this.lang()]);
  protected column = computed(() => KETU_NAKSHATRAS.indexOf(this.nakshatra()) + 1);
  protected info = computed(() => this.content().info[this.nakshatra()]);
  protected navamsa = computed(() => this.content().navamsa[this.pada() - 1]);
  protected notes = computed(() => this.content().notes[this.graha()]);
  protected nakshatraName = computed(() => this.content().nakshatras[this.nakshatra()]);
  protected isNode = computed(() => this.graha() === 'Rahu' || this.graha() === 'Ketu');

  // The pada note for this planet, nakshatra and pada.
  protected padaNote = computed(() => this.notes().padas[this.pada() - 1][this.column() - 1]);

  protected title = computed(() =>
    this.t('title', {
      graha: this.content().planets[this.graha()],
      nakshatra: this.nakshatraName(),
      pada: this.pada(),
    }),
  );

  // A label with {name} placeholders filled in.
  protected t(key: KnLabelKey, params: Record<string, string | number> = {}): string {
    return this.content().labels[key].replace(/\{(\w+)\}/g, (match, name) =>
      name in params ? String(params[name]) : match,
    );
  }

  // Opened without a backdrop, as a panel over the planet positions, so the charts stay visible and usable.
  constructor() {
    afterNextRender(() => this.dialog().nativeElement.show());
  }
}
