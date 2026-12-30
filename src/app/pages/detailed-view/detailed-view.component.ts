import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BirthDetails } from '../../shared/models';
import {
  D1Chart,
  EphemerisService,
  Graha,
  GrahaPosition,
  STORE_KEYS,
  StoreService,
  VedicDay,
} from '../../shared/services';
import {
  bhavaChalitRasi,
  buildVargaChart,
  equalBhavaStarts,
  EXTENDED_VARGA_OPTIONS,
  wallTimeToUtc,
} from '../../shared/utils';
import { KETU_NAKSHATRAS, KetuNakshatra } from '../pg/ketu-nakshatra.data';
import {
  PG_BHAVA_CHALIT_OPTIONS,
  PG_CHALIT_EQUAL,
  PG_DEFAULT_VARGA,
} from '../pg/pg.data';
import { PgAspectKind, PgAspectMode, PgChartStyle, PgPositionRow } from '../pg/pg.model';
import { PgKetuNakshatraDialogComponent } from '../pg/pg-ketu-nakshatra-dialog/pg-ketu-nakshatra-dialog.component';
import { PgNakshatraDialogComponent } from '../pg/pg-nakshatra-dialog/pg-nakshatra-dialog.component';
import { buildPositionRows } from '../pg/utils/pg-positions.util';
import { DetailedChartComponent } from './detailed-chart/detailed-chart.component';
import { DvDetailsComponent } from './dv-details/dv-details.component';
import { DvHeaderComponent } from './dv-header/dv-header.component';
import { DvOptionsBarComponent } from './dv-options-bar/dv-options-bar.component';
import {
  arudhaPadas,
  groupJaiminiLabels,
  horaLagnaLongitude,
  karakamshaRasi,
} from '../pg/utils/pg-jaimini.util';
import { buildDvPanchangRows } from './detailed-view-panchang.util';
import { DV_LANGUAGES, DvLang, dvTranslator } from './detailed-view.i18n';
import { buildSpecialPointRows } from './detailed-view-points.util';
import { ShadbalaInputs } from './detailed-view-shadbala.util';
import { formatBirthDate, formatBirthTime, loadDetailedViewDetails } from './detailed-view.util';

// Text-size steps of the A− / A+ control, as a multiplier of the page's (already large) base sizes.
const TEXT_SCALES = [0.9, 1, 1.15, 1.3, 1.5];
const DEFAULT_TEXT_SCALE = 1;

type DetailedViewPrefs = { style: PgChartStyle; textScale: number; lang?: DvLang };

// A large-print view of a birth chart, opened in its own tab from the home page's "Detailed view" link: D1 and a
// varga side by side, then the planet positions and panchang. Built for senior citizens and anyone who needs
// larger text: big type, high contrast, generous touch targets and a text-size control.
@Component({
  selector: 'app-detailed-view',
  imports: [
    FormsModule,
    RouterLink,
    DetailedChartComponent,
    DvHeaderComponent,
    DvOptionsBarComponent,
    DvDetailsComponent,
    PgKetuNakshatraDialogComponent,
    PgNakshatraDialogComponent,
  ],
  templateUrl: './detailed-view.component.html',
  styleUrl: './detailed-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--dv-scale]': 'textScale()', '[attr.lang]': 'lang()' },
})
export class DetailedViewComponent {
  private ephemeris = inject(EphemerisService);
  private store = inject(StoreService);
  private title = inject(Title);

  // The link carries only an id; the birth details were saved in this browser by the home page.
  protected details: BirthDetails | null = loadDetailedViewDetails(
    inject(ActivatedRoute).snapshot.paramMap.get('id'),
  );

  protected status = signal<'loading' | 'ready' | 'invalid' | 'error'>(
    this.details ? 'loading' : 'invalid',
  );
  protected chart = signal<D1Chart | null>(null);
  private birth = signal<{ instant: Date; day: VedicDay | null } | null>(null);
  protected transitChart = signal<D1Chart | null>(null);
  protected transitAt = signal<Date | null>(null);
  private sripatiStarts = signal<number[] | null>(null);
  // Obliquity and ayanamsa at birth, for Shadbala.
  private shadbalaBase = signal<{ obliquity: number; ayanamsaDeg: number } | null>(null);

  // South Indian by default; a style picked here is remembered for this view.
  protected chartStyle = signal<PgChartStyle>('south');
  protected textScale = signal(DEFAULT_TEXT_SCALE);
  protected vargaKey = signal(PG_DEFAULT_VARGA);

  // Options shared by both charts: transits and the aspect system (none until one is chosen).
  protected showTransit = signal(false);
  protected showArudhas = signal(false);
  protected aspectMode = signal<PgAspectMode>('none');
  // Sign whose aspects stay drawn on each chart, picked from that chart's right-click menu.
  protected pinnedRasi = { d1: signal<number | null>(null), varga: signal<number | null>(null) };

  protected vargaOptions = [
    ...EXTENDED_VARGA_OPTIONS.map(({ key, label }) => ({ key, label })),
    ...PG_BHAVA_CHALIT_OPTIONS,
  ];

  // The page's language (English, Telugu or Hindi); everything on the page follows it.
  protected lang = signal<DvLang>('en');
  protected tr = computed(() => dvTranslator(this.lang()));

  protected birthDate = computed(() =>
    this.details ? formatBirthDate(this.details.dob, this.tr().locale) : '',
  );
  protected birthTime = computed(() =>
    this.details ? formatBirthTime(this.details.tob, this.tr().locale) : '',
  );

  protected canShrinkText = computed(() => this.textScale() > TEXT_SCALES[0]);
  protected canGrowText = computed(() => this.textScale() < TEXT_SCALES[TEXT_SCALES.length - 1]);
  protected textPercent = computed(() => Math.round(this.textScale() * 100));

  // Sign of a longitude in the chosen varga; Bhava Chalit places it by the birth chart's houses instead.
  private vargaRasi = computed<((longitude: number) => number) | null>(() => {
    const key = this.vargaKey();
    const option = EXTENDED_VARGA_OPTIONS.find((entry) => entry.key === key);
    if (option) {
      return option.calculateRasi;
    }
    const chart = this.chart();
    if (!chart) {
      return null;
    }
    const starts =
      key === PG_CHALIT_EQUAL
        ? chart.ascendantLongitude === undefined
          ? null
          : equalBhavaStarts(chart.ascendantLongitude)
        : this.sripatiStarts();
    return starts ? bhavaChalitRasi(chart.ascendantRasi, starts) : null;
  });

  protected vargaLabel = computed(() => {
    const key = this.vargaKey();
    return this.tr().varga(key, this.vargaOptions.find((option) => option.key === key)?.label ?? key);
  });

  protected vargaChart = computed(() => {
    const chart = this.chart();
    const toRasi = this.vargaRasi();
    return chart && toRasi ? buildVargaChart(chart, toRasi) : null;
  });

  protected d1Transit = computed<GrahaPosition[] | null>(() =>
    this.showTransit() ? (this.transitChart()?.grahas ?? null) : null,
  );

  // Under Bhava Chalit, transits fall into the birth chart's houses.
  protected vargaTransit = computed<GrahaPosition[] | null>(() => {
    const transit = this.transitChart();
    const toRasi = this.vargaRasi();
    return this.showTransit() && transit && toRasi ? buildVargaChart(transit, toRasi).grahas : null;
  });

  // Hora Lagna longitude, from the birth moment and the sunrise of its Vedic day.
  private horaLagna = computed(() => {
    const chart = this.chart();
    const birth = this.birth();
    return chart && birth?.day ? horaLagnaLongitude(chart, birth.instant, birth.day.sunrise) : null;
  });

  // As on the home page: D1 shows the Arudha padas, Karakamsha Lagna (KL) and Hora Lagna (HL); the varga shows
  // its own padas and HL's varga sign (none for Bhava Chalit, which has no signs of its own).
  protected d1Arudhas = computed(() => {
    const chart = this.chart();
    if (!this.showArudhas() || !chart) {
      return [];
    }
    const karakamsha = karakamshaRasi(chart);
    const hora = this.horaLagna();
    return groupJaiminiLabels([
      ...arudhaPadas(chart),
      ...(karakamsha === null ? [] : [{ rasi: karakamsha, name: 'KL' }]),
      ...(hora === null ? [] : [{ rasi: Math.floor(hora / 30), name: 'HL' }]),
    ]);
  });

  protected vargaArudhas = computed(() => {
    const chart = this.vargaChart();
    const toRasi = this.vargaRasi();
    const isChalit = PG_BHAVA_CHALIT_OPTIONS.some(({ key }) => key === this.vargaKey());
    if (!this.showArudhas() || !chart || !toRasi || isChalit) {
      return [];
    }
    const hora = this.horaLagna();
    return groupJaiminiLabels([
      ...arudhaPadas(chart),
      ...(hora === null ? [] : [{ rasi: toRasi(hora), name: 'HL' }]),
    ]);
  });

  protected anyTransit = computed(() => !!this.d1Transit());

  protected transitTime = computed(() => {
    const at = this.transitAt();
    return at && this.details
      ? at.toLocaleString(this.tr().locale, {
          timeZone: this.details.timezone,
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        })
      : '';
  });

  protected positionRows = computed(() => {
    const chart = this.chart();
    return chart ? buildPositionRows(chart) : [];
  });

  protected panchangRows = computed(() => {
    const chart = this.chart();
    const birth = this.birth();
    return chart && birth && this.details
      ? buildDvPanchangRows(chart, birth.instant, birth.day, this.details.timezone, this.tr())
      : [];
  });

  // Yogi / Avayogi, Dagdha rasis, 64th Navamsha and 22nd Dreshkana, shown under the panchang.
  protected specialPointRows = computed(() => {
    const chart = this.chart();
    return chart ? buildSpecialPointRows(chart, this.tr()) : [];
  });

  protected birthInstant = computed(() => this.birth()?.instant ?? null);

  // Shadbala needs the birth day's sunrise and sunset; without them its tab says so.
  protected shadbalaInputs = computed((): ShadbalaInputs | null => {
    const birth = this.birth();
    const base = this.shadbalaBase();
    return birth?.day && base && this.details
      ? { instant: birth.instant, day: birth.day, geoLongitude: this.details.lng, ...base }
      : null;
  });

  protected nakshatraNotes = signal<{
    graha: Graha;
    nakshatra: string;
    pada: number;
  } | null>(null);

  constructor() {
    const prefs = this.store.get<DetailedViewPrefs>(STORE_KEYS.DETAILED_VIEW);
    if (prefs?.style === 'north' || prefs?.style === 'south') {
      this.chartStyle.set(prefs.style);
    }
    if (prefs?.lang && DV_LANGUAGES.some(({ value }) => value === prefs.lang)) {
      this.lang.set(prefs.lang);
    }
    if (prefs && TEXT_SCALES.includes(prefs.textScale)) {
      this.textScale.set(prefs.textScale);
    }
    this.store.persistOnUnload<DetailedViewPrefs>(STORE_KEYS.DETAILED_VIEW, () => ({
      style: this.chartStyle(),
      textScale: this.textScale(),
      lang: this.lang(),
    }));

    // The tab's title follows the language too.
    effect(() => {
      const tr = this.tr();
      this.title.setTitle(`${this.details?.name || tr.text.birthChart} · ${tr.text.detailedView}`);
    });
    if (this.details) {
      void this.loadChart(this.details);
    }
  }

  protected onStyleChange(style: PgChartStyle): void {
    this.chartStyle.set(style);
  }

  protected onTextSize(direction: 1 | -1): void {
    const index = TEXT_SCALES.indexOf(this.textScale());
    const next = TEXT_SCALES[Math.min(TEXT_SCALES.length - 1, Math.max(0, index + direction))];
    this.textScale.set(next);
  }

  protected async onToggleTransit(isShown: boolean): Promise<void> {
    this.showTransit.set(isShown);
    if (isShown && !this.transitChart()) {
      await this.refreshTransit();
    }
  }

  // Choosing an aspect system turns on hover aspects on both charts; Clear (none) also drops the pinned signs.
  protected onAspectModeChange(mode: PgAspectMode): void {
    this.aspectMode.set(mode);
    if (mode === 'none') {
      this.pinnedRasi.d1.set(null);
      this.pinnedRasi.varga.set(null);
    }
  }

  protected onPickAspect(kind: PgAspectKind): void {
    this.onAspectModeChange(this.aspectMode() === kind ? 'none' : kind);
  }

  // Another varga's signs mean something else, so its pinned sign is dropped.
  protected onVargaChange(key: string): void {
    this.vargaKey.set(key);
    this.pinnedRasi.varga.set(null);
  }

  protected async onRefreshTransit(): Promise<void> {
    await this.refreshTransit();
  }

  protected isKetuNakshatra(nakshatra: string): nakshatra is KetuNakshatra {
    return (KETU_NAKSHATRAS as string[]).includes(nakshatra);
  }

  protected openNakshatraNotes(row: PgPositionRow): void {
    if (row.graha) {
      this.nakshatraNotes.set({ graha: row.graha, nakshatra: row.nakshatra, pada: row.pada });
    }
  }

  private async loadChart(details: BirthDetails): Promise<void> {
    try {
      const instant = wallTimeToUtc(details.dob, details.tob, details.timezone);
      const [chart, day, sripatiStarts, shadbalaBase] = await Promise.all([
        this.ephemeris.calculateD1Chart(
          instant,
          details.lat,
          details.lng,
          details.ayanamsa,
          details.nodeType,
        ),
        this.ephemeris
          .calculateVedicDay(instant, details.lat, details.lng, details.timezone)
          .catch(() => null),
        this.ephemeris
          .calculateSripatiHouseStarts(instant, details.lat, details.lng, details.ayanamsa)
          .catch(() => null),
        this.ephemeris.calculateShadbalaInputs(instant, details.ayanamsa).catch(() => null),
      ]);
      this.sripatiStarts.set(sripatiStarts);
      this.shadbalaBase.set(shadbalaBase);
      this.birth.set({ instant, day });
      this.chart.set(chart);
      this.status.set('ready');
    } catch (error) {
      console.error('Detailed view: chart calculation failed', error);
      this.status.set('error');
    }
  }

  // Transits are cast for now, at the birth place, with the chart's ayanamsa and node type.
  private async refreshTransit(): Promise<void> {
    const details = this.details;
    if (!details) {
      return;
    }
    const now = new Date();
    this.transitChart.set(
      await this.ephemeris.calculateD1Chart(
        now,
        details.lat,
        details.lng,
        details.ayanamsa,
        details.nodeType,
      ),
    );
    this.transitAt.set(now);
  }
}
