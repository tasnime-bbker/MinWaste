import { IsEnum } from 'class-validator';
import { ItemStatus } from '../annonce.entity';

export class UpdateAnnouncementStatusDto {
  @IsEnum(ItemStatus)
  status: ItemStatus;
}
