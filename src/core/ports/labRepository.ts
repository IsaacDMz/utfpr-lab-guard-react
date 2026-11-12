import type { CreateLabInput, HistoryEntry, Lab, LabStatus } from '../domain/lab';

export interface LabRepository {
  listLabs(blockId?: string): Promise<Lab[]>;
  createLab(lab: CreateLabInput): Promise<Lab>;
  updateLabStatus(id: number, nextStatus: LabStatus): Promise<Lab | null>;
  listHistory(): Promise<HistoryEntry[]>;
}
