import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { LoggerService } from './logger.service';
import {
  GET_ANNONCES,
  GET_ANNONCE_BY_ID,
  GET_ANNONCES_BY_CATEGORY,
  GET_ANNONCES_BY_STATUS,
  GET_ANNONCES_BY_OWNER_ID,
} from '../graphql/annonce.query';

export interface Location {
  lat: number;
  lng: number;
  addr: string;
}

export interface Owner {
  id: string;
  displayName: string;
  email?: string;
  points?: number;
  badges?: string[];
  fraudScore?: number;
}

export interface OwnerReview {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  reviewerName: string;
}

export interface AnnonceData {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: string;
  photos: string[];
  location?: Location;
  status: string;
  fraudScore?: number;
  createdAt: string;
  expiresAt?: string;
  quantity: number;
  priceType: string;
  priceValue: number;
  owner?: Owner;
  ownerReviews?: OwnerReview[];
}

@Injectable({ providedIn: 'root' })
export class AnnonceDataService {
  constructor(
    private apollo: Apollo,
    private logger: LoggerService
  ) {}

  getAnnonces(): Observable<AnnonceData[]> {
    return this.apollo
      .watchQuery({
        query: GET_ANNONCES,
      })
      .valueChanges.pipe(
        map((result: any) => {
          this.logger.logApiResponse('GraphQL Response', result);
          // Filter out HIDDEN announcements from public view
          return (result.data?.annonces || []).filter(
            (annonce: AnnonceData) => annonce.status?.toUpperCase() !== 'HIDDEN'
          );
        })
      );
  }

  getAnnonceById(id: string): Observable<AnnonceData> {
    return this.apollo
      .watchQuery({
        query: GET_ANNONCE_BY_ID,
        variables: { id },
      })
      .valueChanges.pipe(map((result: any) => result.data?.annonce));
  }

  getAnnoncesByCategory(category: string): Observable<AnnonceData[]> {
    return this.apollo
      .watchQuery({
        query: GET_ANNONCES_BY_CATEGORY,
        variables: { category },
      })
      .valueChanges.pipe(map((result: any) => {
        // Filter out HIDDEN announcements from public view
        return (result.data?.annoncesByCategory || []).filter(
          (annonce: AnnonceData) => annonce.status?.toUpperCase() !== 'HIDDEN'
        );
      }));
  }

  getAnnoncesByStatus(status: string): Observable<AnnonceData[]> {
    return this.apollo
      .watchQuery({
        query: GET_ANNONCES_BY_STATUS,
        variables: { status },
      })
      .valueChanges.pipe(map((result: any) => {
        // Filter out HIDDEN announcements from public view
        return (result.data?.annoncesByStatus || []).filter(
          (annonce: AnnonceData) => annonce.status?.toUpperCase() !== 'HIDDEN'
        );
      }));
  }

  getAnnoncesByOwnerId(ownerId: string): Observable<AnnonceData[]> {
    return this.apollo
      .watchQuery({
        query: GET_ANNONCES_BY_OWNER_ID,
        variables: { ownerId },
      })
      .valueChanges.pipe(map((result: any) => {
        // Filter out HIDDEN announcements from public view
        return (result.data?.annoncesByOwnerId || []).filter(
          (annonce: AnnonceData) => annonce.status?.toUpperCase() !== 'HIDDEN'
        );
      }));
  }
}
