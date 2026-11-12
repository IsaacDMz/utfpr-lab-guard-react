import type { LabFirewallReconcileResult, LabFirewallStatus } from '../domain/lab';
import { apiClient } from '../http/apiClient';

// Serialize observations: each request can open an SSH connection on the router.
let pending: Promise<void> = Promise.resolve();
const reconciliations = new Map<number, Promise<LabFirewallReconcileResult>>();

export const labFirewallService = {
  reconcile(id: number): Promise<LabFirewallReconcileResult> {
    const existing = reconciliations.get(id);
    if (existing) return existing;
    const request = pending.then(() => apiClient.request<LabFirewallReconcileResult>(`/labs/${id}/firewall-reconcile`, { method: 'POST' }));
    reconciliations.set(id, request);
    pending = request.then(() => undefined, () => undefined);
    void request.then(() => reconciliations.delete(id), () => reconciliations.delete(id));
    return request;
  },

  checkStatus(id: number, signal: AbortSignal): Promise<LabFirewallStatus> {
    const request = pending.then(() => {
      signal.throwIfAborted();
      // Let an observation already running finish before starting another one.
      // Callers discard its result if their view has changed in the meantime.
      return apiClient.request<LabFirewallStatus>(`/labs/${id}/firewall-status`);
    });
    pending = request.then(() => undefined, () => undefined);
    return request;
  },
};
