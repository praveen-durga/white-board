import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { BirthDetails } from '../../../shared/models';
import {
  D1Chart,
  EphemerisService,
  KpAyanamsa,
  KpPositions,
  NodeType,
  OuterPlanet,
  STORE_KEYS,
  StoreService,
} from '../../../shared/services';
import { RasiChartComponent } from '../../../shared/ui';
import { findPlaceByLabel, searchPlaces, wallTimeToUtc } from '../../../shared/utils';
import { NAKSHATRA_SPAN, WEEKDAY_LORD } from '../../pg/pg.data';
import { PgChartStyle } from '../../pg/pg.model';
import { DvKpTextKey, kpText } from '../detailed-view-kp.i18n';
import { buildKpChart, KpBody, KpLords, parseCoordinates } from '../detailed-view-kp.util';
import { saveDetailedViewDetails } from '../detailed-view.util';
import { DvTranslator } from '../detailed-view.i18n';
import { DvKpDashaComponent } from './dv-kp-dasha/dv-kp-dasha.component';
import { DvKpTablesComponent } from './dv-kp-tables/dv-kp-tables.component';
import { DvKpTimeComponent } from './dv-kp-time/dv-kp-time.component';

// Where the ruling planets are taken: the astrologer's own place, not the native's.
type RulingPlace = { label: string; lat: number; lng: number; timezone: string };

type KpView = 'chart' | 'basic' | 'interlinks';

const LORD_CODES = ['RL', 'STL', 'SL', 'SSL', 'SukL', 'PraL'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const AYANAMSAS: KpAyanamsa[] = ['khullar', 'kp-new', 'kp-old', 'kp-swiss'];
const NODE_TYPES: NodeType[] = ['mean', 'true'];
const VIEWS: { key: KpView; label: DvKpTextKey }[] = [
  { key: 'chart', label: 'chartDetails' },
  { key: 'basic', label: 'basicData' },
  { key: 'interlinks', label: 'interlinks' },
];

// Row and column of each sign in the South Indian chart, from Aries.
const SIGN_CELLS = [
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 4],
  [3, 4],
  [4, 4],
  [4, 3],
  [4, 2],
  [4, 1],
  [3, 1],
  [2, 1],
  [1, 1],
];

// The twelve houses of the North Indian chart from the 1st (top centre), anticlockwise: which way a house's text is
// anchored, where (in percent of the chart), and where its sign number goes.
type NorthHouse = {
  side: 'middle' | 'top' | 'bottom' | 'left' | 'right';
  x: number;
  y: number;
  signX: number;
  signY: number;
};
const NORTH_HOUSES: NorthHouse[] = [
  { side: 'middle', x: 50, y: 24, signX: 50, signY: 44 },
  { side: 'top', x: 25, y: 1, signX: 25, signY: 20.5 },
  { side: 'left', x: 1, y: 27, signX: 2.5, signY: 9 },
  { side: 'middle', x: 25, y: 50, signX: 44, signY: 50 },
  { side: 'left', x: 1, y: 73, signX: 2.5, signY: 91 },
  { side: 'bottom', x: 25, y: 99, signX: 25, signY: 79.5 },
  { side: 'middle', x: 50, y: 76, signX: 50, signY: 56 },
  { side: 'bottom', x: 75, y: 99, signX: 75, signY: 79.5 },
  { side: 'right', x: 99, y: 73, signX: 97.5, signY: 91 },
  { side: 'middle', x: 75, y: 50, signX: 56, signY: 50 },
  { side: 'right', x: 99, y: 27, signX: 97.5, signY: 9 },
  { side: 'top', x: 75, y: 1, signX: 75, signY: 20.5 },
];

const pad = (value: number) => String(value).padStart(2, '0');

function dms(degrees: number): string {
  const seconds = Math.floor(degrees * 3600);
  return `${pad(Math.floor(seconds / 3600))}-${pad(Math.floor(seconds / 60) % 60)}-${pad(seconds % 60)}`;
}

// The KP tab, laid out like a KP desktop program: planets, cusps, the sign chart, ruling planets and the dasha on one
// screen, with a time tool for birth time rectification. Significators and cuspal interlinks have their own views.
@Component({
  selector: 'app-dv-kp',
  imports: [RasiChartComponent, DvKpDashaComponent, DvKpTablesComponent, DvKpTimeComponent],
  templateUrl: './dv-kp.component.html',
  styleUrls: ['./dv-kp.component.scss', './dv-kp-chart.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvKpComponent {
  private ephemeris = inject(EphemerisService);
  private store = inject(StoreService);

  tr = input.required<DvTranslator>();
  details = input.required<BirthDetails>();
  chartStyle = input.required<PgChartStyle>();

  protected views = VIEWS;
  protected ayanamsas = AYANAMSAS;
  protected nodeTypes = NODE_TYPES;
  protected houses = ROMAN;
  protected lordCodes = LORD_CODES;

  protected view = signal<KpView>('chart');
  protected ayanamsa = signal<KpAyanamsa>('khullar');
  protected nodeType = signal<NodeType>('mean');
  protected rotation = signal(1);

  // The time and place being tried, starting from the birth details. The time is the wall clock at the place, held as
  // if it were UTC.
  private birthWall = computed(() => {
    const { dob, tob } = this.details();
    return Date.parse(`${dob}T${tob.length === 5 ? `${tob}:00` : tob}Z`);
  });
  protected wall = linkedSignal(() => this.birthWall());
  protected latitude = linkedSignal(() => this.details().lat);
  protected longitude = linkedSignal(() => this.details().lng);

  protected isChanged = computed(
    () =>
      this.wall() !== this.birthWall() ||
      this.latitude() !== this.details().lat ||
      this.longitude() !== this.details().lng,
  );

  private instant = computed(() => {
    const wall = this.wall();
    const iso = new Date(wall).toISOString();
    const instant = wallTimeToUtc(iso.slice(0, 10), iso.slice(11, 19), this.details().timezone);
    return new Date(instant.getTime() + (wall % 1000));
  });

  private result = signal<{ birth: Date; positions: KpPositions } | null>(null);
  private rulingAt = signal(new Date());
  // Null until one is chosen: then the birth place stands in. The choice is remembered in this browser.
  private chosenPlace = signal<RulingPlace | null>(null);
  protected rulingPlace = computed<RulingPlace>(
    () =>
      this.chosenPlace() ?? {
        label: this.details().cityLabel,
        lat: this.latitude(),
        lng: this.longitude(),
        timezone: this.details().timezone,
      },
  );
  protected isBirthPlace = computed(() => !this.chosenPlace());
  protected placeOptions = signal<readonly string[]>([]);
  private placeSearch = 0;
  private rulingPositions = signal<KpPositions | null>(null);
  private rulingWeekday = signal<number | null>(null);
  protected hasError = signal(false);

  protected kp = computed(() => {
    const result = this.result();
    return result ? buildKpChart(result.positions, this.rotation()) : null;
  });

  protected birth = computed(() => this.result()?.birth ?? null);
  protected ayanamsaValue = computed(() => dms(this.result()?.positions.ayanamsa ?? 0));
  protected shownTime = computed(() => this.dateTime(this.birth()));

  protected planetRows = computed(() => {
    const kp = this.kp();
    if (!kp) {
      return [];
    }
    const fortuna = kp.planets.filter(({ body }) => body === 'Fortuna');
    const grahas = kp.planets.filter(({ body }) => body !== 'Fortuna');
    return [
      ...grahas.map((item) => ({ ...item, status: item.hasStatus })),
      ...kp.outerPlanets.map((item) => ({ ...item, status: false })),
      ...fortuna.map((item) => ({ ...item, status: false })),
    ].map((item) => ({
      body: item.body,
      name: this.name(item.body),
      sign: this.sign(item.longitude),
      position: dms(item.longitude % 30),
      lords: this.lords(item.lords),
      house: item.house,
      // Not marked for the nodes, which are nearly always retrograde.
      isRetrograde: item.isRetrograde && !['Rahu', 'Ketu'].includes(item.body),
      status: item.status ? 'Y' : '',
      nakshatra: this.nakshatra(item.longitude),
    }));
  });

  protected cuspRows = computed(() =>
    (this.kp()?.cusps ?? []).map(({ house, longitude, lords }) => ({
      name: ROMAN[house - 1],
      sign: this.sign(longitude),
      position: dms(longitude % 30),
      lords: this.lords(lords),
      subSubPercent: lords.subSubPercent.toFixed(2),
      pranaPercent: lords.pranaPercent.toFixed(2),
      nakshatra: this.nakshatra(longitude),
    })),
  );

  // Planets and cusps in each sign, by degree.
  private signPoints = computed(() => {
    const kp = this.kp();
    if (!kp) {
      return [];
    }
    const points = [
      ...[...kp.planets, ...kp.outerPlanets].map(({ body, longitude, isRetrograde }) => ({
        longitude,
        isCusp: false,
        name: `${this.abbr(body)}${isRetrograde && !['Rahu', 'Ketu'].includes(body) ? '(R)' : ''}`,
      })),
      ...kp.cusps.map(({ house, longitude }) => ({
        longitude,
        isCusp: true,
        name: ROMAN[house - 1],
      })),
    ].sort((a, b) => a.longitude - b.longitude);
    return SIGN_CELLS.map((_, rasi) =>
      points
        .filter(({ longitude }) => Math.floor(longitude / 30) === rasi)
        .map((point) => ({ ...point, position: dms(point.longitude % 30) })),
    );
  });

  // South Indian: signs stay in place, and degrees run the way the zodiac runs round the chart.
  protected southCells = computed(() =>
    this.signPoints().map((points, rasi) => ({
      row: SIGN_CELLS[rasi][0],
      column: SIGN_CELLS[rasi][1],
      sign: this.tr().rasi(rasi),
      points: rasi < 6 ? points : [...points].reverse(),
    })),
  );

  // North Indian: the sign of the 1st cusp is at the top centre, and the others follow anticlockwise.
  protected northCells = computed(() => {
    const kp = this.kp();
    const signs = this.signPoints();
    if (!kp || !signs.length) {
      return [];
    }
    const first = Math.floor(kp.cusps[0].longitude / 30);
    return NORTH_HOUSES.map((house, i) => {
      const rasi = (first + i) % 12;
      return { ...house, number: rasi + 1, sign: this.tr().rasi(rasi), points: signs[rasi] };
    });
  });

  // The fullest sign, which the North Indian chart grows for.
  protected mostPoints = computed(() => Math.max(...this.signPoints().map(({ length }) => length)));

  // The chart by house: a planet past a cusp moves to that house's place.
  protected bhavaChart = computed<D1Chart | null>(() => {
    const kp = this.kp();
    const result = this.result();
    if (!kp || !result) {
      return null;
    }
    const ascendantLongitude = kp.cusps[0].longitude;
    const ascendantRasi = Math.floor(ascendantLongitude / 30);
    const house = (body: KpBody) => kp.planets.find((item) => item.body === body)!.house;
    return {
      ascendantRasi,
      ascendantLongitude,
      grahas: result.positions.grahas.map((item) => ({
        ...item,
        rasi: (ascendantRasi + house(item.graha) - 1) % 12,
      })),
    };
  });

  protected ruling = computed(() => {
    const positions = this.rulingPositions();
    if (!positions) {
      return null;
    }
    const { cusps, planets } = buildKpChart(positions);
    const lordsOf = (body: KpBody, count: number) =>
      this.lords(planets.find((item) => item.body === body)!.lords)
        .slice(0, count)
        .join(' / ');
    const weekday = this.rulingWeekday();
    return {
      time: this.dateTime(this.rulingAt(), this.rulingPlace().timezone),
      coordinates: this.coordinates(this.rulingPlace()),
      rows: [
        { name: this.tr().terms.ascendant, lords: this.lords(cusps[0].lords).join(' / ') },
        { name: this.tr().planet('Moon'), lords: lordsOf('Moon', 6) },
        { name: this.name('Rahu'), lords: lordsOf('Rahu', 2) },
        { name: this.name('Ketu'), lords: lordsOf('Ketu', 2) },
        ...(weekday === null
          ? []
          : [{ name: this.t('dayLord'), lords: this.tr().abbr(WEEKDAY_LORD[weekday]) }]),
      ],
    };
  });

  constructor() {
    const place = this.store.get<RulingPlace>(STORE_KEYS.RULING_PLACE);
    if (place && Number.isFinite(place.lat) && Number.isFinite(place.lng) && place.timezone) {
      this.setRulingPlace(place);
    }
    effect((onCleanup) => {
      let isStale = false;
      onCleanup(() => (isStale = true));
      const birth = this.instant();
      this.positionsAt(birth, { lat: this.latitude(), lng: this.longitude() })
        .then((positions) => {
          if (!isStale) {
            this.result.set({ birth, positions });
            this.hasError.set(false);
          }
        })
        .catch((error) => {
          console.error('KP: calculation failed', error);
          this.hasError.set(!isStale);
        });
    });
    // Ruling planets: the moment of asking, at the astrologer's place, by the settings in use.
    effect((onCleanup) => {
      let isStale = false;
      onCleanup(() => (isStale = true));
      const at = this.rulingAt();
      const place = this.rulingPlace();
      const day = this.ephemeris
        .calculateVedicDay(at, place.lat, place.lng, place.timezone)
        .catch(() => null);
      Promise.all([this.positionsAt(at, place), day])
        .then(([positions, vedicDay]) => {
          if (!isStale) {
            this.rulingPositions.set(positions);
            this.rulingWeekday.set(vedicDay?.weekday ?? null);
          }
        })
        .catch((error) => console.error('KP: ruling planets failed', error));
    });
  }

  protected t(key: DvKpTextKey, params: Record<string, string> = {}): string {
    return kpText(this.tr().lang, key, params);
  }

  protected onAyanamsa(event: Event): void {
    this.ayanamsa.set((event.target as HTMLSelectElement).value as KpAyanamsa);
  }

  protected onRotate(event: Event): void {
    this.rotation.set(Number((event.target as HTMLSelectElement).value));
  }

  protected updateRuling(): void {
    this.rulingAt.set(new Date());
  }

  // A listed place, or coordinates.
  protected onPlaceInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    const place = findPlaceByLabel(text);
    if (place) {
      const { lat, lng, timezone } = place;
      this.setRulingPlace({ label: text, lat, lng, timezone });
    }
    const search = ++this.placeSearch;
    void searchPlaces(text).then((labels) => {
      if (search === this.placeSearch) {
        this.placeOptions.set(labels);
      }
    });
  }

  protected onPlaceChange(event: Event): void {
    const field = event.target as HTMLInputElement;
    const text = field.value.trim();
    const coordinates = parseCoordinates(text);
    if (coordinates) {
      const { timezone } = this.rulingPlace();
      this.setRulingPlace({ label: text, ...coordinates, timezone });
    } else if (!text) {
      this.useBirthPlace();
    }
    // Anything else goes back to the place in use.
    field.value = this.rulingPlace().label;
  }

  protected useBirthPlace(): void {
    this.chosenPlace.set(null);
    this.store.remove(STORE_KEYS.RULING_PLACE);
  }

  protected reset(): void {
    this.wall.set(this.birthWall());
    this.latitude.set(this.details().lat);
    this.longitude.set(this.details().lng);
  }

  // The time and place on screen, kept as a chart of its own and opened in a new tab.
  protected save(): void {
    const iso = new Date(this.wall()).toISOString();
    const id = saveDetailedViewDetails({
      ...this.details(),
      dob: iso.slice(0, 10),
      tob: iso.slice(11, 19),
      lat: this.latitude(),
      lng: this.longitude(),
    });
    window.open(new URL(`detailed-view/${id}`, document.baseURI), '_blank', 'noopener');
  }

  private positionsAt(at: Date, { lat, lng }: { lat: number; lng: number }): Promise<KpPositions> {
    return this.ephemeris.calculateKpPositions(at, lat, lng, this.ayanamsa(), this.nodeType());
  }

  private setRulingPlace(place: RulingPlace): void {
    this.chosenPlace.set(place);
    this.store.set(STORE_KEYS.RULING_PLACE, place);
  }

  private coordinates({ lat, lng }: RulingPlace): string {
    const angle = (value: number, letters: string) => {
      const minutes = Math.round(Math.abs(value) * 60);
      return `${Math.floor(minutes / 60)}:${pad(minutes % 60)}${letters[value < 0 ? 1 : 0]}`;
    };
    return `${angle(lat, 'NS')} ${angle(lng, 'EW')}`;
  }

  private sign(longitude: number): string {
    const name = this.tr().rasi(Math.floor(longitude / 30));
    return this.tr().lang === 'en' ? name.slice(0, 3) : name;
  }

  private nakshatra(longitude: number): string {
    return this.tr().nakshatra(Math.floor(longitude / NAKSHATRA_SPAN));
  }

  // The nodes carry an M or T: mean or true.
  private name(body: KpBody | OuterPlanet): string {
    switch (body) {
      case 'Rahu':
      case 'Ketu':
        return `${this.nodeType() === 'mean' ? 'M' : 'T'}.${this.tr().planet(body)}`;
      case 'Fortuna':
        return this.t('fortuna');
      case 'Uranus':
        return this.t('uranus');
      case 'Neptune':
        return this.t('neptune');
      case 'Pluto':
        return this.t('pluto');
      default:
        return this.tr().planet(body);
    }
  }

  private abbr(body: KpBody | OuterPlanet): string {
    switch (body) {
      case 'Fortuna':
        return this.t('fortunaAbbr');
      case 'Uranus':
        return this.t('uranusAbbr');
      case 'Neptune':
        return this.t('neptuneAbbr');
      case 'Pluto':
        return this.t('plutoAbbr');
      default:
        return this.tr().abbr(body);
    }
  }

  private lords({ sign, star, sub, subSub, sookshma, prana }: KpLords): string[] {
    return [sign, star, sub, subSub, sookshma, prana].map((lord) => this.tr().abbr(lord));
  }

  private dateTime(date: Date | null, timeZone = this.details().timezone): string {
    return (
      date?.toLocaleString(this.tr().locale, {
        timeZone,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }) ?? ''
    );
  }
}
