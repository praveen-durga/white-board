import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { D1Chart, Graha, GrahaPosition } from '../../../shared/services';
import { ChartExtraLabel, OUTER_MARGIN, RasiChartComponent } from '../../../shared/ui';
import { PG_ASPECT_OPTIONS } from '../../pg/pg.data';
import { dvTranslator, DvTranslator } from '../detailed-view.i18n';
import { ChartPoint, PgAspectKind, PgAspectMode, PgChartStyle } from '../../pg/pg.model';
import {
  aspectCounts,
  buildAspectView,
  buildCells,
  incomingAspects,
  renderAspects,
  renderChartAspects,
  renderIncomingAspects,
  toSignPoint,
} from '../../pg/utils/pg.util';

// The menu's size, for keeping it inside the window.
const MENU_WIDTH = 320;
const MENU_HEIGHT = 470;
const MENU_EDGE = 12;

type ChartMenu = { at: ChartPoint; rasi: number };

type AspectLine = {
  key: string;
  cell: string;
  path: string;
  arrowHead: string | null;
  label: ChartPoint;
  text: string;
};

// One chart of the detailed view. The options (transits, aspect system) are shared by every chart and owned by the
// page; this chart draws them. With an aspect system chosen, hovering a planet shows its aspects and hovering a sign
// shows the aspects coming into it (or, for Rasi aspects, the signs it aspects), as on the home page. Right-click a
// sign for the options menu; picking an aspect there also pins that sign's aspects on this chart.
@Component({
  selector: 'app-detailed-chart',
  imports: [RasiChartComponent],
  templateUrl: './detailed-chart.component.html',
  styleUrl: './detailed-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
    '(document:keydown.escape)': 'closeMenu()',
    '(window:resize)': 'closeMenu()',
    '(window:scroll)': 'closeMenu()',
  },
})
export class DetailedChartComponent {
  chart = input.required<D1Chart>();
  chartStyle = input.required<PgChartStyle>();
  // Transit planets for the outer band; null hides it.
  transitGrahas = input<GrahaPosition[] | null>(null);
  showTransit = input(false);
  // Arudha padas and other Jaimini labels to write in the signs.
  extraLabels = input<ChartExtraLabel[]>([]);
  showArudhas = input(false);
  // Degrees after each planet's name (off for divisional charts).
  showDegrees = input(true);
  aspectMode = input<PgAspectMode>('none');
  // Sign whose aspects stay drawn (picked from the right-click menu), or null.
  pinnedRasi = input<number | null>(null);
  label = input.required<string>();
  // Words and planet names in the page's language.
  tr = input<DvTranslator>(dvTranslator('en'));

  transitToggled = output<boolean>();
  arudhasToggled = output<boolean>();
  aspectModeChange = output<PgAspectMode>();
  pinnedRasiChange = output<number | null>();

  protected aspectOptions = PG_ASPECT_OPTIONS;

  protected hoveredGraha = signal<Graha | null>(null);
  protected hoveredRasi = signal<number | null>(null);
  protected menu = signal<ChartMenu | null>(null);

  private overlay = viewChild.required<ElementRef<SVGSVGElement>>('overlay');
  private menuElement = viewChild<ElementRef<HTMLElement>>('menuElement');

  constructor() {
    // Move focus into the menu when it opens, for keyboard and screen-reader users.
    afterRenderEffect(() => {
      if (this.menu()) {
        this.menuElement()?.nativeElement.querySelector<HTMLElement>('button')?.focus();
      }
    });
  }

  protected viewBox = computed(() =>
    this.transitGrahas() === null
      ? '0 0 400 400'
      : `${-OUTER_MARGIN} ${-OUTER_MARGIN} ${400 + OUTER_MARGIN * 2} ${400 + OUTER_MARGIN * 2}`,
  );

  private cells = computed(() => buildCells(this.chartStyle(), this.chart().ascendantRasi));

  private activeKind = computed<PgAspectKind | null>(() => {
    const mode = this.aspectMode();
    return mode === 'none' ? null : mode;
  });

  // Arrow label: the aspected sign's number under Rasi aspects, otherwise the aspect count.
  private arrowText(rasi: number, aspect: number): string {
    return this.aspectMode() === 'rasi' ? String(rasi + 1) : String(aspect);
  }

  // The pinned sign's aspects, in the current aspect system.
  protected pinnedView = computed<{ source: string; lines: AspectLine[] } | null>(() => {
    const kind = this.activeKind();
    const rasi = this.pinnedRasi();
    if (!kind || rasi === null) {
      return null;
    }
    const view = renderChartAspects(this.cells(), rasi, aspectCounts(kind, rasi, this.grahasIn(rasi)));
    return {
      source: view.source,
      lines: view.lines.map((line) => ({
        ...line,
        key: `pin-${line.aspect}`,
        text: this.arrowText(line.rasi, line.aspect),
      })),
    };
  });

  // Resting on the pinned sign (not on a planet in it) keeps the pinned aspects instead of the hover ones.
  private isOnPinned = computed(
    () =>
      this.pinnedRasi() !== null && !this.hoveredGraha() && this.hoveredRasi() === this.pinnedRasi(),
  );

  // Only one set of aspects is drawn at a time: the hovered planet or sign's, else the pinned sign's.
  protected shownView = computed(() => this.hoverView() ?? this.pinnedView());

  // Hovering a planet: its own aspects. Hovering a sign: the planets aspecting it (Rasi and Nadi: the signs it aspects).
  protected hoverView = computed<{ source: string; lines: AspectLine[] } | null>(() => {
    const kind = this.activeKind();
    if (!kind || this.isOnPinned()) {
      return null;
    }
    const cells = this.cells();
    const graha = this.hoveredGraha();
    if (graha) {
      const view = buildAspectView(this.chart(), graha, kind);
      return {
        source: cells[view.fromRasi].polygon.map(({ x, y }) => `${x},${y}`).join(' '),
        lines: renderAspects(cells, view).map((line) => ({
          ...line,
          key: `out-${line.aspect}`,
          text: this.arrowText(line.rasi, line.aspect),
        })),
      };
    }
    const rasi = this.hoveredRasi();
    if (rasi === null) {
      return null;
    }
    // Rasi and Nadi aspects belong to the sign itself, so its aspected signs light up whether or not planets are
    // there (Nadi: the 5th, 7th and 9th).
    if (kind === 'rasi' || kind === 'nadi') {
      const view = renderChartAspects(cells, rasi, aspectCounts(kind, rasi));
      return {
        source: view.source,
        lines: view.lines.map((line) => ({
          ...line,
          key: `sign-${line.rasi}`,
          text: this.arrowText(line.rasi, line.aspect),
        })),
      };
    }
    const placements = this.chart().grahas.map(({ graha: g, rasi: at }) => ({ graha: g, at }));
    const view = renderIncomingAspects(cells, rasi, incomingAspects(placements, rasi, kind));
    return { source: view.source, lines: view.lines.map((line) => ({ ...line, key: `in-${line.key}` })) };
  });

  // The hovered planet or sign's aspects in words, as on the home page, in the page's language.
  protected hoverSummary = computed(() => {
    const kind = this.activeKind();
    if (!kind || this.isOnPinned()) {
      return '';
    }
    const tr = this.tr();
    const shown = this.chart();
    const graha = this.hoveredGraha();
    const occupants = (grahas: Graha[]) =>
      grahas.length ? ` – ${grahas.map((g) => tr.planet(g)).join(', ')}` : '';
    if (graha) {
      const view = buildAspectView(shown, graha, kind);
      const targets = view.aspects.map(
        ({ rasi, aspect, grahas }) => `${tr.rasi(rasi)} (${tr.ordinal(aspect)})${occupants(grahas)}`,
      );
      return tr.t('grahaAspects', {
        graha: tr.planet(graha),
        sign: tr.rasi(view.fromRasi),
        targets: targets.join('; '),
      });
    }
    const rasi = this.hoveredRasi();
    if (rasi === null) {
      return '';
    }
    if (kind === 'rasi' || kind === 'nadi') {
      const targets = aspectCounts(kind, rasi).map((count) => {
        const target = (rasi + count - 1) % 12;
        const name = kind === 'rasi' ? tr.sign(target) : `${tr.rasi(target)} (${tr.ordinal(count)})`;
        return `${name}${occupants(this.grahasIn(target))}`;
      });
      return tr.t('signAspects', { sign: tr.sign(rasi), targets: targets.join('; ') });
    }
    const placements = shown.grahas.map(({ graha: g, rasi: at }) => ({ graha: g, at }));
    const names = incomingAspects(placements, rasi, kind).map(({ graha: g, from, aspect }) =>
      tr.t('aspectFrom', { graha: tr.planet(g), sign: tr.rasi(from), ord: tr.ordinal(aspect) }),
    );
    return names.length
      ? tr.t('aspectedBy', { sign: tr.rasi(rasi), names: names.join('; ') })
      : tr.t('noAspect', { sign: tr.rasi(rasi) });
  });

  // The pinned sign's aspects as a list, shown when nothing is hovered.
  protected pinnedSummary = computed(() => {
    const kind = this.activeKind();
    const rasi = this.pinnedRasi();
    if (!kind || rasi === null) {
      return null;
    }
    const tr = this.tr();
    const grahas = this.grahasIn(rasi);
    const by =
      kind === 'parashari'
        ? grahas.length
          ? ` (${grahas.map((g) => tr.planet(g)).join(', ')})`
          : tr.text.pinnedEmpty
        : '';
    return {
      title: tr.t('pinnedTitle', { kind: tr.aspectKind(kind), sign: tr.sign(rasi) }) + by,
      targets: aspectCounts(kind, rasi, grahas).map((count) => {
        const target = (rasi + count - 1) % 12;
        return {
          key: count,
          sign: tr.sign(target),
          house: tr.t('fromIt', { ord: tr.ordinal(count) }),
          planets: this.grahasIn(target)
            .map((g) => tr.planet(g))
            .join(', '),
        };
      }),
    };
  });

  protected menuHeading = computed(() => {
    const menu = this.menu();
    return menu ? this.tr().t('menuSign', { sign: this.tr().sign(menu.rasi) }) : '';
  });

  protected menuPosition = computed(() => {
    const menu = this.menu();
    if (!menu) {
      return null;
    }
    return {
      left: Math.max(MENU_EDGE, Math.min(menu.at.x, window.innerWidth - MENU_WIDTH - MENU_EDGE)),
      top: Math.max(MENU_EDGE, Math.min(menu.at.y, window.innerHeight - MENU_HEIGHT - MENU_EDGE)),
    };
  });

  protected isPinned(kind: PgAspectKind): boolean {
    const menu = this.menu();
    return this.aspectMode() === kind && !!menu && this.pinnedRasi() === menu.rasi;
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.activeKind() || this.menu()) {
      return;
    }
    // The hit is often the label's degree <tspan>, so look up to the <text> carrying the planet.
    const label = document
      .elementsFromPoint(event.clientX, event.clientY)
      .map((element) => element.closest('[data-graha]'))
      .find((element) => element !== null);
    const graha = (label?.getAttribute('data-graha') as Graha | undefined) ?? null;
    if (graha !== this.hoveredGraha()) {
      this.hoveredGraha.set(graha);
    }
    const rasi = graha ? null : toSignPoint(this.cells(), this.toChartPoint(event)).rasi;
    if (rasi !== this.hoveredRasi()) {
      this.hoveredRasi.set(rasi);
    }
  }

  protected onPointerLeave(): void {
    this.clearHover();
  }

  protected onContextMenu(event: MouseEvent): void {
    const rasi = toSignPoint(this.cells(), this.toChartPoint(event)).rasi;
    if (rasi === null) {
      return;
    }
    event.preventDefault();
    this.clearHover();
    this.menu.set({ at: { x: event.clientX, y: event.clientY }, rasi });
  }

  protected onToggleTransit(): void {
    this.transitToggled.emit(!this.showTransit());
    this.closeMenu();
  }

  protected onToggleArudhas(): void {
    this.arudhasToggled.emit(!this.showArudhas());
    this.closeMenu();
  }

  protected onPickAspect(kind: PgAspectKind): void {
    const menu = this.menu();
    this.aspectModeChange.emit(kind);
    if (menu) {
      this.pinnedRasiChange.emit(menu.rasi);
    }
    this.closeMenu();
  }

  protected onClearAspects(): void {
    this.aspectModeChange.emit('none');
    this.closeMenu();
  }

  protected closeMenu(): void {
    if (this.menu()) {
      this.menu.set(null);
    }
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    const menu = this.menuElement()?.nativeElement;
    if (menu && !menu.contains(event.target as Node)) {
      this.closeMenu();
    }
  }

  // Up/Down arrows move through the menu's buttons.
  protected onMenuKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    event.preventDefault();
    const buttons = Array.from(
      this.menuElement()!.nativeElement.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    );
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    buttons[(index + step + buttons.length) % buttons.length]?.focus();
  }

  private clearHover(): void {
    this.hoveredGraha.set(null);
    this.hoveredRasi.set(null);
  }

  private grahasIn(rasi: number): Graha[] {
    return this.chart()
      .grahas.filter((position) => position.rasi === rasi)
      .map(({ graha }) => graha);
  }

  private toChartPoint(event: MouseEvent): ChartPoint {
    const svg = this.overlay().nativeElement;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );
    return { x: point.x, y: point.y };
  }
}
