import { calculateMetrics, type DashboardSnapshot, type LabStatus } from '../domain/lab';
import { validateIpv4NetworkCidr } from '../domain/ipv4Cidr';
import type { LabRepository } from '../ports/labRepository';

export interface CreateLabParams {
  name: string;
  blockId: string;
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

    async createLab({ name, blockId, subnet, status }) {
      const normalizedName = name.trim();
      const normalizedBlockId = blockId.trim();
      const normalizedSubnet = subnet.trim();
      if (!normalizedName || !normalizedBlockId) {
        return { error: 'Preencha o nome, o bloco e a sub-rede do laboratório.' };
      }
      const subnetValidation = validateIpv4NetworkCidr(normalizedSubnet);
      if (subnetValidation.error) return { error: subnetValidation.error };
      await repository.createLab({ name: normalizedName, blockId: normalizedBlockId, subnet: subnetValidation.normalized, status });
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
