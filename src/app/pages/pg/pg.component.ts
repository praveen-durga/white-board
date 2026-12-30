import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BirthDetailsFormComponent } from '../../features/birth-chart';
import { BirthDetails } from '../../shared/models';
import { D1Chart, EphemerisService, Graha, GrahaPosition, VedicDay } from '../../shared/services';
import { ButtonComponent, LongitudeArc } from '../../shared/ui';
import {
  bhavaChalitRasi,
  buildVargaChart,
  equalBhavaStarts,
  findGraha,
  GRAHA_ORDER,
  RASI_NAMES,
  VARGA_OPTIONS,
  wallTimeToUtc,
} from '../../shared/utils';
import { DetailedViewLinkComponent } from '../detailed-view/detailed-view-link/detailed-view-link.component';
import { saveDetailedViewDetails } from '../detailed-view/detailed-view.util';
import { PgDrawingBoardComponent } from './pg-drawing-board/pg-drawing-board.component';
import { PgWhiteboardComponent } from './pg-whiteboard/pg-whiteboard.component';
import { PgKetuNakshatraDialogComponent } from './pg-ketu-nakshatra-dialog/pg-ketu-nakshatra-dialog.component';
import { PgNakshatraDialogComponent } from './pg-nakshatra-dialog/pg-nakshatra-dialog.component';
import { KETU_NAKSHATRAS, KetuNakshatra } from './ketu-nakshatra.data';
import { isHandwritingSupported } from './utils/pg-handwriting.util';
import { emptyChart } from './utils/pg-whiteboard.util';
import { sudarshanaChart } from './utils/pg-sudarshana.util';
import {
  HANDWRITING_LANGUAGES,
  HOUSE_ORDINALS,
  LAGNA_ACTUAL,
  PG_ICONS,
  PG_DEFAULT_COLOR,
  PG_DEFAULT_VARGA,
  PG_DEFAULT_WIDTH,
  PG_TOOLS,
  PG_WIDTHS,
  WB_SNAPSHOT_SIZE,
  PG_ZOOM_MAX,
  PG_ZOOM_MIN,
  PG_ZOOM_STEP,
  PG_BHAVA_CHALIT_OPTIONS,
  PG_CHALIT_EQUAL,
  PG_ASPECT_OPTIONS,
  PG_DEFAULT_ASPECT_MODE,
} from './pg.data';
import {
  PgBoardGroup,
  PgAspectMode,
  PgChartAspect,
  PgDraft,
  PgGroupShapes,
  PgPositionRow,
  PgShape,
  PgTool,
  WbChartRenderer,
} from './pg.model';
import { buildPanchangRows } from './utils/pg-panchang.util';
import {
  arudhaPadas,
  charaKarakas,
  groupJaiminiLabels,
  horaLagnaLongitude,
  karakamshaRasi,
} from './utils/pg-jaimini.util';
import { buildPositionRows } from './utils/pg-positions.util';
import {
  aspectCounts,
  buildAspectView,
  buildDefaultPgDetails,
  incomingAspects,
} from './utils/pg.util';

@Component({
  selector: 'app-pg',
  imports: [
    NgTemplateOutlet,
    FormsModule,
    DetailedViewLinkComponent,
    BirthDetailsFormComponent,
    ButtonComponent,
    PgDrawingBoardComponent,
    PgWhiteboardComponent,
    PgKetuNakshatraDialogComponent,
    PgNakshatraDialogComponent,
  ],
  templateUrl: './pg.component.html',
  styleUrl: './pg.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PgComponent {
  private ephemeris = inject(EphemerisService);
  private changeDetector = inject(ChangeDetectorRef);

  protected chart = signal<D1Chart | null>(null);
  // Birth moment, its timezone and Vedic day, for the panchang (day is null where the Sun doesn't rise or set).
  protected birth = signal<{ instant: Date; timeZone: string; day: VedicDay | null } | null>(null);
  protected formDetails = signal<BirthDetails>(buildDefaultPgDetails(new Date()));
  // Id of the "Detailed view" link: the chart last shown, saved in the browser so its details stay out of the URL.
  protected detailedViewId = signal<string | null>(null);
  protected tool = signal<PgTool>('line');
  protected color = signal(PG_DEFAULT_COLOR);
  protected width = signal(PG_DEFAULT_WIDTH);
  protected shapes = signal<PgGroupShapes>({ d1: [], varga: [] });
  protected undoStack = signal<PgGroupShapes[]>([]);
  protected redoStack = signal<PgGroupShapes[]>([]);
  // Hover and right-click aspects are kept per board pair, so each pair reads its own chart's placements.
  protected groups = {
    d1: createGroupState(),
    varga: createGroupState(),
  };
  protected vargaKey = signal(PG_DEFAULT_VARGA);
  protected showPlanets = signal(true);
  protected showTransit = signal(false);
  protected showJaimini = signal(false);
  protected showLight = signal(false);
  protected aspectMode = signal<PgAspectMode>(PG_DEFAULT_ASPECT_MODE);
  protected aspectOptions = PG_ASPECT_OPTIONS;
  protected zoom = signal(1);
  protected zoomPercent = computed(() => Math.round(this.zoom() * 100));
  protected zoomMin = PG_ZOOM_MIN;
  protected zoomMax = PG_ZOOM_MAX;
  // Planet positions at the moment Transit was switched on (or the chart was last shown with it on).
  protected transitChart = signal<D1Chart | null>(null);
  private sripatiStarts = signal<number[] | null>(null);
  protected lagnaKey = signal(LAGNA_ACTUAL);
  protected selectedShapeId = signal<number | null>(null);
  protected inkToShape = signal(true);
  protected writeLanguage = signal(HANDWRITING_LANGUAGES[0].value);

  protected pgForm = viewChild.required<BirthDetailsFormComponent>('pgForm');
  private boards = viewChildren(PgDrawingBoardComponent);

  private nextId = 1;
  private birthPlace: Pick<BirthDetails, 'lat' | 'lng' | 'ayanamsa' | 'nodeType'> | null = null;

  protected isWriteSupported = isHandwritingSupported();
  protected tools = PG_TOOLS.filter((item) => item.value !== 'write' || this.isWriteSupported);
  protected languages = HANDWRITING_LANGUAGES;
  protected widths = PG_WIDTHS;
  protected lagnaActual = LAGNA_ACTUAL;
  protected icons = PG_ICONS;
  protected signOptions = RASI_NAMES.map((name, rasi) => ({ value: `rasi-${rasi}`, label: name }));
  protected grahaOptions = GRAHA_ORDER.map((graha) => ({ value: graha, label: `${graha} Lagna` }));
  protected vargaOptions = [
    ...VARGA_OPTIONS.map(({ key, label }) => ({ key, label })),
    ...PG_BHAVA_CHALIT_OPTIONS,
  ];

  // Sign of a longitude in the chosen varga; Bhava Chalit places it by the birth chart's houses instead.
  private vargaRasi = computed<((longitude: number) => number) | null>(() => {
    const key = this.vargaKey();
    const option = VARGA_OPTIONS.find((entry) => entry.key === key);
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

  protected vargaChart = computed<D1Chart | null>(() => {
    const chart = this.chart();
    const toRasi = this.vargaRasi();
    return chart && toRasi ? buildVargaChart(chart, toRasi) : null;
  });

  protected transitGrahas = computed<GrahaPosition[] | null>(() =>
    this.showTransit() ? (this.transitChart()?.grahas ?? null) : null,
  );

  protected vargaTransitGrahas = computed<GrahaPosition[] | null>(() => {
    // Under Bhava Chalit, transits fall into the birth chart's houses.
    const transit = this.transitChart();
    const toRasi = this.vargaRasi();
    return this.showTransit() && transit && toRasi ? buildVargaChart(transit, toRasi).grahas : null;
  });

  protected displayChart = computed(() => this.applyLagna(this.chart()));
  protected displayVargaChart = computed(() => this.applyLagna(this.vargaChart()));

  // The planet whose nakshatra is open in the dialog (predictions for Ketu nakshatras, basic facts for the rest), or null.
  protected nakshatraNotes = signal<{
    graha: Graha;
    nakshatra: string;
    pada: number;
  } | null>(null);

  protected isKetuNakshatra(nakshatra: string): nakshatra is KetuNakshatra {
    return (KETU_NAKSHATRAS as string[]).includes(nakshatra);
  }

  protected openNakshatraNotes(event: Event, row: PgPositionRow): void {
    event.preventDefault();
    if (row.graha) {
      this.nakshatraNotes.set({ graha: row.graha, nakshatra: row.nakshatra, pada: row.pada });
    }
  }

  // Lagna and planet positions of the birth chart, regardless of the chosen Lagna or the Show planets toggle.
  protected positionRows = computed(() => {
    const chart = this.chart();
    return chart ? buildPositionRows(chart, this.showJaimini() ? charaKarakas(chart) : {}) : [];
  });

  // Light: the zodiac arc from the Sun to the Moon, taken the short way (under 180°) round, as in
  // bhachakram-lite's Show light. Shaded on the D1 boards only, as varga signs don't follow these degrees.
  protected lightArc = computed<LongitudeArc | null>(() => {
    const chart = this.chart();
    if (!this.showLight() || !chart) {
      return null;
    }
    const sun = findGraha(chart.grahas, 'Sun').longitude;
    const moon = findGraha(chart.grahas, 'Moon').longitude;
    return (((moon - sun) % 360) + 360) % 360 < 180
      ? { from: sun, to: moon }
      : { from: moon, to: sun };
  });

  // Hora Lagna longitude, from the birth moment and the sunrise of its Vedic day.
  private horaLagna = computed(() => {
    const chart = this.chart();
    const birth = this.birth();
    return chart && birth?.day ? horaLagnaLongitude(chart, birth.instant, birth.day.sunrise) : null;
  });

  // Jaimini points from the Lagna in use. D1 shows the Arudha padas, KL and HL; the varga boards
  // show their own padas and HL's varga sign (none for Bhava Chalit, which has no signs of its own).
  protected arudhas = computed(() => {
    const chart = this.chart();
    const shown = this.displayChart();
    if (!this.showJaimini() || !chart || !shown) {
      return [];
    }
    const karakamsha = karakamshaRasi(chart);
    const hora = this.horaLagna();
    return groupJaiminiLabels([
      ...arudhaPadas({ ...chart, ascendantRasi: shown.ascendantRasi }),
      ...(karakamsha === null ? [] : [{ rasi: karakamsha, name: 'KL' }]),
      ...(hora === null ? [] : [{ rasi: Math.floor(hora / 30), name: 'HL' }]),
    ]);
  });

  protected vargaArudhas = computed(() => {
    const chart = this.vargaChart();
    const shown = this.displayVargaChart();
    const toRasi = this.vargaRasi();
    const isChalit = PG_BHAVA_CHALIT_OPTIONS.some(({ key }) => key === this.vargaKey());
    if (!this.showJaimini() || !chart || !shown || !toRasi || isChalit) {
      return [];
    }
    const hora = this.horaLagna();
    return groupJaiminiLabels([
      ...arudhaPadas({ ...chart, ascendantRasi: shown.ascendantRasi }),
      ...(hora === null ? [] : [{ rasi: toRasi(hora), name: 'HL' }]),
    ]);
  });

  protected panchangRows = computed(() => {
    const chart = this.chart();
    const birth = this.birth();
    return chart && birth ? buildPanchangRows(chart, birth.instant, birth.day, birth.timeZone) : [];
  });

  protected allShapes = computed(() => [...this.shapes().d1, ...this.shapes().varga]);

  protected hasSelection = computed(
    () =>
      this.tool() === 'select' && this.allShapes().some(({ id }) => id === this.selectedShapeId()),
  );

  protected canUndo = computed(() => this.undoStack().length > 0);
  protected canRedo = computed(() => this.redoStack().length > 0);

  protected aspectSummary = computed(
    () =>
      this.groupSummary('d1', this.chart(), this.displayChart()) ||
      this.groupSummary('varga', this.vargaChart(), this.displayVargaChart()),
  );

  private groupSummary(group: PgBoardGroup, chart: D1Chart | null, shown: D1Chart | null): string {
    const { hoveredGraha, hoveredRasi } = this.groups[group];
    const mode = this.aspectMode();
    if (mode === 'none') {
      return '';
    }
    const rasi = hoveredRasi();
    if (rasi !== null && shown && mode === 'rasi') {
      const targets = aspectCounts(mode, rasi).map((count) => {
        const target = (rasi + count - 1) % 12;
        const grahas = shown.grahas.filter((position) => position.rasi === target);
        const names = grahas.map(({ graha }) => graha).join(', ');
        return `${RASI_NAMES[target]} (${target + 1})${names ? ` – ${names}` : ''}`;
      });
      return `${RASI_NAMES[rasi]} (${rasi + 1}) activates ${targets.join('; ')}.`;
    }
    // Nadi aspects belong to the sign: its 5th, 7th and 9th, occupied or not.
    if (rasi !== null && shown && mode === 'nadi') {
      const targets = aspectCounts(mode, rasi).map((count) => {
        const target = (rasi + count - 1) % 12;
        const names = shown.grahas
          .filter((position) => position.rasi === target)
          .map(({ graha }) => graha)
          .join(', ');
        return `${RASI_NAMES[target]} (${HOUSE_ORDINALS[count - 1]})${names ? ` – ${names}` : ''}`;
      });
      return `${RASI_NAMES[rasi]} (${rasi + 1}) aspects ${targets.join('; ')}.`;
    }
    if (rasi !== null && shown) {
      const placements = shown.grahas.map(({ graha, rasi: at }) => ({ graha, at }));
      const names = incomingAspects(placements, rasi, mode).map(
        ({ graha, from, aspect }) =>
          `${graha} from ${RASI_NAMES[from]} (${HOUSE_ORDINALS[aspect - 1]})`,
      );
      return names.length
        ? `${RASI_NAMES[rasi]} is aspected by ${names.join('; ')}.`
        : `No planet aspects ${RASI_NAMES[rasi]}.`;
    }
    const graha = hoveredGraha();
    if (!chart || !graha) {
      return '';
    }
    const view = buildAspectView(chart, graha, mode);
    const targets = view.aspects.map(
      ({ rasi, aspect, grahas }) =>
        `${RASI_NAMES[rasi]} (${HOUSE_ORDINALS[aspect - 1]})${grahas.length ? ` – ${grahas.join(', ')}` : ''}`,
    );
    return `${graha} in ${RASI_NAMES[view.fromRasi]} aspects ${targets.join('; ')}.`;
  }

  private applyLagna(chart: D1Chart | null): D1Chart | null {
    if (!chart) {
      return null;
    }
    const key = this.lagnaKey();
    const ascendantRasi =
      key === LAGNA_ACTUAL
        ? chart.ascendantRasi
        : key.startsWith('rasi-')
          ? Number(key.slice(5))
          : findGraha(chart.grahas, key as Graha).rasi;
    return {
      ...chart,
      ascendantRasi,
      ascendantLongitude: key === LAGNA_ACTUAL ? chart.ascendantLongitude : undefined,
      grahas: this.showPlanets() ? chart.grahas : [],
    };
  }

  protected onTogglePlanets(isShown: boolean): void {
    this.showPlanets.set(isShown);
    this.clearHover();
  }

  protected async onToggleTransit(isShown: boolean): Promise<void> {
    this.showTransit.set(isShown);
    if (isShown) {
      await this.refreshTransit();
    }
  }

  protected onZoom(direction: 1 | -1): void {
    this.zoom.update((zoom) => {
      const next = Math.round((zoom + direction * PG_ZOOM_STEP) * 100) / 100;
      return Math.min(PG_ZOOM_MAX, Math.max(PG_ZOOM_MIN, next));
    });
  }

  // Switching to No aspects also drops the right-click aspects pinned on the boards.
  protected onAspectModeChange(mode: PgAspectMode): void {
    this.aspectMode.set(mode);
    if (mode === 'none') {
      for (const { chartAspect } of Object.values(this.groups)) {
        chartAspect.set(null);
      }
    }
  }

  protected onVargaChange(key: string): void {
    this.vargaKey.set(key);
    this.groups.varga.hoveredGraha.set(null);
    this.groups.varga.hoveredRasi.set(null);
  }

  protected onShapeAdded(group: PgBoardGroup, draft: PgDraft): void {
    this.commitGroup(group, [...this.shapes()[group], { ...draft, id: this.nextId++ }]);
  }

  protected onShapeErased(id: number): void {
    if (this.selectedShapeId() === id) {
      this.selectedShapeId.set(null);
    }
    const { d1, varga } = this.shapes();
    const keep = (shape: PgShape) => shape.id !== id;
    this.commit({ d1: d1.filter(keep), varga: varga.filter(keep) });
  }

  protected onShapeChanged(changed: PgShape): void {
    const { d1, varga } = this.shapes();
    const swap = (shape: PgShape) => (shape.id === changed.id ? changed : shape);
    this.commit({ d1: d1.map(swap), varga: varga.map(swap) });
  }

  protected onDeleteSelected(): void {
    const id = this.selectedShapeId();
    if (id !== null) {
      this.onShapeErased(id);
    }
  }

  protected onClearAll(): void {
    if (this.allShapes().length) {
      this.commit({ d1: [], varga: [] });
    }
  }

  protected onUndo(): void {
    const previous = this.undoStack().at(-1);
    if (previous) {
      this.redoStack.update((stack) => [...stack, this.shapes()]);
      this.undoStack.update((stack) => stack.slice(0, -1));
      this.shapes.set(previous);
    }
  }

  protected onRedo(): void {
    const next = this.redoStack().at(-1);
    if (next) {
      this.undoStack.update((stack) => [...stack, this.shapes()]);
      this.redoStack.update((stack) => stack.slice(0, -1));
      this.shapes.set(next);
    }
  }

  protected async onShowChart(): Promise<void> {
    const details = this.pgForm().readValidDetails();
    if (details) {
      await this.showChart(details);
    }
  }

  protected async showChart(details: BirthDetails): Promise<void> {
    const instant = wallTimeToUtc(details.dob, details.tob, details.timezone);
    const [chart, day, sripatiStarts] = await Promise.all([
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
      this.ephemeris.calculateSripatiHouseStarts(
        instant,
        details.lat,
        details.lng,
        details.ayanamsa,
      ),
    ]);
    this.sripatiStarts.set(sripatiStarts);
    this.birth.set({ instant, timeZone: details.timezone, day });
    this.chart.set(chart);
    this.birthPlace = details;
    this.detailedViewId.set(saveDetailedViewDetails(details));
    if (this.showTransit()) {
      await this.refreshTransit();
    }
  }

  // Transits are cast for now, at the birth place and with the chart's ayanamsa and node type.
  private async refreshTransit(): Promise<void> {
    const place = this.birthPlace;
    if (!place) {
      return;
    }
    this.transitChart.set(
      await this.ephemeris.calculateD1Chart(
        new Date(),
        place.lat,
        place.lng,
        place.ayanamsa,
        place.nodeType,
      ),
    );
  }

  // A chosen Lagna is applied to the live board just long enough to snapshot it, then the page's Lagna is restored.
  protected renderChart: WbChartRenderer = (meta) => {
    const { style, lagnaRasi } = meta;
    if (style === 'sudarshana') {
      return sudarshanaChart(this.chart(), meta, WB_SNAPSHOT_SIZE);
    }
    this.clearHover();
    const findBoard = () =>
      this.boards().find((item) => item.group() === 'd1' && item.chartStyle() === style);
    if (!findBoard()) {
      return { href: emptyChart(style, WB_SNAPSHOT_SIZE, lagnaRasi), resolvedLagna: lagnaRasi };
    }
    if (lagnaRasi === null) {
      this.changeDetector.detectChanges();
      return {
        href: findBoard()!.snapshot(),
        resolvedLagna: this.displayChart()?.ascendantRasi ?? null,
      };
    }
    const previous = this.lagnaKey();
    this.lagnaKey.set(`rasi-${lagnaRasi}`);
    this.changeDetector.detectChanges();
    const href = findBoard()!.snapshot();
    this.lagnaKey.set(previous);
    this.changeDetector.detectChanges();
    return { href, resolvedLagna: lagnaRasi };
  };

  private clearHover(): void {
    for (const { hoveredGraha, hoveredRasi } of Object.values(this.groups)) {
      hoveredGraha.set(null);
      hoveredRasi.set(null);
    }
  }

  private commitGroup(group: PgBoardGroup, shapes: PgShape[]): void {
    this.commit({ ...this.shapes(), [group]: shapes });
  }

  private commit(shapes: PgGroupShapes): void {
    this.undoStack.update((stack) => [...stack, this.shapes()]);
    this.redoStack.set([]);
    this.shapes.set(shapes);
  }
}

function createGroupState() {
  return {
    hoveredGraha: signal<Graha | null>(null),
    hoveredRasi: signal<number | null>(null),
    chartAspect: signal<PgChartAspect | null>(null),
  };
}
