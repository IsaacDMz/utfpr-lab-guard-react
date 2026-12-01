import type { SystemUser } from '../domain/user';
import { apiClient } from '../http/apiClient';

export const userService = {
  deleteUser: (id: string) => apiClient.request<void>(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listUsers: () => apiClient.request<SystemUser[]>('/users'),
  promoteToAdmin: (id: string) => apiClient.request<SystemUser>(`/users/${encodeURIComponent(id)}/promote-admin`, { method: 'PATCH' }),
  updateActiveStatus: (id: string, isActive: boolean) => apiClient.request<SystemUser>(`/users/${encodeURIComponent(id)}/active`, { method: 'PATCH', body: { isActive } }),
};
