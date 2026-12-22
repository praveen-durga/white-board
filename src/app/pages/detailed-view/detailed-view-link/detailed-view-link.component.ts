import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

// The home page's "Detailed view" link: opens the large-print view of the chart last shown in a new tab.
// id = the saved birth details (see detailed-view.util), so no personal detail appears in the URL.
@Component({
  selector: 'app-detailed-view-link',
  imports: [RouterLink],
  templateUrl: './detailed-view-link.component.html',
  styleUrl: './detailed-view-link.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailedViewLinkComponent {
  id = input.required<string>();
}
