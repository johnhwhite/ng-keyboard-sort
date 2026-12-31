import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'example',
    title: 'Example',
    loadComponent: () => import('./example/example.component'),
  },
  {
    path: 'example-with-handles',
    title: 'Example with handles',
    loadComponent: () =>
      import('./example-with-handles/example-with-handles.component'),
  },
  {
    path: 'example-with-modifiers',
    title: 'Example with modifiers',
    loadComponent: () =>
      import('./example-with-modifiers/example-with-modifiers.component'),
  },
  { path: '', redirectTo: 'example', pathMatch: 'full' },
];
