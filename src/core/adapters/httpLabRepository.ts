import type { HistoryEntry, Lab, LabStatus } from '../domain/lab';
import { apiClient } from '../http/apiClient';
import type { LabRepository } from '../ports/labRepository';

export const httpLabRepository: LabRepository = {
  listLabs: () => apiClient.request<Lab[]>('/labs'),
  createLab: (lab) => apiClient.request<Lab>('/labs', { method: 'POST', body: lab }),
  updateLabStatus: (id: number, status: LabStatus) => apiClient.request<Lab>(`/labs/${id}/status`, { method: 'PATCH', body: { status } }),
  listHistory: () => apiClient.request<HistoryEntry[]>('/history'),
};
