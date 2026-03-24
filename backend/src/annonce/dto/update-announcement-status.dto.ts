import { IsEnum } from 'class-validator';
import { ItemStatus } from '../../common/enums';

export class UpdateAnnouncementStatusDto {
  @IsEnum(ItemStatus)
  status: ItemStatus;
}
