import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { BirthDetails } from '../../../shared/models';
import { D1Chart, EphemerisService, Graha, KpPositions } from '../../../shared/services';
import { RasiChartComponent } from '../../../shared/ui';
import { WEEKDAY_LORD } from '../../pg/pg.data';
import { PgChartStyle } from '../../pg/pg.model';
import { DASHA_LEVELS, DashaPeriod, mahaDashas, subPeriods } from '../detailed-view-dasha.util';
import { DV_KP_TEXT, DvKpTextKey } from '../detailed-view-kp.i18n';
import { buildKpChart, KpBody, KpChart, KpLords, KpStep } from '../detailed-view-kp.util';
import { DvTabTextKey } from '../detailed-view-tabs.i18n';
import { DvTranslator } from '../detailed-view.i18n';

// A table as plain text: the first cell of each row is its heading.
type KpTable = {
  id: string;
  title: string;
  note?: string;
  headers: string[];
  rows: string[][];
};

type Ruling = { at: Date; positions: KpPositions; chart: KpChart; weekday: number | null };

const LORD_CODES = ['RL', 'STL', 'SL', 'SSL', 'SukL', 'PraL'];

const pad = (value: number) => String(value).padStart(2, '0');

function dms(degrees: number): string {
  const seconds = Math.floor(degrees * 3600);
  return `${pad(Math.floor(seconds / 3600))}-${pad(Math.floor(seconds / 60) % 60)}-${pad(seconds % 60)}`;
}

// The KP tab: positions by the Khullar ayanamsa and true node with lords down to the prana level, significators, four steps, cuspal
// interlinks, ruling planets and the dasha from the KP Moon.
@Component({
  selector: 'app-dv-kp',
  imports: [NgTemplateOutlet, RasiChartComponent],
  templateUrl: './dv-kp.component.html',
  styleUrl: './dv-kp.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvKpComponent implements OnInit {
  private ephemeris = inject(EphemerisService);

  tr = input.required<DvTranslator>();
  details = input.required<BirthDetails>();
  birth = input.required<Date>();
  chartStyle = input.required<PgChartStyle>();

  private positions = signal<KpPositions | null>(null);
  private ruling = signal<Ruling | null>(null);
  protected hasError = signal(false);

  private kp = computed(() => {
    const positions = this.positions();
    return positions ? buildKpChart(positions) : null;
  });

  protected ayanamsa = computed(() => {
    const positions = this.positions();
    return positions ? dms(positions.ayanamsa) : '';
  });

  // The birth chart by sign, and by house: a planet past a cusp moves to that house's place in the chart.
  protected charts = computed<{ title: string; chart: D1Chart }[]>(() => {
    const positions = this.positions();
    const kp = this.kp();
    if (!positions || !kp) {
      return [];
    }
    const ascendantRasi = Math.floor(positions.cusps[0] / 30);
    return [
      {
        title: this.t('rasiChart'),
        chart: { ascendantRasi, ascendantLongitude: positions.cusps[0], grahas: positions.grahas },
      },
      {
        title: this.t('bhavaChart'),
        chart: {
          ascendantRasi,
          ascendantLongitude: positions.cusps[0],
          grahas: positions.grahas.map((item) => ({
            ...item,
            rasi:
              (ascendantRasi + kp.planets.find(({ body }) => body === item.graha)!.house - 1) % 12,
          })),
        },
      },
    ];
  });

  protected rulingTable = computed<KpTable | null>(() => {
    const ruling = this.ruling();
    if (!ruling) {
      return null;
    }
    const tr = this.tr();
    const { chart, weekday } = ruling;
    const planetRow = (graha: Graha) => [
      tr.planet(graha),
      ...this.lords(chart.planets.find(({ body }) => body === graha)!.lords),
    ];
    return {
      id: 'ruling',
      title: this.t('ruling'),
      note: this.t('rulingNote', { time: this.dateTime(ruling.at) }),
      headers: [this.t('point'), ...LORD_CODES],
      rows: [
        ...(weekday === null
          ? []
          : [[this.t('dayLord'), tr.abbr(WEEKDAY_LORD[weekday]), '', '', '', '', '']]),
        [tr.terms.ascendant, ...this.lords(chart.cusps[0].lords)],
        planetRow('Moon'),
        planetRow('Rahu'),
        planetRow('Ketu'),
      ],
    };
  });

  protected tables = computed<KpTable[]>(() => {
    const kp = this.kp();
    return kp
      ? [
          ...this.positionTables(kp),
          ...this.significatorTables(kp),
          ...this.stepTables(kp),
          this.interlinkTable(kp),
          ...this.dashaTables(kp),
        ]
      : [];
  });

  ngOnInit(): void {
    void this.load();
    void this.updateRuling();
  }

  protected t(key: DvKpTextKey, params: Record<string, string> = {}): string {
    return DV_KP_TEXT[this.tr().lang][key].replace(
      /\{(\w+)\}/g,
      (match, name) => params[name] ?? match,
    );
  }

  // Ruling planets of this moment, at the birth place. The weekday runs from sunrise.
  protected async updateRuling(): Promise<void> {
    const { lat, lng, timezone } = this.details();
    const at = new Date();
    try {
      const [positions, day] = await Promise.all([
        this.ephemeris.calculateKpPositions(at, lat, lng),
        this.ephemeris.calculateVedicDay(at, lat, lng, timezone).catch(() => null),
      ]);
      this.ruling.set({
        at,
        positions,
        chart: buildKpChart(positions),
        weekday: day?.weekday ?? null,
      });
    } catch (error) {
      console.error('KP: ruling planets failed', error);
    }
  }

  private async load(): Promise<void> {
    const { lat, lng } = this.details();
    try {
      this.positions.set(await this.ephemeris.calculateKpPositions(this.birth(), lat, lng));
    } catch (error) {
      console.error('KP: calculation failed', error);
      this.hasError.set(true);
    }
  }

  private positionTables(kp: KpChart): KpTable[] {
    const tr = this.tr();
    const sign = (longitude: number) => tr.rasi(Math.floor(longitude / 30));
    return [
      {
        id: 'planets',
        title: this.t('planets'),
        note: this.t('lordsNote'),
        headers: [this.t('planet'), this.t('sign'), 'D-M-S', ...LORD_CODES, this.t('house'), 'PS'],
        rows: kp.planets.map((item) => [
          `${this.name(item.body)}${item.isRetrograde ? ' (R)' : ''}`,
          sign(item.longitude),
          dms(item.longitude % 30),
          ...this.lords(item.lords),
          String(item.house),
          item.hasStatus && item.body !== 'Fortuna' ? this.t('yes') : '',
        ]),
      },
      {
        id: 'cusps',
        title: this.t('cusps'),
        headers: [this.t('cusp'), this.t('sign'), 'D-M-S', ...LORD_CODES, '%SArc', '%PArc'],
        rows: kp.cusps.map(({ house, longitude, lords }) => [
          String(house),
          sign(longitude),
          dms(longitude % 30),
          ...this.lords(lords),
          tr.num(lords.subSubPercent),
          tr.num(lords.pranaPercent),
        ]),
      },
    ];
  }

  private significatorTables(kp: KpChart): KpTable[] {
    const mark = (body: KpBody) => {
      const planet = kp.planets.find((item) => item.body === body)!;
      return planet.inOwnStar ? '!' : planet.isUntenanted ? '*' : '';
    };
    const marked = (bodies: KpBody[]) =>
      bodies.map((body) => `${this.abbr(body)}${mark(body)}`).join(' ');
    const plain = (bodies: KpBody[]) => bodies.map((body) => this.abbr(body)).join(' ');
    return [
      {
        id: 'house-sig',
        title: this.t('houseSig'),
        note: this.t('sigNote'),
        headers: [
          this.t('house'),
          this.t('inStarOccupants'),
          this.t('occupants'),
          this.t('inStarOwner'),
          this.t('owner'),
          this.t('vedicAspects'),
        ],
        rows: kp.houses.map(({ house, a, b, c, d, aspects }) => [
          String(house),
          marked(a),
          marked(b),
          marked(c),
          marked([d]),
          plain(aspects),
        ]),
      },
      {
        id: 'planet-sig',
        title: this.t('planetSig'),
        headers: [this.t('planet'), 'A', 'B', 'C', 'D', this.t('vedicAspects')],
        rows: kp.significators.map((item) => [
          `${this.name(item.body)} ${mark(item.body)}`.trim(),
          ...[item.a, item.b, item.c, item.d].map((houses) => houses.join(' ')),
          [plain(item.aspectedBodies), item.aspectedHouses.join(' ')].filter(Boolean).join(' · '),
        ]),
      },
      {
        id: 'matrix',
        title: this.t('matrix'),
        note: this.t('matrixNote'),
        headers: [this.t('planet'), ...kp.cusps.map(({ house }) => String(house))],
        rows: kp.significators.map(({ body, all }) => [
          this.name(body),
          ...kp.cusps.map(({ house }) => (all.includes(house) ? '●' : '')),
        ]),
      },
    ];
  }

  private stepTables(kp: KpChart): KpTable[] {
    const cell = ({ lord, house, owns }: KpStep) =>
      `${this.abbr(lord)} ${house}${owns.length ? ` (${owns.join(' ')})` : ''}`;
    const lordHeaders = [this.t('starLord'), this.t('subLord'), this.t('subStarLord')];
    return [
      {
        id: 'planet-steps',
        title: this.t('planetSteps'),
        note: this.t('stepsNote'),
        headers: [this.t('planet'), ...lordHeaders],
        rows: kp.planetSteps.map((steps) => steps.map(cell)),
      },
      {
        id: 'cusp-steps',
        title: this.t('cuspSteps'),
        headers: [this.t('cusp'), this.t('signLord'), ...lordHeaders],
        rows: kp.cuspSteps.map((steps, i) => [String(i + 1), ...steps.map(cell)]),
      },
    ];
  }

  private interlinkTable(kp: KpChart): KpTable {
    const names = (grahas: Graha[]) => grahas.map((graha) => this.tr().planet(graha)).join(', ');
    const via = ({ lord, houses }: { lord: Graha; houses: number[] }) =>
      `(${this.abbr(lord)}) ${houses.join(' ')}`;
    return {
      id: 'interlinks',
      title: this.t('interlinks'),
      note: this.t('interlinksNote', { rahu: names(kp.agents.Rahu), ketu: names(kp.agents.Ketu) }),
      headers: [
        this.t('planet'),
        ...(
          [
            'signLord',
            'starLord',
            'subLord',
            'subSubLord',
            'occupies',
            'viaStar',
            'viaSub',
            'viaSubSub',
            'status',
          ] as const
        ).map((key) => this.t(key)),
      ],
      rows: kp.interlinks.map((item) => [
        this.name(item.graha),
        ...[item.asSign, item.asStar, item.asSub, item.asSubSub].map((houses) => houses.join(' ')),
        String(item.house),
        via(item.viaStar),
        via(item.viaSub),
        via(item.viaSubSub),
        item.status?.join(' ') ?? '',
      ]),
    };
  }

  private dashaTables(kp: KpChart): KpTable[] {
    const moon = kp.planets.find(({ body }) => body === 'Moon')!;
    const mahas = mahaDashas(moon.longitude, this.birth());
    const now = this.ruling()?.at ?? new Date();
    const running: DashaPeriod[] = [];
    for (let periods = mahas; running.length < DASHA_LEVELS;) {
      const current = periods.find(({ start, end }) => start <= now && now < end);
      if (!current) {
        break;
      }
      running.push(current);
      periods = subPeriods(current);
    }
    const headers = [this.t('lord'), this.t('from'), this.t('to')];
    const cells = ({ lord, start, end }: DashaPeriod) => [
      this.tr().planet(lord),
      this.dateTime(start),
      this.dateTime(end),
    ];
    return [
      { id: 'dashas', title: this.t('dashas'), headers, rows: mahas.map(cells) },
      {
        id: 'running',
        title: this.t('running'),
        headers: [this.t('level'), ...headers],
        rows: running.map((period, i) => [
          this.tr().tab[`level${i}` as DvTabTextKey],
          ...cells(period),
        ]),
      },
    ];
  }

  private name(body: KpBody): string {
    return body === 'Fortuna' ? this.t('fortuna') : this.tr().planet(body);
  }

  private abbr(body: KpBody): string {
    return body === 'Fortuna' ? this.t('fortunaAbbr') : this.tr().abbr(body);
  }

  private lords({ sign, star, sub, subSub, sookshma, prana }: KpLords): string[] {
    return [sign, star, sub, subSub, sookshma, prana].map((lord) => this.tr().abbr(lord));
  }

  private dateTime(date: Date): string {
    return date.toLocaleString(this.tr().locale, {
      timeZone: this.details().timezone,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
  }
}
