export class UserResponseDto {
  id: string;
  name: string; // displayName
  email: string;
  phone: string | null;
  joinDate: string; // ISO 8601
  status: 'active' | 'suspended';
  role: 'user' | 'admin';
  announcements: number;
  points: number;
  deletedAt: string | null; // ISO 8601 or null
}
