import type { CreateLabInput, HistoryEntry, Lab, LabStatus, LabFilter, UpdateLabInput } from '../domain/lab';
import { apiClient } from '../http/apiClient';
import type { LabRepository } from '../ports/labRepository';

export const httpLabRepository: LabRepository = {
  listLabs: (filter: LabFilter = {}) => {
    const query = new URLSearchParams();
    if (filter.withoutBlock) query.set('withoutBlock', 'true');
    else if (filter.blockId) query.set('blockId', filter.blockId);
    return apiClient.request<Lab[]>(`/labs${query.size ? `?${query}` : ''}`);
  },
  updateLab: (id: number, input: UpdateLabInput) => apiClient.request<Lab>(`/labs/${id}`, { method: 'PATCH', body: input }),
  deleteLab: (id: number) => apiClient.request<void>(`/labs/${id}`, { method: 'DELETE' }),
  createLab: (lab: CreateLabInput) => apiClient.request<Lab>('/labs', { method: 'POST', body: lab }),
  updateLabStatus: (id: number, status: LabStatus) => apiClient.request<Lab>(`/labs/${id}/status`, { method: 'PATCH', body: { status } }),
  listHistory: () => apiClient.request<HistoryEntry[]>('/history'),
};
