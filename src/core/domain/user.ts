export type UserRole = 'ADMIN' | 'PROFESSOR';

export interface SystemUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}
