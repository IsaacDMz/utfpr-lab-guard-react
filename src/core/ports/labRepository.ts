import type { HistoryEntry, Lab, LabStatus } from '../domain/lab';

export interface LabRepository {
  listLabs(): Promise<Lab[]>;
  createLab(lab: Omit<Lab, 'id'>): Promise<Lab>;
  updateLabStatus(id: number, nextStatus: LabStatus): Promise<Lab | null>;
  listHistory(): Promise<HistoryEntry[]>;
}
