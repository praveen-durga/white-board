import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pages/pg/pg.component').then((m) => m.PgComponent) },
  {
    path: 'research',
    loadComponent: () =>
      import('./pages/research/research.component').then((m) => m.ResearchComponent),
  },
  {
    // :id names birth details saved in the browser by the home page; without one the page asks for a chart.
    path: 'detailed-view/:id',
    loadComponent: () =>
      import('./pages/detailed-view/detailed-view.component').then((m) => m.DetailedViewComponent),
  },
  {
    path: 'detailed-view',
    loadComponent: () =>
      import('./pages/detailed-view/detailed-view.component').then((m) => m.DetailedViewComponent),
  },
  { path: '**', redirectTo: '' },
];
