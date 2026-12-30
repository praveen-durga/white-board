import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BirthDetailsFormComponent } from '../../features/birth-chart';
import { BirthDetails } from '../../shared/models';
import { StoreService } from '../../shared/services';
import { ButtonComponent } from '../../shared/ui';
import { buildDefaultPgDetails } from '../pg/utils/pg.util';
import { PgComponent } from '../pg/pg.component';
import { PgDrawingBoardComponent } from '../pg/pg-drawing-board/pg-drawing-board.component';
import { PgKetuNakshatraDialogComponent } from '../pg/pg-ketu-nakshatra-dialog/pg-ketu-nakshatra-dialog.component';
import { PgNakshatraDialogComponent } from '../pg/pg-nakshatra-dialog/pg-nakshatra-dialog.component';
import { ResearchBodyComponent } from './research-body/research-body.component';
import { ResearchScanComponent } from './research-scan/research-scan.component';
import {
  parseProfilesCsv,
  ProfileCsvRow,
  profileKey,
  profileLine,
  toProfilesCsv,
} from './research-profiles.util';
import {
  RESEARCH_DEFAULT_NODE_TYPE,
  RESEARCH_DEFAULT_VARGA,
  RESEARCH_PROFILES_KEY,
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
    PgNakshatraDialogComponent,
    ResearchBodyComponent,
    ResearchScanComponent,
  ],
  templateUrl: './research.component.html',
  styleUrls: [
    '../pg/pg.component.scss',
    './research.component.scss',
    './research-header.scss',
    './research-dialog.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResearchComponent extends PgComponent {
  private store = inject(StoreService);
  private chartDialog = viewChild.required<ElementRef<HTMLDialogElement>>('chartDialog');

  // Header: saved profiles (CSV import/export) and the chart dialog, as in bhachakram-lite's header.
  protected profiles = signal<{ id: string; details: BirthDetails }[]>([]);
  protected currentDetails = signal<BirthDetails | null>(null);
  protected currentLine = computed(() => {
    const details = this.currentDetails();
    return details ? profileLine(details) : '';
  });
  protected dialogTab = signal<'profiles' | 'chart'>('chart');
  protected importRows = signal<ProfileCsvRow[] | null>(null);
  protected selectedLines = signal<number[]>([]);
  protected importMessage = signal('');
  protected validImportRows = computed(() =>
    (this.importRows() ?? []).filter((row) => row.details),
  );
  protected invalidImportRows = computed(() =>
    (this.importRows() ?? []).filter((row) => !row.details),
  );
  protected profileLine = profileLine;

  constructor() {
    super();
    // Research opens on the D3 (Drekkana) chart beside D1, with the mean Rahu/Ketu.
    this.vargaKey.set(RESEARCH_DEFAULT_VARGA);
    this.formDetails.set({
      ...buildDefaultPgDetails(new Date()),
      nodeType: RESEARCH_DEFAULT_NODE_TYPE,
    });
    this.profiles.set(this.store.get(RESEARCH_PROFILES_KEY) ?? []);
    this.persistProfiles();
  }

  // Every chart shown is kept as a profile (updated when it's the same person, moment and place).
  protected override async showChart(details: BirthDetails): Promise<void> {
    await super.showChart(details);
    this.currentDetails.set(details);
    this.saveProfiles([details]);
    this.closeChartDialog();
  }

  protected openChartDialog(tab: 'profiles' | 'chart' = 'chart'): void {
    this.dialogTab.set(tab);
    const dialog = this.chartDialog().nativeElement;
    if (!dialog.open) {
      dialog.showModal();
    }
  }

  // A click on the backdrop (the dialog itself, outside its content) closes it. Returns nothing: an Angular
  // handler that returns false cancels the click, which would stop the Show Chart button submitting.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.chartDialog().nativeElement) {
      this.closeChartDialog();
    }
  }

  protected closeChartDialog(): void {
    this.chartDialog().nativeElement.close();
  }

  protected onSelectProfile(details: BirthDetails): void {
    this.formDetails.set({ ...details });
    void this.showChart(details);
  }

  protected onDeleteProfile(id: string, event: Event): void {
    event.stopPropagation();
    this.profiles.update((profiles) => profiles.filter((profile) => profile.id !== id));
    this.persistProfiles();
  }

  protected isExisting(row: ProfileCsvRow): boolean {
    const key = row.details ? profileKey(row.details) : '';
    return this.profiles().some(({ details }) => profileKey(details) === key);
  }

  protected onExportProfiles(): void {
    const csv = toProfilesCsv(this.profiles().map(({ details }) => details));
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `research-profiles-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // The chosen file's rows are listed in the dialog's Profiles tab to pick from.
  protected async onImportFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    const rows = parseProfilesCsv(await file.text());
    this.importMessage.set('');
    this.importRows.set(rows);
    this.selectedLines.set(rows.filter((row) => row.details).map((row) => row.line));
    this.openChartDialog('profiles');
  }

  protected toggleLine(line: number): void {
    this.selectedLines.update((lines) =>
      lines.includes(line) ? lines.filter((item) => item !== line) : [...lines, line],
    );
  }

  protected selectAll(selected: boolean): void {
    this.selectedLines.set(selected ? this.validImportRows().map((row) => row.line) : []);
  }

  protected onConfirmImport(): void {
    const selected = this.validImportRows().filter((row) =>
      this.selectedLines().includes(row.line),
    );
    this.saveProfiles(selected.map((row) => row.details!));
    this.importRows.set(null);
    this.importMessage.set(
      `Imported ${selected.length} profile${selected.length === 1 ? '' : 's'}.`,
    );
  }

  protected onCancelImport(): void {
    this.importRows.set(null);
  }

  private saveProfiles(list: BirthDetails[]): void {
    this.profiles.update((profiles) =>
      list.reduce((all, details) => {
        const key = profileKey(details);
        return all.some((profile) => profileKey(profile.details) === key)
          ? all.map((profile) =>
              profileKey(profile.details) === key ? { ...profile, details } : profile,
            )
          : [...all, { id: crypto.randomUUID(), details }];
      }, profiles),
    );
    this.persistProfiles();
  }

  // StoreService.get clears the key it reads, so the list is written back on every change.
  private persistProfiles(): void {
    this.store.set(RESEARCH_PROFILES_KEY, this.profiles());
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
