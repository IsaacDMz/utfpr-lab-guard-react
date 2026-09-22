import { calculateMetrics, type DashboardSnapshot, type LabStatus } from '../domain/lab';
import type { LabRepository } from '../ports/labRepository';

export interface CreateLabParams {
  name: string;
  block: string;
  subnet: string;
  status: LabStatus;
}

export type CreateLabResult =
  | { snapshot: DashboardSnapshot; error?: never }
  | { snapshot?: never; error: string };

export interface LabControlService {
  bootstrap(): Promise<DashboardSnapshot>;
  createLab(params: CreateLabParams): Promise<CreateLabResult>;
  toggleLab(params: { id: number; nextStatus: LabStatus }): Promise<DashboardSnapshot | null>;
}

export function createLabControlService(repository: LabRepository): LabControlService {
  return {
    async bootstrap() {
      const [labs, history] = await Promise.all([repository.listLabs(), repository.listHistory()]);
      return { labs, history, metrics: calculateMetrics(labs) };
    },

    async createLab({ name, block, subnet, status }) {
      const normalizedName = name.trim();
      const normalizedBlock = block.trim();
      const normalizedSubnet = subnet.trim();
      if (!normalizedName || !normalizedBlock || !normalizedSubnet) {
        return { error: 'Preencha o nome, o bloco e a sub-rede do laboratório.' };
      }
      if (!/^((25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(25[0-5]|2[0-4]\d|1?\d?\d)\/(3[0-2]|[12]?\d)$/.test(normalizedSubnet)) {
        return { error: 'Informe uma sub-rede válida no formato 192.168.0.0/24.' };
      }
      await repository.createLab({ name: normalizedName, block: normalizedBlock, subnet: normalizedSubnet, status });
      const [labs, history] = await Promise.all([repository.listLabs(), repository.listHistory()]);
      return { snapshot: { labs, history, metrics: calculateMetrics(labs) } };
    },

    async toggleLab({ id, nextStatus }) {
      const lab = await repository.updateLabStatus(id, nextStatus);
      if (!lab) return null;
      const [labs, history] = await Promise.all([repository.listLabs(), repository.listHistory()]);
      return { labs, history, metrics: calculateMetrics(labs) };
    },
  };
}
