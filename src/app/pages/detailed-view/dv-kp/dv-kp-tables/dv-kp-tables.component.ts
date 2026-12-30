import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Graha } from '../../../../shared/services';
import { DvKpTextKey, kpText } from '../../detailed-view-kp.i18n';
import { KpBody, KpChart, KpStep } from '../../detailed-view-kp.util';
import { DvTranslator } from '../../detailed-view.i18n';

// A table as plain text: the first cell of each row is its heading.
type KpTable = {
  id: string;
  title: string;
  note?: string;
  headers: string[];
  rows: string[][];
};

// The KP tab's further tables: significators and four steps, or the cuspal interlinks.
@Component({
  selector: 'app-dv-kp-tables',
  templateUrl: './dv-kp-tables.component.html',
  styleUrl: './dv-kp-tables.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvKpTablesComponent {
  tr = input.required<DvTranslator>();
  kp = input.required<KpChart>();
  view = input.required<'basic' | 'interlinks'>();

  protected tables = computed<KpTable[]>(() => {
    const kp = this.kp();
    return this.view() === 'basic'
      ? [...this.significatorTables(kp), ...this.stepTables(kp)]
      : [this.interlinkTable(kp)];
  });

  private t(key: DvKpTextKey, params: Record<string, string> = {}): string {
    return kpText(this.tr().lang, key, params);
  }

  private significatorTables(kp: KpChart): KpTable[] {
    const mark = (body: KpBody) => {
      const planet = kp.planets.find((item) => item.body === body)!;
      return planet.inOwnStar ? '!' : planet.isUntenanted ? '*' : planet.inExchange ? '⇄' : '';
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

  private name(body: KpBody): string {
    return body === 'Fortuna' ? this.t('fortuna') : this.tr().planet(body);
  }

  private abbr(body: KpBody): string {
    return body === 'Fortuna' ? this.t('fortunaAbbr') : this.tr().abbr(body);
  }
}
