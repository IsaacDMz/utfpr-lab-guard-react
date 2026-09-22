import type { HistoryEntry, Lab, LabStatus } from '../domain/lab';
import type { LabRepository } from '../ports/labRepository';

const labsStore: Lab[] = [
  { id: 1, name: 'LABINFO 01', block: 'Bloco C', subnet: '192.168.10.0/24', status: 'liberado' },
  { id: 2, name: 'LABINFO 02', block: 'Bloco C', subnet: '192.168.20.0/24', status: 'bloqueado' },
  { id: 3, name: 'LABINFO 03', block: 'Bloco D', subnet: '192.168.30.0/24', status: 'liberado' },
  { id: 4, name: 'LAB REDES', block: 'Bloco E', subnet: '192.168.40.0/24', status: 'liberado' },
];

const historyStore: HistoryEntry[] = [
  { user: 'admin', lab: 'LABINFO 02', action: 'Bloqueou Internet', time: 'Hoje, 14:32' },
  { user: 'professor.isaac', lab: 'LABINFO 01', action: 'Liberou Internet', time: 'Hoje, 13:10' },
];

function cloneLab(lab: Lab): Lab {
  return { ...lab };
}

function cloneHistory(entry: HistoryEntry): HistoryEntry {
  return { ...entry };
}

export const inMemoryLabRepository: LabRepository = {
  async listLabs() {
    return labsStore.map(cloneLab);
  },

  async createLab(lab) {
    const nextId = Math.max(0, ...labsStore.map((item) => item.id)) + 1;
    const newLab: Lab = { ...lab, id: nextId };

    labsStore.push(newLab);
    return cloneLab(newLab);
  },

  async updateLabStatus(id: number, nextStatus: LabStatus) {
    const index = labsStore.findIndex((lab) => lab.id === id);

    if (index === -1) {
      return null;
    }

    labsStore[index] = { ...labsStore[index], status: nextStatus };
    return cloneLab(labsStore[index]);
  },

  async listHistory() {
    return historyStore.map(cloneHistory);
  },

};
