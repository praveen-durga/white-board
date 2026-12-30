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
import { RASI_LORD } from '../../../shared/utils';
import { DvTranslator } from '../../detailed-view/detailed-view.i18n';
import { KnLabelKey, KnLang } from '../ketu-nakshatra.data';
import { KN_CONTENT } from '../ketu-nakshatra.i18n';
import { NAKSHATRA_BASICS, NAKSHATRA_LORD_LABEL } from '../nakshatra-basics.data';
import { NAKSHATRA_LORD_CYCLE, NAKSHATRA_NAMES } from '../pg.data';

// Arc minutes, so that the boundaries stay whole numbers.
const SIGN = 30 * 60;
const NAKSHATRA = 800;
const PADA = NAKSHATRA / 4;

const degrees = (minutes: number) =>
  `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`;

// Basic facts of the nakshatra and pada a planet is in, for the nakshatras without full notes.
// Looks and behaves like the Ketu nakshatra dialog, whose styles it shares.
@Component({
  selector: 'app-pg-nakshatra-dialog',
  templateUrl: './pg-nakshatra-dialog.component.html',
  styleUrl: '../pg-ketu-nakshatra-dialog/pg-ketu-nakshatra-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'dialog().nativeElement.close()' },
})
export class PgNakshatraDialogComponent {
  graha = input.required<Graha>();
  // English name, as in NAKSHATRA_NAMES.
  nakshatra = input.required<string>();
  pada = input.required<number>();
  // The detailed view shows the dialog in its own language; other pages use English.
  lang = input<KnLang>('en');

  closed = output<void>();

  protected dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  private tr = computed(() => new DvTranslator(this.lang()));
  private index = computed(() => NAKSHATRA_NAMES.findIndex((name) => name === this.nakshatra()));

  protected nakshatraName = computed(() => this.tr().nakshatra(this.index()));
  protected number = computed(() => this.index() + 1);
  protected lordLabel = computed(() => NAKSHATRA_LORD_LABEL[this.lang()]);
  protected lord = computed(() => this.tr().planet(NAKSHATRA_LORD_CYCLE[this.index() % 9]));
  protected basics = computed(() => NAKSHATRA_BASICS[NAKSHATRA_NAMES[this.index()]]?.[this.lang()]);

  // The part of the nakshatra in each sign it covers (one or two signs).
  protected signs = computed(() => {
    const start = this.index() * NAKSHATRA;
    const end = start + NAKSHATRA;
    const first = Math.floor(start / SIGN);
    const last = Math.floor((end - 1) / SIGN);
    return (first === last ? [first] : [first, last]).map((rasi) => ({
      name: this.tr().rasi(rasi),
      lord: this.tr().planet(RASI_LORD[rasi]),
      range: `${degrees(Math.max(start - rasi * SIGN, 0))}–${degrees(Math.min(end - rasi * SIGN, SIGN))}`,
    }));
  });
  protected signLords = computed(() =>
    this.signs()
      .map(({ lord }) => lord)
      .filter((lord, i, lords) => lords.indexOf(lord) === i)
      .join(', '),
  );

  protected navamsa = computed(() => {
    const padaIndex = this.index() * 4 + this.pada() - 1;
    const rasi = padaIndex % 12;
    const from = (padaIndex * PADA) % SIGN;
    return {
      rasi: this.tr().rasi(rasi),
      lord: this.tr().planet(RASI_LORD[rasi]),
      range: `${degrees(from)}–${degrees(from + PADA)}`,
    };
  });

  protected title = computed(() =>
    this.t('title', {
      graha: this.tr().planet(this.graha()),
      nakshatra: this.nakshatraName(),
      pada: this.pada(),
    }),
  );

  // A label with {name} placeholders filled in.
  protected t(key: KnLabelKey, params: Record<string, string | number> = {}): string {
    return KN_CONTENT[this.lang()].labels[key].replace(/\{(\w+)\}/g, (match, name) =>
      name in params ? String(params[name]) : match,
    );
  }

  // Opened without a backdrop, as a panel over the planet positions, so the charts stay visible and usable.
  constructor() {
    afterNextRender(() => this.dialog().nativeElement.show());
  }
}
