import { Routes } from '@angular/router';
import { CreateAnnouncePage } from './pages/create-announce/create-announce';
import { AnnounceHistoryPage } from './pages/announce-history/announce-history';

export const routes: Routes = [
  {
    path: 'create-announce',
    component: CreateAnnouncePage,
  },
  {
    path: 'announce-history',
    component: AnnounceHistoryPage,
  },
  {
    path: '',
    redirectTo: '/create-announce',
    pathMatch: 'full',
  },
];
