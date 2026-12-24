import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ChartStyle } from '../../../models';
import { ChartStyleService, D1Chart, Graha, GrahaPosition } from '../../../services';
import { formatDegreeInRasi, GRAHA_ABBREVIATIONS } from '../../../utils';
import {
  MARGIN_LINES_BY_STYLE,
  MARGIN_POLYGONS_BY_STYLE,
  OUTER_MARGIN,
  RASI_LABEL_POSITIONS_BY_STYLE,
  REGION_POLYGONS_BY_STYLE,
} from './rasi-chart-coordinates';
import {
  ChartExtraLabel,
  GrahaLabelPosition,
  LongitudeArc,
  RasiHouseRegion,
} from './rasi-chart.model';
import { arcPolygons, fitLabels, toCellPoints } from './rasi-chart.util';

// Re-exported here (rather than from a barrel entry of its own) since
// ashtakavarga-chart.component.ts is the one external consumer of the north
// coordinates, importing them via shared/ui's existing re-export of this file.
export * from './rasi-chart-coordinates';

// North Indian rotates rasi positions around the Ascendant; South Indian's
// rasi cells are fixed regardless of Ascendant, per the classical convention.
const IS_FIXED_RASI_STYLE: Record<ChartStyle, boolean> = {
  north: false,
  south: true,
  east: false,
};

// 0.75rem of the 15px root font, matching .graha-label's font-size.
const LABEL_FONT_SIZE = 11.25;
const LABEL_STEP = 15;
// Matches .outer-graha-label's 10px font-size.
const OUTER_FONT_SIZE = 10;
const OUTER_STEP = 13;
const OUTER_SIZE = 400 + OUTER_MARGIN * 2;
// Badge pill around a label: character width and padding relative to the font size; the pill is centred this far
// above the text baseline.
const BADGE_CHAR_WIDTH = 0.62;
const BADGE_PADDING = 0.7;
const BADGE_HEIGHT = 1.3;
const BADGE_RAISE = 0.35;

type PendingLabel = {
  baseText: string;
  isCombust: boolean;
  degreeSuffix: string;
  isOverlay?: boolean;
  graha?: Graha;
  badgeFill?: string;
};

@Component({
  selector: 'app-rasi-chart',
  templateUrl: './rasi-chart.component.html',
  styleUrl: './rasi-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RasiChartComponent {
  private chartStyleService = inject(ChartStyleService);

  chartData = input.required<D1Chart>();
  outerGrahas = input<GrahaPosition[] | null>(null);
  overlayGrahas = input<GrahaPosition[]>([]);
  dagdhaRasis = input<number[]>([]);
  munthaRasi = input<number | null>(null);
  showDegrees = input<boolean>(true);
  extraLabels = input<ChartExtraLabel[]>([]);
  styleOverride = input<ChartStyle | null>(null);
  // Zodiac arc (from -> to, forward) to shade, e.g. Sun to Moon for the chart's light.
  arc = input<LongitudeArc | null>(null);
  // Planet abbreviations and the Ascendant's label, for charts shown in another language.
  grahaAbbreviations = input<Record<Graha, string>>(GRAHA_ABBREVIATIONS);
  ascendantLabel = input('Asc');
  // Multiplies every label's starting font size (labels still shrink to fit their house).
  fontScale = input(1);
  // Give every house's labels one size (the size the most crowded house fits) instead of sizing each house alone.
  uniformLabels = input(false);

  protected chartStyle = computed(() => this.styleOverride() ?? this.chartStyleService.style());
  protected hasOuterChart = computed(() => this.outerGrahas() !== null);
  protected viewBox = computed(() =>
    this.hasOuterChart()
      ? `${-OUTER_MARGIN} ${-OUTER_MARGIN} ${OUTER_SIZE} ${OUTER_SIZE}`
      : '0 0 400 400',
  );
  protected outerBorder = { at: -OUTER_MARGIN + 1, size: OUTER_SIZE - 2 };
  protected marginLines = computed(() => MARGIN_LINES_BY_STYLE[this.chartStyle()]);

  protected arcSlices = computed(() => {
    const arc = this.arc();
    return arc ? arcPolygons(toCellPoints(this.regions()), arc.from, arc.to) : [];
  });

  protected regions = computed<RasiHouseRegion[]>(() => {
    const { ascendantRasi, ascendantLongitude, grahas } = this.chartData();
    const outerGrahas = this.outerGrahas() ?? [];
    const overlayGrahas = this.overlayGrahas();
    const dagdhaRasis = this.dagdhaRasis();
    const munthaRasi = this.munthaRasi();
    const showDegrees = this.showDegrees();
    const extraLabels = this.extraLabels();
    const ascendantLabel = this.ascendantLabel();
    const fontScale = this.fontScale();
    const uniformLabels = this.uniformLabels();
    const chartStyle = this.chartStyle();
    const isFixedRasi = IS_FIXED_RASI_STYLE[chartStyle];
    const regionPolygons = REGION_POLYGONS_BY_STYLE[chartStyle];
    const rasiLabelPositions = RASI_LABEL_POSITIONS_BY_STYLE[chartStyle];
    const marginPolygons = MARGIN_POLYGONS_BY_STYLE[chartStyle];

    const houses = regionPolygons.map((_, position) => {
      // North Indian rotates: array position 0 is always the Ascendant's
      // house, and rasi walks backward from it. South Indian is fixed: array
      // position IS the rasi directly (position 0 = Aries), never rotated.
      const rasi = isFixedRasi ? position : (((ascendantRasi - position) % 12) + 12) % 12;

      const labels: PendingLabel[] = [
        ...grahas
          .filter((g) => g.rasi === rasi)
          .map((g) => ({ ...this.buildGrahaLabel(g, showDegrees), graha: g.graha })),
        ...overlayGrahas
          .filter((g) => g.rasi === rasi)
          .map((g) => ({ ...this.buildGrahaLabel(g, showDegrees), isOverlay: true })),
        ...extraLabels
          .filter((label) => label.rasi === rasi)
          .map((label) => ({
            baseText: label.text,
            isCombust: false,
            degreeSuffix: '',
            badgeFill: label.badge,
          })),
      ];

      if (dagdhaRasis.includes(rasi)) {
        labels.unshift({ baseText: '🔥', isCombust: false, degreeSuffix: '' });
      }

      if (munthaRasi === rasi) {
        labels.unshift({ baseText: 'Mu', isCombust: false, degreeSuffix: '' });
      }

      // North: the Ascendant's house is always array position 0 (by
      // construction of the rotation above). South: rasi cells are fixed, so
      // the Ascendant marker goes wherever its own rasi's cell is.
      const isAscendantHouse = isFixedRasi ? rasi === ascendantRasi : position === 0;
      if (isAscendantHouse) {
        const degreeSuffix =
          showDegrees && ascendantLongitude !== undefined
            ? ` ${formatDegreeInRasi(ascendantLongitude)}`
            : '';
        labels.unshift({ baseText: ascendantLabel, isCombust: false, degreeSuffix });
      }

      const texts = labels.map(
        (label) => `${label.baseText}${label.isCombust ? '*' : ''}${label.degreeSuffix}`,
      );
      // Each transiting planet in this house gets its own line, centred in
      // the house's section of the outer band and shrunk until they all fit.
      const outerTexts = outerGrahas
        .filter((g) => g.rasi === rasi)
        .map((g) => this.buildOuterGrahaText(g));
      return { position, rasi, labels, texts, outerTexts };
    });

    const fitInner = (position: number, texts: string[], maxScale = 1) =>
      fitLabels(
        regionPolygons[position],
        texts,
        LABEL_FONT_SIZE * fontScale,
        LABEL_STEP * fontScale,
        maxScale,
      );
    const fitOuter = (position: number, texts: string[], maxScale = 1) =>
      fitLabels(
        marginPolygons[position],
        texts,
        OUTER_FONT_SIZE * fontScale,
        OUTER_STEP * fontScale,
        maxScale,
      );
    const sharedScale = (fits: number[]) => (uniformLabels && fits.length ? Math.min(...fits) : 1);
    const innerCap = sharedScale(
      houses.filter((h) => h.texts.length).map((h) => fitInner(h.position, h.texts).scale),
    );
    const outerCap = sharedScale(
      houses
        .filter((h) => h.outerTexts.length)
        .map((h) => fitOuter(h.position, h.outerTexts).scale),
    );

    return houses.map(({ position, rasi, labels, texts, outerTexts }) => {
      const [rasiX, rasiY] = rasiLabelPositions[position];
      const { scale: labelFit, positions } = fitInner(position, texts, innerCap);
      const fontSize = LABEL_FONT_SIZE * fontScale * labelFit;
      const grahaLabels: GrahaLabelPosition[] = labels.map(({ badgeFill, ...label }, i) => {
        const [x, y] = positions[i];
        const width = (label.baseText.length * BADGE_CHAR_WIDTH + BADGE_PADDING) * fontSize;
        const height = BADGE_HEIGHT * fontSize;
        return {
          ...label,
          x,
          y,
          badge: badgeFill
            ? {
                x: x - width / 2,
                y: y - BADGE_RAISE * fontSize - height / 2,
                width,
                height,
                fill: badgeFill,
              }
            : undefined,
        };
      });

      const outer = fitOuter(position, outerTexts, outerCap);
      const outerLines = outerTexts.map((text, i) => ({
        text,
        x: outer.positions[i][0],
        y: outer.positions[i][1],
      }));

      return {
        rasi: rasi + 1,
        polygon: regionPolygons[position],
        rasiLabelX: rasiX,
        rasiLabelY: rasiY,
        labelFit: labelFit * fontScale,
        grahaLabels,
        outerFit: outer.scale * fontScale,
        outerLines,
      };
    });
  });

  private buildGrahaLabel(graha: GrahaPosition, showDegrees: boolean): PendingLabel {
    const abbreviation = this.grahaAbbreviations()[graha.graha];
    const baseText = graha.isRetrograde ? `(${abbreviation})` : abbreviation;
    const degreeSuffix = showDegrees ? ` ${formatDegreeInRasi(graha.longitude)}` : '';

    return { baseText, isCombust: graha.isCombust, degreeSuffix };
  }

  private buildOuterGrahaText(graha: GrahaPosition): string {
    const abbreviation = this.grahaAbbreviations()[graha.graha];
    const baseText = graha.isRetrograde ? `(${abbreviation})` : abbreviation;
    const withCombust = graha.isCombust ? `${baseText}*` : baseText;
    return `${withCombust} ${formatDegreeInRasi(graha.longitude)}`;
  }
}
