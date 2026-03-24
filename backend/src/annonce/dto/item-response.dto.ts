import { ItemStatus, PriceType } from '../../common/enums';

export class ItemResponseDto {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  category: string;
  locationLat: number;
  locationLng: number;
  locationAddr: string;
  status: ItemStatus;
  fraudScore: number;
  createdAt: string;
  expiresAt: string | null;
  quantity: number;
  priceType: PriceType;
  priceValue: number;
  photos?: string[]; // Array of blob names - frontend uses: /api/storage/photos/{blobName}
}
