import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  Ayanamsa,
  D1Chart,
  EphemerisService,
  Graha,
  NodeType,
  StoreService,
} from '../../../shared/services';
import { ButtonComponent } from '../../../shared/ui';
import { GRAHA_ABBREVIATIONS, GRAHA_ORDER } from '../../../shared/utils';
import {
  DASHA_LEVEL_OPTIONS,
  DEFAULT_ENGINE,
  SCAN_ENGINES_KEY,
  SCAN_POINT_LABELS,
  SCAN_POINT_TITLES,
  SCAN_YEARS,
} from './research-scan.data';
import { expressionRuleIds, parseScanExpression } from './research-scan-expression.util';
import {
  DashaLevel,
  DashaRole,
  ScanCondition,
  ScanEngine,
  ScanPoint,
  ScanRow,
  ScanRule,
  ScanTarget,
} from './research-scan.model';
import { runScan } from './research-scan.util';
import {
  ResearchTransitDialogComponent,
  TransitView,
} from './research-transit-dialog/research-transit-dialog.component';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));

// Rule engine: rules of "any of" conditions, combined by an expression, run week by week from birth
// to 100 years; the result is one row per Vimshottari Dasha–Antar (from the Moon).
@Component({
  selector: 'app-research-scan',
  imports: [NgTemplateOutlet, FormsModule, ButtonComponent, ResearchTransitDialogComponent],
  templateUrl: './research-scan.component.html',
  styleUrl: './research-scan.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResearchScanComponent {
  chart = input.required<D1Chart>();
  birth = input.required<Date>();
  ayanamsa = input.required<Ayanamsa>();
  nodeType = input.required<NodeType>();

  private ephemeris = inject(EphemerisService);
  private store = inject(StoreService);

  protected grahas = GRAHA_ORDER;
  protected abbreviations = GRAHA_ABBREVIATIONS;
  protected houses = Array.from({ length: 12 }, (_, index) => index + 1);
  protected points = Object.keys(SCAN_POINT_LABELS) as ScanPoint[];
  protected pointLabels = SCAN_POINT_LABELS;
  protected pointTitles = SCAN_POINT_TITLES;
  protected levelOptions = DASHA_LEVEL_OPTIONS;
  protected roles: DashaRole[] = ['badhaka', 'maraka'];
  protected years = SCAN_YEARS;

  // Saved engines (the Default engine is built in and always listed first).
  protected savedEngines = signal<ScanEngine[]>([]);
  protected engineOptions = computed(() => [DEFAULT_ENGINE, ...this.savedEngines()]);
  protected engine = signal<ScanEngine>(clone(DEFAULT_ENGINE));
  protected isEditing = signal(false);
  protected message = signal('');

  protected rows = signal<ScanRow[]>([]);
  protected scannedRules = signal<ScanRule[]>([]);
  protected scannedExpression = signal('');
  protected isRunning = signal(false);
  // The match window whose natal + transit chart is open in the modal.
  protected transitView = signal<TransitView | null>(null);
  protected onlyMatches = signal(true);

  protected shownRows = computed(() =>
    this.onlyMatches() ? this.rows().filter(({ matches }) => matches.length) : this.rows(),
  );
  protected matchCount = computed(() => this.rows().filter(({ matches }) => matches.length).length);

  protected expressionError = computed(() => {
    const { expression, rules } = this.engine();
    try {
      const missing = expressionRuleIds(parseScanExpression(expression)).filter(
        (id) => !rules.some((rule) => rule.id === id),
      );
      return missing.length ? `no rule ${[...new Set(missing)].join(', ')}` : '';
    } catch (error) {
      return (error as Error).message;
    }
  });

  constructor() {
    this.savedEngines.set(this.store.get<ScanEngine[]>(SCAN_ENGINES_KEY) ?? []);
    this.persist();
    // A new chart is scanned straight away with the engine in use.
    effect(() => {
      this.chart();
      this.birth();
      untracked(() => void this.onRun());
    });
  }

  protected async onRun(): Promise<void> {
    if (this.expressionError()) {
      return;
    }
    const engine = clone(this.engine());
    this.isRunning.set(true);
    try {
      const rows = await runScan(
        engine,
        parseScanExpression(engine.expression),
        this.chart(),
        this.birth(),
        (dates) => this.ephemeris.calculateGrahaLongitudes(dates, this.ayanamsa(), this.nodeType()),
      );
      this.rows.set(rows);
      this.scannedRules.set(engine.rules);
      this.scannedExpression.set(engine.expression);
    } finally {
      this.isRunning.set(false);
    }
  }

  // ---- Engines: load, save, delete, export and import ----

  protected onLoadEngine(id: string): void {
    const found = this.engineOptions().find((engine) => engine.id === id);
    if (found) {
      this.engine.set(clone(found));
      this.message.set('');
      void this.onRun();
    }
  }

  protected onSaveEngine(asNew: boolean): void {
    const engine = this.engine();
    const name = engine.name.trim() || 'Untitled engine';
    const isNew = asNew || engine.id === DEFAULT_ENGINE.id;
    const saved = { ...clone(engine), name, id: isNew ? crypto.randomUUID() : engine.id };
    this.savedEngines.update((engines) =>
      isNew ? [...engines, saved] : engines.map((item) => (item.id === saved.id ? saved : item)),
    );
    this.engine.set(clone(saved));
    this.persist();
    this.message.set(`Saved "${name}".`);
  }

  protected onDeleteEngine(): void {
    const id = this.engine().id;
    if (id === DEFAULT_ENGINE.id) {
      return;
    }
    this.savedEngines.update((engines) => engines.filter((engine) => engine.id !== id));
    this.persist();
    this.engine.set(clone(DEFAULT_ENGINE));
    this.message.set('Deleted.');
  }

  protected onExportEngines(): void {
    const json = JSON.stringify([this.engine(), ...this.savedEngines()], null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `research-engines-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Imported engines are added to the saved list (an engine with a known id replaces it).
  protected async onImportEngines(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      const list = (Array.isArray(parsed) ? parsed : [parsed]).filter(
        (item): item is ScanEngine =>
          !!item && typeof item.expression === 'string' && Array.isArray(item.rules),
      );
      const imported = list
        .filter((item) => item.id !== DEFAULT_ENGINE.id)
        .map((item) => ({
          ...item,
          id: item.id || crypto.randomUUID(),
          name: item.name || 'Imported',
        }));
      this.savedEngines.update((engines) => [
        ...engines.filter((engine) => !imported.some((item) => item.id === engine.id)),
        ...imported,
      ]);
      this.persist();
      this.message.set(`Imported ${imported.length} engine${imported.length === 1 ? '' : 's'}.`);
    } catch {
      this.message.set('That file is not an engine JSON export.');
    }
  }

  private persist(): void {
    this.store.set(SCAN_ENGINES_KEY, this.savedEngines());
  }

  // ---- Editing the engine in use ----

  protected setName(name: string): void {
    this.engine.update((engine) => ({ ...engine, name }));
  }

  protected setExpression(expression: string): void {
    this.engine.update((engine) => ({ ...engine, expression }));
  }

  protected addRule(): void {
    this.engine.update((engine) => {
      const used = engine.rules.map(({ id }) => Number(id.slice(1)));
      const id = `R${Math.max(0, ...used) + 1}`;
      return { ...engine, rules: [...engine.rules, { id, name: '', conditions: [] }] };
    });
  }

  protected removeRule(ruleIndex: number): void {
    this.engine.update((engine) => ({
      ...engine,
      rules: engine.rules.filter((_, index) => index !== ruleIndex),
    }));
  }

  protected setRuleName(ruleIndex: number, name: string): void {
    this.updateRule(ruleIndex, (rule) => ({ ...rule, name }));
  }

  protected addCondition(ruleIndex: number, kind: ScanCondition['kind']): void {
    const condition: ScanCondition =
      kind === 'transitFrom'
        ? { kind, grahas: ['Saturn'], from: 'Moon', houses: [] }
        : kind === 'transitOn'
          ? { kind, grahas: ['Saturn'], targets: [] }
          : { kind, level: 'either', grahas: [], houses: [], roles: [] };
    this.updateRule(ruleIndex, (rule) => ({
      ...rule,
      conditions: [...rule.conditions, condition],
    }));
  }

  protected removeCondition(ruleIndex: number, conditionIndex: number): void {
    this.updateRule(ruleIndex, (rule) => ({
      ...rule,
      conditions: rule.conditions.filter((_, index) => index !== conditionIndex),
    }));
  }

  // Flips one value in a list field of a condition (grahas, houses, targets or roles).
  protected toggle(
    ruleIndex: number,
    conditionIndex: number,
    field: 'grahas' | 'houses' | 'targets' | 'roles',
    value: Graha | number | ScanTarget | DashaRole,
  ): void {
    this.updateCondition(ruleIndex, conditionIndex, (condition) => {
      const list = (condition as unknown as Record<string, unknown[]>)[field] ?? [];
      const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
      return { ...condition, [field]: next } as ScanCondition;
    });
  }

  protected setFrom(ruleIndex: number, conditionIndex: number, from: 'Lagna' | Graha): void {
    this.updateCondition(
      ruleIndex,
      conditionIndex,
      (condition) => ({ ...condition, from }) as ScanCondition,
    );
  }

  protected setLevel(ruleIndex: number, conditionIndex: number, level: DashaLevel): void {
    this.updateCondition(
      ruleIndex,
      conditionIndex,
      (condition) => ({ ...condition, level }) as ScanCondition,
    );
  }

  protected includes(list: readonly unknown[] | undefined, value: unknown): boolean {
    return !!list?.includes(value);
  }

  private updateRule(ruleIndex: number, change: (rule: ScanRule) => ScanRule): void {
    this.engine.update((engine) => ({
      ...engine,
      rules: engine.rules.map((rule, index) => (index === ruleIndex ? change(rule) : rule)),
    }));
  }

  private updateCondition(
    ruleIndex: number,
    conditionIndex: number,
    change: (condition: ScanCondition) => ScanCondition,
  ): void {
    this.updateRule(ruleIndex, (rule) => ({
      ...rule,
      conditions: rule.conditions.map((condition, index) =>
        index === conditionIndex ? change(condition) : condition,
      ),
    }));
  }

  // ---- Table text ----

  protected dasha(row: ScanRow): string {
    return `${row.maha}–${row.antar}`;
  }

  protected age(row: ScanRow): string {
    return `${Math.floor(row.ageFrom)}–${Math.floor(row.ageTo)}`;
  }

  protected day(date: Date): string {
    return `${date.getUTCDate()} ${this.month(date)}`;
  }

  protected month(date: Date): string {
    return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
  }
}
