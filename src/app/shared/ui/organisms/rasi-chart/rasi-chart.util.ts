type Point = [number, number];

const LABEL_PADDING = 4;
const CHAR_WIDTH_RATIO = 0.62;
const MIN_FIT_SCALE = 0.5;
const FIT_SCALE_STEP = 0.05;

function parsePolygon(polygon: string): Point[] {
  return polygon.split(' ').map((point) => point.split(',').map(Number) as Point);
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

function placeLines(points: Point[], widths: number[], fontSize: number, step: number): Point[] | null {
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

// Centres a stack of label lines inside a convex house polygon, shrinking them until every line fits.
export function fitLabels(
  polygon: string,
  texts: string[],
  fontSize: number,
  step: number,
): { scale: number; positions: Point[] } {
  const points = parsePolygon(polygon);
  for (let scale = 1; scale >= MIN_FIT_SCALE; scale -= FIT_SCALE_STEP) {
    const size = fontSize * scale;
    const widths = texts.map((text) => text.length * CHAR_WIDTH_RATIO * size);
    const positions = placeLines(points, widths, size, step * scale);
    if (positions) {
      return { scale, positions };
    }
  }

  const size = fontSize * MIN_FIT_SCALE;
  const x = points.reduce((sum, [px]) => sum + px, 0) / points.length;
  const y = points.reduce((sum, [, py]) => sum + py, 0) / points.length;
  const start = y - ((texts.length - 1) * step * MIN_FIT_SCALE) / 2 + size * 0.3;
  return { scale: MIN_FIT_SCALE, positions: texts.map((_, i) => [x, start + i * step * MIN_FIT_SCALE]) };
}
