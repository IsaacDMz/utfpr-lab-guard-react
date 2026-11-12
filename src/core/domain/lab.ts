export type LabStatus = 'liberado' | 'bloqueado';

export interface LabFirewallStatus {
  labId: number;
  subnet: string;
  databaseStatus: LabStatus;
  firewallStatus: LabStatus | 'desconhecido';
  isSynchronized: boolean | null;
  checkedAt: string;
  error: { message: string; code: string } | null;
}

export interface LabFirewallReconcileResult extends LabFirewallStatus {
  success: boolean;
  changeApplied: boolean | null;
}

export interface Lab {
  id: number;
  name: string;
  block: { id: string; name: string };
  subnet: string;
  status: LabStatus;
}

export interface CreateLabInput {
  name: string;
  blockId: string;
  subnet: string;
  status: LabStatus;
}

export interface HistoryEntry {
  user: string;
  lab: string;
  action: string;
  time: string;
}

export interface Metrics {
  total: number;
  blocked: number;
  open: number;
}

export interface DashboardSnapshot {
  labs: Lab[];
  history: HistoryEntry[];
  metrics: Metrics;
}

export function calculateMetrics(labs: Lab[]): Metrics {
  return {
    total: labs.length,
    blocked: labs.filter((lab) => lab.status === 'bloqueado').length,
    open: labs.filter((lab) => lab.status === 'liberado').length,
  };
}
