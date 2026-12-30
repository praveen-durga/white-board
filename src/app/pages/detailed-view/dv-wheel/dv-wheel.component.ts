import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { formatDegreeInRasi } from '../../../shared/utils';
import { spreadLongitudes } from '../detailed-view-transit.util';
import { DvTranslator } from '../detailed-view.i18n';

// Radii, from the centre outwards: houses, natal planets, signs, transit planets.
const R = {
  hub: 135,
  house: 152,
  natalInner: 170,
  natalLabel: 217,
  signInner: 268,
  sign: 288,
  signOuter: 308,
  transitLabel: 356,
  outer: 396,
};
// Smallest angle between two labels of a ring.
const NATAL_GAP = 13;
const TRANSIT_GAP = 9;

export type WheelBody = { key: string; name: string; longitude: number; isRetrograde: boolean };
// An outer body on an inner body's degree: both light up, joined by a mark at that longitude.
export type WheelCrossing = { inner: string; outer: string; longitude: number };

type Point = { x: number; y: number };
type Line = { from: Point; to: Point };
type Marker = {
  key: string;
  name: string;
  degree: string;
  label: Point;
  // From the exact degree on the sign ring to the label.
  tick: Line;
  leader: Line;
  isCrossing: boolean;
};

// A round chart: one set of planets inside the ring of signs and another outside it, all at their exact degrees. The
// Ascendant is at the left and the signs run anticlockwise. Houses are whole signs unless cusps are given.
@Component({
  selector: 'app-dv-wheel',
  templateUrl: './dv-wheel.component.html',
  styleUrl: './dv-wheel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvWheelComponent {
  tr = input.required<DvTranslator>();
  // Longitude of the Ascendant.
  ascendant = input.required<number>();
  inner = input.required<WheelBody[]>();
  outer = input.required<WheelBody[]>();
  crossings = input<WheelCrossing[]>([]);
  // Longitudes at which the houses start, 1st house first.
  cusps = input<number[] | null>(null);
  innerLegend = input.required<string>();
  outerLegend = input.required<string>();

  protected radii = R;

  protected signs = computed(() =>
    Array.from({ length: 12 }, (_, rasi) => {
      const middle = this.angle(rasi * 30 + 15);
      const { x, y } = this.point(rasi * 30 + 15, R.sign);
      // Along the ring, turned over in the lower half so that it is never upside down.
      const turn = 90 - middle + (y > 0 ? 180 : 0);
      return {
        rasi,
        name: this.tr().rasi(rasi),
        path: this.sector(rasi * 30, R.signInner, R.signOuter),
        transform: `translate(${x} ${y}) rotate(${turn})`,
        edge: this.line(rasi * 30, R.signOuter, R.outer),
      };
    }),
  );

  protected houses = computed(() => {
    const firstSign = Math.floor(this.ascendant() / 30) * 30;
    const starts = this.cusps() ?? Array.from({ length: 12 }, (_, i) => (firstSign + i * 30) % 360);
    return starts.map((start, i) => {
      const width = (starts[(i + 1) % 12] - start + 360) % 360;
      return {
        number: i + 1,
        edge: this.line(start, R.hub, R.signInner),
        label: this.point(start + width / 2, R.house),
      };
    });
  });

  // A mark at every 5 degrees on both edges of the ring of signs, longer at every 10.
  protected ticks = computed(() =>
    Array.from({ length: 72 }, (_, i) => i * 5).flatMap((longitude) => {
      const length = longitude % 10 ? 4 : 7;
      return [
        this.line(longitude, R.signInner, R.signInner + length),
        this.line(longitude, R.signOuter - length, R.signOuter),
      ];
    }),
  );

  protected ascendantLine = computed(() => this.line(this.ascendant(), R.hub, R.signInner));

  protected crossingMarks = computed(() =>
    this.crossings().map(({ longitude }) => this.line(longitude, R.signInner, R.signOuter)),
  );

  protected innerMarkers = computed(() =>
    this.markers(
      this.inner(),
      R.natalLabel,
      NATAL_GAP,
      R.signInner,
      -1,
      new Set(this.crossings().map(({ inner }) => inner)),
    ),
  );

  protected outerMarkers = computed(() =>
    this.markers(
      this.outer(),
      R.transitLabel,
      TRANSIT_GAP,
      R.signOuter,
      1,
      new Set(this.crossings().map(({ outer }) => outer)),
    ),
  );

  // direction: 1 for labels outside the ring edge, -1 for labels inside it.
  private markers(
    bodies: WheelBody[],
    labelRadius: number,
    gap: number,
    edge: number,
    direction: 1 | -1,
    crossing: ReadonlySet<string>,
  ): Marker[] {
    const spread = spreadLongitudes(
      bodies.map(({ longitude }) => longitude),
      gap,
    );
    return bodies.map(({ key, name, longitude, isRetrograde }, i) => ({
      key,
      name: isRetrograde ? `(${name})` : name,
      degree: formatDegreeInRasi(longitude),
      label: this.point(spread[i], labelRadius),
      tick: this.line(longitude, edge, edge + direction * 9),
      leader: {
        from: this.point(longitude, edge + direction * 9),
        to: this.point(spread[i], labelRadius - direction * 24),
      },
      isCrossing: crossing.has(key),
    }));
  }

  // Degrees anticlockwise from the right; the Ascendant is at 180 (the left).
  private angle(longitude: number): number {
    return 180 + longitude - this.ascendant();
  }

  private point(longitude: number, radius: number): Point {
    const angle = (this.angle(longitude) * Math.PI) / 180;
    return {
      x: Math.round(Math.cos(angle) * radius * 100) / 100,
      y: Math.round(-Math.sin(angle) * radius * 100) / 100,
    };
  }

  private line(longitude: number, from: number, to: number): Line {
    return { from: this.point(longitude, from), to: this.point(longitude, to) };
  }

  // One sign's piece of a ring.
  private sector(start: number, inner: number, outer: number): string {
    const [a, b, c, d] = [
      this.point(start, outer),
      this.point(start + 30, outer),
      this.point(start + 30, inner),
      this.point(start, inner),
    ];
    return `M${a.x} ${a.y}A${outer} ${outer} 0 0 0 ${b.x} ${b.y}L${c.x} ${c.y}A${inner} ${inner} 0 0 1 ${d.x} ${d.y}Z`;
  }
}
