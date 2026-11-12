import type { CreateLabInput, HistoryEntry, Lab, LabStatus } from '../domain/lab';
import { apiClient } from '../http/apiClient';
import type { LabRepository } from '../ports/labRepository';

export const httpLabRepository: LabRepository = {
  listLabs: (blockId?: string) => apiClient.request<Lab[]>(blockId ? `/labs?${new URLSearchParams({ blockId })}` : '/labs'),
  createLab: (lab: CreateLabInput) => apiClient.request<Lab>('/labs', { method: 'POST', body: lab }),
  updateLabStatus: (id: number, status: LabStatus) => apiClient.request<Lab>(`/labs/${id}/status`, { method: 'PATCH', body: { status } }),
  listHistory: () => apiClient.request<HistoryEntry[]>('/history'),
};
