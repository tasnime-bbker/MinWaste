import { UserResponseDto } from './user-response.dto';

export class PaginatedUsersDto {
  data: UserResponseDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
