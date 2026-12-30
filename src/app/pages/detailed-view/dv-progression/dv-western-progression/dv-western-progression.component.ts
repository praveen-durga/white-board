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
import { BirthDetails } from '../../../../shared/models';
import { EphemerisService } from '../../../../shared/services';
import { formatDegreeInRasi } from '../../../../shared/utils';
import { kpText } from '../../detailed-view-kp.i18n';
import { DvProgressionTextKey, progressionText } from '../../detailed-view-progression.i18n';
import {
  currentProgressionYear,
  houseAt,
  loadWesternProgression,
  progressedAspects,
  WesternPoint,
  WesternProgression,
} from '../../detailed-view-progression.util';
import { addTransitTime } from '../../detailed-view-transit.util';
import { DvTranslator } from '../../detailed-view.i18n';
import { DvWheelComponent, WheelBody, WheelCrossing } from '../../dv-wheel/dv-wheel.component';
import { DvYearNavComponent } from '../dv-year-nav/dv-year-nav.component';

// Western secondary progression (a day for a year) for the birthday in the chosen year: a round tropical chart with the
// natal planets inside and the progressed ones outside, their positions, and the progressed aspects to the natal chart.
@Component({
  selector: 'app-dv-western-progression',
  imports: [DvWheelComponent, DvYearNavComponent],
  templateUrl: './dv-western-progression.component.html',
  styleUrl: './dv-western-progression.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DvWesternProgressionComponent {
  private ephemeris = inject(EphemerisService);

  tr = input.required<DvTranslator>();
  details = input.required<BirthDetails>();
  birth = input.required<Date>();

  protected birthYear = computed(() => Number(this.details().dob.slice(0, 4)));
  protected year = linkedSignal(() => currentProgressionYear(this.birthYear()));

  // The chart last calculated, with its age, so that the date shown always belongs to it.
  protected result = signal<{ age: number; progression: WesternProgression } | null>(null);
  protected hasError = signal(false);

  protected when = computed(() => {
    const result = this.result();
    if (!result) {
      return '';
    }
    const { timezone } = this.details();
    const date = (at: Date) =>
      at.toLocaleDateString(this.tr().locale, {
        timeZone: timezone,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    return this.t('westernAt', {
      birthday: date(addTransitTime(this.birth(), 'years', result.age, timezone)),
      age: result.age,
      progressed: date(result.progression.at),
    });
  });

  protected wheel = computed(() => {
    const progression = this.result()?.progression;
    if (!progression) {
      return null;
    }
    const { natal, progressed, cusps } = progression;
    const crossings: WheelCrossing[] = progressedAspects(progression)
      .filter(({ kind }) => kind === 'conjunction')
      .map((aspect) => ({
        inner: aspect.natal,
        outer: aspect.progressed,
        longitude: natal.find(({ key }) => key === aspect.natal)!.longitude,
      }));
    return {
      ascendant: natal.find(({ key }) => key === 'As')!.longitude,
      cusps,
      inner: this.wheelBodies(natal),
      outer: this.wheelBodies(progressed),
      crossings,
    };
  });

  protected rows = computed(() => {
    const progression = this.result()?.progression;
    return progression
      ? progression.progressed.map((point) => ({
          key: point.key,
          name: this.name(point.key),
          natal: this.position(progression.natal.find(({ key }) => key === point.key)!),
          progressed: this.position(point),
          house: houseAt(point.longitude, progression.cusps),
        }))
      : [];
  });

  protected aspects = computed(() => {
    const progression = this.result()?.progression;
    return progression
      ? progressedAspects(progression).map(({ progressed, natal, kind, orb }) => ({
          key: `${progressed}-${natal}`,
          progressed: this.name(progressed),
          kind: this.t(kind),
          natal: this.t('aspectTo', { body: this.name(natal) }),
          orb: this.t('orb', { orb: formatDegreeInRasi(orb) }),
        }))
      : [];
  });

  constructor() {
    effect((onCleanup) => {
      const age = this.year() - this.birthYear();
      const birth = this.birth();
      const details = this.details();
      // Another year was asked for meanwhile.
      let isStale = false;
      onCleanup(() => (isStale = true));
      loadWesternProgression(this.ephemeris, birth, details, age).then(
        (progression) => {
          if (!isStale) {
            this.hasError.set(false);
            this.result.set({ age, progression });
          }
        },
        (error) => {
          console.error('Western progression: calculation failed', error);
          if (!isStale) {
            this.result.set(null);
            this.hasError.set(true);
          }
        },
      );
    });
  }

  protected t(key: DvProgressionTextKey, params: Record<string, string | number> = {}): string {
    return progressionText(this.tr().lang, key, params);
  }

  private wheelBodies(points: WesternPoint[]): WheelBody[] {
    return points.map((point) => ({ ...point, name: this.abbr(point.key) }));
  }

  private position({ longitude, isRetrograde }: WesternPoint): string {
    const sign = this.tr().rasi(Math.floor(longitude / 30));
    return `${sign} ${formatDegreeInRasi(longitude)}${isRetrograde ? ' (R)' : ''}`;
  }

  private name(key: WesternPoint['key']): string {
    const { lang, terms } = this.tr();
    switch (key) {
      case 'As':
        return terms.ascendant;
      case 'MC':
        return this.t('midheaven');
      case 'Uranus':
        return kpText(lang, 'uranus');
      case 'Neptune':
        return kpText(lang, 'neptune');
      case 'Pluto':
        return kpText(lang, 'pluto');
      default:
        return this.tr().planet(key);
    }
  }

  private abbr(key: WesternPoint['key']): string {
    const { lang, terms } = this.tr();
    switch (key) {
      case 'As':
        return terms.ascendantAbbr;
      case 'MC':
        return this.t('midheavenAbbr');
      case 'Uranus':
        return kpText(lang, 'uranusAbbr');
      case 'Neptune':
        return kpText(lang, 'neptuneAbbr');
      case 'Pluto':
        return kpText(lang, 'plutoAbbr');
      default:
        return this.tr().abbr(key);
    }
  }
}
