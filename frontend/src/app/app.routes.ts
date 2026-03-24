import { Routes } from '@angular/router';
import { Acceuil } from './pages/acceuil/acceuil';
import { Buy } from './pages/buy/buy';
import { MapPage } from './pages/map/map';
import { AnnonceDetail } from './pages/annonce-detail/annonce-detail';
import { MessagesPage } from './pages/messages/messages';

export const routes: Routes = [
    {path: '', component: Acceuil},
    {path: 'buy', component: Buy},
    {path: 'map', component: MapPage},
    {path: 'annonce/:id', component: AnnonceDetail},
    {path: 'messages', component: MessagesPage},
];
