import { RasiHouseRegion } from './rasi-chart.model';

type Point = [number, number];

const LABEL_PADDING = 4;
const CHAR_WIDTH_RATIO = 0.62;
// Brackets, spaces and the degree/minute marks are about half as wide as a letter, so "(Ra)" or a degree suffix
// isn't counted as wider than it is.
const NARROW_CHAR_WIDTH_RATIO = 0.35;
const NARROW_CHARS = new Set(['(', ')', ' ', "'", '°', '*', '.', ',']);

function textWidth(text: string, size: number): number {
  let width = 0;
  for (const char of text) {
    width += NARROW_CHARS.has(char) ? NARROW_CHAR_WIDTH_RATIO : CHAR_WIDTH_RATIO;
  }
  return width * size;
}
const MIN_FIT_SCALE = 0.5;
const FIT_SCALE_STEP = 0.05;

function parsePolygon(polygon: string): Point[] {
  return polygon.split(' ').map((point) => point.split(',').map(Number) as Point);
}

function formatPolygon(points: Point[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

function lerp([x1, y1]: Point, [x2, y2]: Point, fraction: number): Point {
  return [x1 + (x2 - x1) * fraction, y1 + (y2 - y1) * fraction];
}

type Edge = { outer: Point; inner: Point };

const CHART_CENTRE: Point = [200, 200];

function sharedEdge(cell: Point[], neighbour: Point[]): Edge {
  const distance = ([x, y]: Point) => Math.hypot(x - CHART_CENTRE[0], y - CHART_CENTRE[1]);
  const [outer, inner] = cell
    .filter(([x, y]) => neighbour.some(([otherX, otherY]) => otherX === x && otherY === y))
    .sort((a, b) => distance(b) - distance(a));
  return { outer, inner };
}

function side([ax, ay]: Point, [bx, by]: Point, [px, py]: Point): number {
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax);
}

function clipPolygon(points: Point[], a: Point, b: Point, keep: Point): Point[] {
  const keepSide = Math.sign(side(a, b, keep));
  const isKept = (point: Point) => side(a, b, point) * keepSide >= 0;
  return points.flatMap((point, i) => {
    const next = points[(i + 1) % points.length];
    const clipped = isKept(point) ? [point] : [];
    if (isKept(point) !== isKept(next)) {
      const fraction = side(a, b, point) / (side(a, b, point) - side(a, b, next));
      clipped.push(lerp(point, next, fraction));
    }
    return clipped;
  });
}

function signEdges(cells: Map<number, Point[]>, rasi: number): { entry: Edge; exit: Edge } {
  const cell = cells.get(rasi)!;
  return {
    entry: sharedEdge(cell, cells.get((rasi + 11) % 12)!),
    exit: sharedEdge(cell, cells.get((rasi + 1) % 12)!),
  };
}

// Degrees within a sign sweep from its edge shared with the previous sign to the one shared with the next.
function cutAt({ entry, exit }: { entry: Edge; exit: Edge }, fraction: number): [Point, Point] {
  return [lerp(entry.outer, exit.outer, fraction), lerp(entry.inner, exit.inner, fraction)];
}

export function toCellPoints(regions: RasiHouseRegion[]): Map<number, Point[]> {
  return new Map(regions.map((region) => [region.rasi - 1, parsePolygon(region.polygon)]));
}

export function arcPolygons(cells: Map<number, Point[]>, from: number, to: number): string[] {
  const start = ((from % 360) + 360) % 360;
  const end = start + ((((to - from) % 360) + 360) % 360);
  const polygons: string[] = [];

  for (let signStart = Math.floor(start / 30) * 30; signStart < end; signStart += 30) {
    const rasi = (signStart / 30) % 12;
    const edges = signEdges(cells, rasi);
    const fromFraction = (Math.max(start, signStart) - signStart) / 30;
    const toFraction = (Math.min(end, signStart + 30) - signStart) / 30;
    let slice = cells.get(rasi)!;

    if (fromFraction > 0) {
      const [outer, inner] = cutAt(edges, fromFraction);
      slice = clipPolygon(slice, outer, inner, lerp(edges.exit.outer, edges.exit.inner, 0.5));
    }

    if (toFraction < 1) {
      const [outer, inner] = cutAt(edges, toFraction);
      slice = clipPolygon(slice, outer, inner, lerp(edges.entry.outer, edges.entry.inner, 0.5));
    }

    polygons.push(formatPolygon(slice));
  }

  return polygons;
}

function horizontalSpan(points: Point[], y: number): [number, number] | null {
  const xs = points.flatMap(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    if (y1 === y2 || y < Math.min(y1, y2) || y > Math.max(y1, y2)) {
      return [];
    }
    return [x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)];
  });
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
}

function placeLines(
  points: Point[],
  widths: number[],
  fontSize: number,
  step: number,
): Point[] | null {
  const ys = points.map(([, y]) => y);
  const minY = Math.min(...ys) + LABEL_PADDING + fontSize * 0.75;
  const maxY = Math.max(...ys) - LABEL_PADDING - fontSize * 0.2;
  const blockHeight = (widths.length - 1) * step;
  if (blockHeight > maxY - minY) {
    return null;
  }

  const centreY = ys.reduce((sum, y) => sum + y, 0) / ys.length + fontSize * 0.3;
  const firstY = Math.min(Math.max(centreY - blockHeight / 2, minY), maxY - blockHeight);
  const placed: Point[] = [];
  for (const [i, width] of widths.entries()) {
    const y = firstY + i * step;
    const top = horizontalSpan(points, y - fontSize * 0.75);
    const bottom = horizontalSpan(points, y + fontSize * 0.2);
    if (!top || !bottom) {
      return null;
    }
    const left = Math.max(top[0], bottom[0]) + LABEL_PADDING;
    const right = Math.min(top[1], bottom[1]) - LABEL_PADDING;
    if (right - left < width) {
      return null;
    }
    placed.push([(left + right) / 2, y]);
  }
  return placed;
}

// Centres a stack of label lines inside a convex house polygon, shrinking them until every line fits. maxScale caps
// the size, so every house of a chart can share one size.
export function fitLabels(
  polygon: string,
  texts: string[],
  fontSize: number,
  step: number,
  maxScale = 1,
): { scale: number; positions: Point[] } {
  const points = parsePolygon(polygon);
  for (let scale = maxScale; scale >= MIN_FIT_SCALE - 1e-9; scale -= FIT_SCALE_STEP) {
    const size = fontSize * scale;
    const widths = texts.map((text) => textWidth(text, size));
    const positions = placeLines(points, widths, size, step * scale);
    if (positions) {
      return { scale, positions };
    }
  }

  const size = fontSize * MIN_FIT_SCALE;
  const x = points.reduce((sum, [px]) => sum + px, 0) / points.length;
  const y = points.reduce((sum, [, py]) => sum + py, 0) / points.length;
  const start = y - ((texts.length - 1) * step * MIN_FIT_SCALE) / 2 + size * 0.3;
  return {
    scale: MIN_FIT_SCALE,
    positions: texts.map((_, i) => [x, start + i * step * MIN_FIT_SCALE]),
  };
}
