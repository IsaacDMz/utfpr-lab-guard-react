import type { CreateLabInput, HistoryEntry, Lab, LabStatus, LabFilter, UpdateLabInput } from '../domain/lab';

export interface LabRepository {
  listLabs(filter?: LabFilter): Promise<Lab[]>;
  createLab(lab: CreateLabInput): Promise<Lab>;
  updateLabStatus(id: number, nextStatus: LabStatus): Promise<Lab | null>;
  updateLab(id: number, input: UpdateLabInput): Promise<Lab>;
  deleteLab(id: number): Promise<void>;
  listHistory(): Promise<HistoryEntry[]>;
}
