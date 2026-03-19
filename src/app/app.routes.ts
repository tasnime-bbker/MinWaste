import { Routes } from '@angular/router';
import { CreateAnnouncePage } from './pages/create-announce/create-announce';

export const routes: Routes = [
  {
    path: 'create-announce',
    component: CreateAnnouncePage,
  },
  {
    path: '',
    redirectTo: '/create-announce',
    pathMatch: 'full',
  },
];
