import { calculateMetrics, type DashboardSnapshot, type Lab, type LabStatus } from '../domain/lab';
import { validateIpv4NetworkCidr } from '../domain/ipv4Cidr';
import { apiErrorMessage } from '../http/errorMessage';
import type { LabRepository } from '../ports/labRepository';

export interface CreateLabParams {
  name: string;
  blockId?: string | null;
  subnet: string;
  status: LabStatus;
}

export interface LabMutationResult {
  lab: Lab;
  snapshot?: DashboardSnapshot;
  refreshError?: string;
}

export type CreateLabResult =
  | (LabMutationResult & { error?: never })
  | { snapshot?: never; lab?: never; refreshError?: never; error: string };

export interface LabControlService {
  bootstrap(): Promise<DashboardSnapshot>;
  createLab(params: CreateLabParams): Promise<CreateLabResult>;
  toggleLab(params: { id: number; nextStatus: LabStatus }): Promise<LabMutationResult | null>;
}

export function createLabControlService(repository: LabRepository): LabControlService {
  async function afterMutation(lab: Lab): Promise<LabMutationResult> {
    try {
      const [labs, history] = await Promise.all([repository.listLabs(), repository.listHistory()]);
      return { lab, snapshot: { labs, history, metrics: calculateMetrics(labs) } };
    } catch (error) {
      return { lab, refreshError: `Operação concluída. Não foi possível atualizar a listagem: ${apiErrorMessage(error)}` };
    }
  }

  return {
    async bootstrap() {
      const [labs, history] = await Promise.all([repository.listLabs(), repository.listHistory()]);
      return { labs, history, metrics: calculateMetrics(labs) };
    },

    async createLab({ name, blockId, subnet, status }) {
      const normalizedName = name.trim();
      const normalizedBlockId = blockId?.trim() || null;
      const normalizedSubnet = subnet.trim();
      if (!normalizedName) {
        return { error: 'Preencha o nome e a sub-rede do laboratório.' };
      }
      const subnetValidation = validateIpv4NetworkCidr(normalizedSubnet);
      if (subnetValidation.error) return { error: subnetValidation.error };
      const lab = await repository.createLab({ name: normalizedName, blockId: normalizedBlockId, subnet: subnetValidation.normalized, status });
      return afterMutation(lab);
    },

    async toggleLab({ id, nextStatus }) {
      const lab = await repository.updateLabStatus(id, nextStatus);
      if (!lab) return null;
      return afterMutation(lab);
    },
  };
}
