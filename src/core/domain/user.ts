export type UserRole = 'ADMIN' | 'USER' | string;

export interface SystemUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}
