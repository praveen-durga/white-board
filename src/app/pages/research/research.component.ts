import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BirthDetailsFormComponent } from '../../features/birth-chart';
import { ButtonComponent } from '../../shared/ui';
import { PgComponent } from '../pg/pg.component';
import { PgDrawingBoardComponent } from '../pg/pg-drawing-board/pg-drawing-board.component';
import { PgKetuNakshatraDialogComponent } from '../pg/pg-ketu-nakshatra-dialog/pg-ketu-nakshatra-dialog.component';
import { ResearchBodyComponent } from './research-body/research-body.component';
import {
  RESEARCH_DEFAULT_VARGA,
  RESEARCH_GROUPS,
  RESEARCH_LABELS,
  RESEARCH_POINT_GROUP,
  RESEARCH_SYMBOLS,
} from './research.data';
import { ResearchGroup, ResearchPointKey } from './research.model';
import {
  d1ResearchLabels,
  researchPoints,
  researchRows,
  vargaResearchLabels,
} from './research.util';

// The main page (charts, tools, positions and panchang) without the Whiteboard, plus research points:
// 22nd Drekkana and 64th Navamsa from Lagna and Moon, the 4th from Rahu and Ketu, and the D1/D3 body figures.
@Component({
  selector: 'app-research',
  imports: [
    NgTemplateOutlet,
    FormsModule,
    RouterLink,
    BirthDetailsFormComponent,
    ButtonComponent,
    PgDrawingBoardComponent,
    PgKetuNakshatraDialogComponent,
    ResearchBodyComponent,
  ],
  templateUrl: './research.component.html',
  styleUrls: ['../pg/pg.component.scss', './research.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResearchComponent extends PgComponent {
  constructor() {
    super();
    // Research opens on the D3 (Drekkana) chart beside D1.
    this.vargaKey.set(RESEARCH_DEFAULT_VARGA);
  }

  protected researchGroups = RESEARCH_GROUPS;

  // Groups whose symbols are drawn on the charts (toolbar toggles); all shown at first.
  protected shownGroups = signal<ResearchGroup[]>(RESEARCH_GROUPS.map(({ key }) => key));

  // One legend entry per symbol (RKM covers both nodes' 4th), for the groups shown.
  protected symbolLegend = computed(() =>
    (Object.keys(RESEARCH_SYMBOLS) as ResearchPointKey[])
      .filter((key) => key !== 'ketu4' && this.shownGroups().includes(RESEARCH_POINT_GROUP[key]))
      .map((key) => ({
        symbol: RESEARCH_SYMBOLS[key],
        label:
          key === 'rahu4'
            ? 'Rahu–Ketu midpoints (4th from Rahu and from Ketu)'
            : RESEARCH_LABELS[key],
        color: RESEARCH_GROUPS.find(({ key: group }) => group === RESEARCH_POINT_GROUP[key])!.color,
      })),
  );

  protected onToggleGroup(group: ResearchGroup, isShown: boolean): void {
    this.shownGroups.update((groups) =>
      isShown ? [...groups, group] : groups.filter((item) => item !== group),
    );
  }

  // Taken from the birth chart, whatever Lagna the boards are turned to.
  private points = computed(() => {
    const chart = this.chart();
    return chart ? researchPoints(chart) : [];
  });

  protected researchRows = computed(() => researchRows(this.points()));

  protected d1Labels = computed(() => [
    ...this.arudhas(),
    ...d1ResearchLabels(this.points(), this.shownGroups()),
  ]);

  protected vargaLabels = computed(() => {
    const varga = this.vargaChart();
    return varga
      ? [
          ...this.vargaArudhas(),
          ...vargaResearchLabels(this.points(), varga, this.vargaKey(), this.shownGroups()),
        ]
      : this.vargaArudhas();
  });
}
