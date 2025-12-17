import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'details/:id',
    loadComponent: () => import('./features/details/details.component').then(m => m.DetailsComponent)
  },
  {
    path: 'clusters',
    loadComponent: () => import('./features/clusters/clusters.component').then(m => m.ClustersComponent)
  },
  {
    path: 'performance',
    loadComponent: () => import('./features/performance/performance.component').then(m => m.PerformanceComponent)
  },
  {
    path: 'debug',
    loadComponent: () => import('./features/debug/debug.component').then(m => m.DebugComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];