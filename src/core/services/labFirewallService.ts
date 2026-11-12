import type { LabFirewallStatus } from '../domain/lab';
import { apiClient } from '../http/apiClient';

// Serialize observations: each request can open an SSH connection on the router.
let pending: Promise<void> = Promise.resolve();

export const labFirewallService = {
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
