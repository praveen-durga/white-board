import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { BirthDetails } from '../../../shared/models';
import { D1Chart, EphemerisService, Graha, GrahaPosition } from '../../../shared/services';
import { MEAN_DAILY_MOTION } from '../../../shared/services/ephemeris.service';
import { formatDegreeInRasi, GRAHA_ORDER, wallTimeToUtc } from '../../../shared/utils';
import { DvTabTextKey } from '../detailed-view-tabs.i18n';
import {
  addTransitTime,
  passesOver,
  shortestArc,
  spreadLongitudes,
  TRANSIT_UNITS,
  TransitUnit,
} from '../detailed-view-transit.util';
import { DvTranslator } from '../detailed-view.i18n';

const STEP_INTERVAL_MS = 1000;
// How long the planets take to glide to their next place.
const GLIDE_MS = 700;
// A transit this close to a natal degree is on it.
const CROSSING_ORB = 1;
// A step that moves a planet further than this on average may have gone round the other way or more than once, so
// what it passed over is not known.
const MAX_KNOWN_ARC = 120;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_STEP = 999;
// The ephemeris is reliable between these.
const FIRST_YEAR = 1800;
const LAST_YEAR = 2399;

const UNIT_LABELS: Record<TransitUnit, DvTabTextKey> = {
  years: 'unitYears',
  months: 'unitMonths',
  days: 'unitDays',
  hours: 'unitHours',
  minutes: 'unitMinutes',
};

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

type Point = { x: number; y: number };
type Line = { from: Point; to: Point };
type Body = { key: string; name: string; longitude: number; isRetrograde: boolean };
type Crossing = { transit: Graha; natal: string; longitude: number };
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

// The Transit tab: a round chart with the natal planets and Ascendant inside the ring of signs and the transiting
// planets outside it, all at their exact degrees. The Ascendant is at the left and the signs run anticlockwise.
// Start moves the transits forward by the chosen step from the date shown, at once and then every second, until Stop.
// Previous and Next make a single step.
@Component({
  selector: 'app-dv-transit',
  templateUrl: './dv-transit.component.html',
  styleUrls: ['./dv-transit.component.scss', './dv-transit-wheel.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvTransitComponent implements OnInit {
  private ephemeris = inject(EphemerisService);

  tr = input.required<DvTranslator>();
  chart = input.required<D1Chart>();
  // Transits use the birth place's time zone and the chart's ayanamsa and node type.
  details = input.required<BirthDetails>();

  protected radii = R;
  protected units = TRANSIT_UNITS;
  protected unitLabels = UNIT_LABELS;
  protected maxStep = MAX_STEP;
  protected firstDate = `${FIRST_YEAR}-01-01`;
  protected lastDate = `${LAST_YEAR}-12-31`;

  protected unit = signal<TransitUnit>('days');
  protected step = signal(1);
  protected isRunning = signal(false);
  protected message = signal<DvTabTextKey | null>(null);

  protected at = signal(new Date());
  protected transits = signal<GrahaPosition[]>([]);
  // The transits one step earlier, to see which natal degrees were passed over; null when not stepping.
  private before = signal<{ at: Date; transits: GrahaPosition[] } | null>(null);
  // Where the transit planets are drawn: glides towards their real longitudes.
  private drawn = signal<Partial<Record<Graha, number>>>({});

  // Steps are counted from here, so that month ends do not drift (31 Jan, 28 Feb, 31 Mar).
  private anchor = this.at();
  // The moment last asked for, which may still be being calculated.
  private target = this.at();
  private count = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private frame = 0;
  // Raised by every new request, so that an older one still being calculated is dropped.
  private request = 0;

  private ascendant = computed(() => {
    const { ascendantLongitude, ascendantRasi } = this.chart();
    return ascendantLongitude ?? ascendantRasi * 30;
  });

  protected time = computed(() =>
    this.at().toLocaleString(this.tr().locale, {
      timeZone: this.details().timezone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }),
  );

  // The date and clock time shown, at the birth place: "2026-12-30" and "11:08:14".
  private wallTime = computed(() =>
    this.at().toLocaleString('sv-SE', { timeZone: this.details().timezone }).split(' '),
  );
  protected date = computed(() => this.wallTime()[0]);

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
        edges: [
          this.line(rasi * 30, R.hub, R.signInner),
          this.line(rasi * 30, R.signOuter, R.outer),
        ],
        house: {
          number: ((rasi - this.chart().ascendantRasi + 12) % 12) + 1,
          ...this.point(rasi * 30 + 15, R.house),
        },
      };
    }),
  );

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

  private natalBodies = computed<Body[]>(() => {
    const tr = this.tr();
    return [
      {
        key: 'As',
        name: tr.terms.ascendantAbbr,
        longitude: this.ascendant(),
        isRetrograde: false,
      },
      ...this.chart().grahas.map(({ graha, longitude, isRetrograde }) => ({
        key: graha,
        name: tr.abbr(graha),
        longitude,
        isRetrograde,
      })),
    ];
  });

  // Transiting planets on a natal planet's degree or the Ascendant's, or that passed over it in the last step.
  private crossings = computed<Crossing[]>(() => {
    const before = this.before();
    const days = before ? Math.abs(this.at().getTime() - before.at.getTime()) / DAY_MS : 0;
    return this.transits().flatMap(({ graha, longitude }) => {
      const from =
        days * MEAN_DAILY_MOTION[graha] <= MAX_KNOWN_ARC
          ? before?.transits.find((item) => item.graha === graha)?.longitude
          : undefined;
      return this.natalBodies()
        .filter(
          (natal) =>
            Math.abs(shortestArc(longitude, natal.longitude)) <= CROSSING_ORB ||
            (from !== undefined && passesOver(from, longitude, natal.longitude)),
        )
        .map((natal) => ({ transit: graha, natal: natal.key, longitude: natal.longitude }));
    });
  });

  // Crossings in words, and as marks across the ring of signs at the natal degree.
  protected crossingRows = computed(() => {
    const tr = this.tr();
    return this.crossings().map(({ transit, natal, longitude }) => ({
      key: `${transit}-${natal}`,
      transit: tr.planet(transit),
      natal: natal === 'As' ? tr.terms.ascendant : tr.planet(natal as Graha),
      degree: formatDegreeInRasi(longitude),
      mark: this.line(longitude, R.signInner, R.signOuter),
    }));
  });

  protected natalMarkers = computed(() =>
    this.markers(
      this.natalBodies(),
      R.natalLabel,
      NATAL_GAP,
      R.signInner,
      -1,
      new Set(this.crossings().map(({ natal }) => natal)),
    ),
  );

  protected transitMarkers = computed(() => {
    const drawn = this.drawn();
    const bodies = this.transits().map(({ graha, longitude, isRetrograde }) => ({
      key: graha,
      name: this.tr().abbr(graha),
      longitude: drawn[graha] ?? longitude,
      isRetrograde,
    }));
    return this.markers(
      bodies,
      R.transitLabel,
      TRANSIT_GAP,
      R.signOuter,
      1,
      new Set(this.crossings().map(({ transit }) => transit)),
    );
  });

  // The same positions as a table; the house is counted from the natal Ascendant.
  protected rows = computed(() => {
    const natal = this.chart().grahas;
    const transits = this.transits();
    return GRAHA_ORDER.map((graha) => {
      const transit = transits.find((item) => item.graha === graha);
      return {
        graha,
        natal: this.position(natal.find((item) => item.graha === graha)),
        transit: this.position(transit),
        house: transit ? ((transit.rasi - this.chart().ascendantRasi + 12) % 12) + 1 : '',
      };
    });
  });
  protected ascendantPosition = computed(
    () =>
      `${this.tr().rasi(this.chart().ascendantRasi)} ${formatDegreeInRasi(this.ascendant())}`,
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stop();
      this.request++;
      cancelAnimationFrame(this.frame);
    });
  }

  ngOnInit(): void {
    void this.show(this.at());
  }

  protected start(): void {
    if (this.isRunning()) {
      return;
    }
    this.isRunning.set(true);
    void this.advance();
  }

  protected stop(): void {
    this.isRunning.set(false);
    clearTimeout(this.timer);
  }

  // Back to the present moment.
  protected reset(): void {
    this.goTo(new Date());
  }

  // Another date, at the same clock time. While a year is being typed the field holds dates out of range: they are
  // passed over, and put right when the field is left.
  protected onDateChange(event: Event): void {
    const { value } = event.target as HTMLInputElement;
    if (value >= this.firstDate && value <= this.lastDate && value !== this.date()) {
      this.goTo(wallTimeToUtc(value, this.wallTime()[1], this.details().timezone));
    }
  }

  protected onDateBlur(event: Event): void {
    (event.target as HTMLInputElement).value = this.date();
  }

  protected onUnitChange(event: Event): void {
    this.unit.set((event.target as HTMLSelectElement).value as TransitUnit);
    this.rebase();
  }

  protected onStepChange(event: Event): void {
    const field = event.target as HTMLInputElement;
    const step = Math.min(MAX_STEP, Math.max(1, Math.trunc(Number(field.value)) || 1));
    field.value = String(step);
    this.step.set(step);
    this.rebase();
  }

  private rebase(): void {
    this.anchor = this.target;
    this.count = 0;
  }

  private goTo(at: Date): void {
    this.target = at;
    this.rebase();
    void this.show(at);
  }

  private async advance(): Promise<void> {
    this.timer = setTimeout(() => void this.advance(), STEP_INTERVAL_MS);
    await this.move(1);
  }

  // One step forward or back.
  protected async move(direction: 1 | -1): Promise<void> {
    const count = this.count + direction * this.step();
    const next = addTransitTime(this.anchor, this.unit(), count, this.details().timezone);
    const year = next.getUTCFullYear();
    if (year < FIRST_YEAR || year > LAST_YEAR) {
      this.stop();
      this.message.set('transitLimit');
      return;
    }
    this.count = count;
    this.target = next;
    await this.show(next, true);
  }

  private async show(at: Date, isStep = false): Promise<void> {
    const request = ++this.request;
    const { lat, lng, ayanamsa, nodeType } = this.details();
    this.message.set(null);
    try {
      const { grahas } = await this.ephemeris.calculateD1Chart(at, lat, lng, ayanamsa, nodeType);
      if (request === this.request) {
        this.before.set(isStep ? { at: this.at(), transits: this.transits() } : null);
        this.at.set(at);
        this.transits.set(grahas);
        this.glideTo(grahas);
      }
    } catch (error) {
      console.error('Transit: calculation failed', error);
      if (request === this.request) {
        this.stop();
        this.message.set('transitError');
      }
    }
  }

  // Moves the drawn planets round the ring to their new places, the shorter way.
  private glideTo(grahas: GrahaPosition[]): void {
    cancelAnimationFrame(this.frame);
    const from = this.drawn();
    const place = (progress: number) =>
      this.drawn.set(
        Object.fromEntries(
          grahas.map(({ graha, longitude }) => {
            const start = from[graha] ?? longitude;
            return [graha, (start + shortestArc(start, longitude) * progress + 360) % 360];
          }),
        ),
      );
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(1);
      return;
    }
    place(0);
    const startedAt = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(1, Math.max(0, (now - startedAt) / GLIDE_MS));
      place(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) {
        this.frame = requestAnimationFrame(tick);
      }
    };
    this.frame = requestAnimationFrame(tick);
  }

  private position(body: GrahaPosition | undefined): string {
    return body
      ? `${this.tr().rasi(body.rasi)} ${formatDegreeInRasi(body.longitude)}${body.isRetrograde ? ' (R)' : ''}`
      : '';
  }

  // direction: 1 for labels outside the ring edge, -1 for labels inside it.
  private markers(
    bodies: Body[],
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
