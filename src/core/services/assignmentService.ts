import type { AssignmentResponse, AssignmentFilter, CreateAssignmentInput } from '../domain/assignment';
import { apiClient } from '../http/apiClient';

export const assignmentService = {
  list(filter: AssignmentFilter = {}) {
    const query = new URLSearchParams();
    if (filter.teacherId) query.set('teacherId', filter.teacherId);
    if (filter.labId !== undefined) query.set('labId', String(filter.labId));
    if (filter.status) query.set('status', filter.status);
    return apiClient.request<AssignmentResponse[]>(`/lab-teacher-assignments${query.size ? `?${query}` : ''}`);
  },
  create: ({ labId, teacherId }: CreateAssignmentInput) => apiClient.request<AssignmentResponse>('/lab-teacher-assignments', { method: 'POST', body: { labId, teacherId } }),
  remove: (id: string) => apiClient.request<void>(`/lab-teacher-assignments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
