import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { D1Chart } from '../../../shared/services';
import { GRAHA_ABBREVIATIONS } from '../../../shared/utils';
import { buildBodyFigures } from '../research.util';

// bhachakram's Body page: planets placed on the body by D1 house (Kalapurusha) and by D3 house (Drekkana).
@Component({
  selector: 'app-research-body',
  imports: [NgTemplateOutlet],
  templateUrl: './research-body.component.html',
  styleUrl: './research-body.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResearchBodyComponent {
  chart = input.required<D1Chart>();

  protected abbreviations = GRAHA_ABBREVIATIONS;
  protected figures = computed(() => buildBodyFigures(this.chart()));
}
