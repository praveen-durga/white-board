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
import { D1Chart, EphemerisService, Graha, VedicDay } from '../../shared/services';
import { ButtonComponent } from '../../shared/ui';
import {
  buildVargaChart,
  findGraha,
  GRAHA_ORDER,
  RASI_NAMES,
  VARGA_OPTIONS,
  wallTimeToUtc,
} from '../../shared/utils';
import { PgDrawingBoardComponent } from './pg-drawing-board/pg-drawing-board.component';
import { PgWhiteboardComponent } from './pg-whiteboard/pg-whiteboard.component';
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
} from './pg.data';
import {
  PgBoardGroup,
  PgChartAspect,
  PgDraft,
  PgGroupShapes,
  PgShape,
  PgTool,
  WbChartRenderer,
} from './pg.model';
import { buildPanchangRows } from './utils/pg-panchang.util';
import { buildPositionRows } from './utils/pg-positions.util';
import { buildAspectView, buildDefaultPgDetails, incomingAspects } from './utils/pg.util';

@Component({
  selector: 'app-pg',
  imports: [
    NgTemplateOutlet,
    FormsModule,
    BirthDetailsFormComponent,
    ButtonComponent,
    PgDrawingBoardComponent,
    PgWhiteboardComponent,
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
  protected lagnaKey = signal(LAGNA_ACTUAL);
  protected selectedShapeId = signal<number | null>(null);
  protected inkToShape = signal(true);
  protected writeLanguage = signal(HANDWRITING_LANGUAGES[0].value);

  private pgForm = viewChild.required<BirthDetailsFormComponent>('pgForm');
  private boards = viewChildren(PgDrawingBoardComponent);

  private nextId = 1;

  protected isWriteSupported = isHandwritingSupported();
  protected tools = PG_TOOLS.filter((item) => item.value !== 'write' || this.isWriteSupported);
  protected languages = HANDWRITING_LANGUAGES;
  protected widths = PG_WIDTHS;
  protected lagnaActual = LAGNA_ACTUAL;
  protected icons = PG_ICONS;
  protected signOptions = RASI_NAMES.map((name, rasi) => ({ value: `rasi-${rasi}`, label: name }));
  protected grahaOptions = GRAHA_ORDER.map((graha) => ({ value: graha, label: `${graha} Lagna` }));
  protected vargaOptions = VARGA_OPTIONS;

  protected vargaChart = computed<D1Chart | null>(() => {
    const chart = this.chart();
    const option = VARGA_OPTIONS.find(({ key }) => key === this.vargaKey());
    return chart && option ? buildVargaChart(chart, option.calculateRasi) : null;
  });

  protected displayChart = computed(() => this.applyLagna(this.chart()));
  protected displayVargaChart = computed(() => this.applyLagna(this.vargaChart()));

  // Lagna and planet positions of the birth chart, regardless of the chosen Lagna or the Show planets toggle.
  protected positionRows = computed(() => {
    const chart = this.chart();
    return chart ? buildPositionRows(chart) : [];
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
    const rasi = hoveredRasi();
    if (rasi !== null && shown) {
      const placements = shown.grahas.map(({ graha, rasi: at }) => ({ graha, at }));
      const names = incomingAspects(placements, rasi).map(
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
    const view = buildAspectView(chart, graha);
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
    if (!details) {
      return;
    }

    const instant = wallTimeToUtc(details.dob, details.tob, details.timezone);
    const [chart, day] = await Promise.all([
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
    ]);
    this.birth.set({ instant, timeZone: details.timezone, day });
    this.chart.set(chart);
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
