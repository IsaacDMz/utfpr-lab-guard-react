import type { Block } from '../domain/block';
import { apiClient } from '../http/apiClient';

export const blockService = {
  listBlocks: () => apiClient.request<Block[]>('/blocks'),
  createBlock: (name: string) => apiClient.request<Block>('/blocks', { method: 'POST', body: { name } }),
  updateBlock: (id: string, name: string) => apiClient.request<Block>(`/blocks/${encodeURIComponent(id)}`, { method: 'PATCH', body: { name } }),
  deleteBlock: (id: string) => apiClient.request<void>(`/blocks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
