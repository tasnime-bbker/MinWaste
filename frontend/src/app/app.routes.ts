import { Routes } from '@angular/router';
import { CreateAnnouncePage } from './pages/create-announce/create-announce';
import { AnnounceHistoryPage } from './pages/announce-history/announce-history';
import { Acceuil } from './pages/acceuil/acceuil';
import { Buy } from './pages/buy/buy';
import { MapPage } from './pages/map/map';
import { AnnonceDetail } from './pages/annonce-detail/annonce-detail';
import { MessagesPage } from './pages/messages/messages';
import { AdminDashboard } from './pages/admin-dashboard/admin-dashboard';
import { AdminUsers } from './pages/admin-users/admin-users';
import { AdminAnnouncements } from './pages/admin-announcements/admin-announcements';
import { AdminGamification } from './pages/admin-gamification/admin-gamification';
import { AdminEcology } from './pages/admin-ecology/admin-ecology';

export const routes: Routes = [
  {
    path: '',
    component: Acceuil,
  },
  {
    path: 'buy',
    component: Buy,
  },
  {
    path: 'map',
    component: MapPage,
  },
  {
    path: 'annonce/:slug',
    component: AnnonceDetail,
  },
  {
    path: 'annonce',
    component: AnnonceDetail,
  },
  {
    path: 'messages',
    component: MessagesPage,
  },
  {
    path: 'create-announce',
    component: CreateAnnouncePage,
  },
  {
    path: 'announce-history',
    component: AnnounceHistoryPage,
  },
  {
    path: 'admin',
    component: AdminDashboard,
  },
  {
    path: 'admin/users',
    component: AdminUsers,
  },
  {
    path: 'admin/announcements',
    component: AdminAnnouncements,
  },
  {
    path: 'admin/gamification',
    component: AdminGamification,
  },
  {
    path: 'admin/ecology',
    component: AdminEcology,
  },
];
