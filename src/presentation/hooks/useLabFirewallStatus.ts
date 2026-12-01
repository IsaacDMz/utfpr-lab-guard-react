import { useEffect, useRef, useState } from 'react';
import { ApiError, apiErrorMessage, labFirewallService, type Lab, type LabFirewallStatus } from '@core';

type VisibleLab = Pick<Lab, 'id' | 'status' | 'subnet'> & { version: number };
interface Check {
  key: string;
  result: LabFirewallStatus | null;
  error?: string;
}

function checkKey(lab: VisibleLab, scope: string, revision: number) {
  return JSON.stringify([scope, revision, lab.id, lab.status, lab.subnet, lab.version]);
}

function diagnosticDetails(error: unknown, lab: Lab): LabFirewallStatus | null {
  if (!(error instanceof ApiError) || !error.details || typeof error.details !== 'object') return null;
  const value = error.details as Partial<LabFirewallStatus>;
  if (value.labId !== lab.id || value.subnet !== lab.subnet || value.databaseStatus !== lab.status ||
      !['liberado', 'bloqueado', 'desconhecido'].includes(value.firewallStatus ?? '') ||
      (value.isSynchronized !== true && value.isSynchronized !== false && value.isSynchronized !== null) ||
      typeof value.checkedAt !== 'string' ||
      !(value.error === null || (typeof value.error === 'object' && value.error && typeof value.error.code === 'string' && typeof value.error.message === 'string'))) return null;
  return value as LabFirewallStatus;
}

export function useLabFirewallStatus(labs: Lab[], enabled: boolean, scope: string) {
  const [revision, setRevision] = useState(0);
  const [versions, setVersions] = useState<Record<number, number>>({});
  const [checks, setChecks] = useState<Record<number, Check>>({});
  const cache = useRef<Record<number, Check>>({});
  const visibleKey = JSON.stringify(labs.map(({ id, status, subnet }) => ({ id, status, subnet, version: versions[id] ?? 0 })));
  const context = useRef('');
  context.current = JSON.stringify([visibleKey, enabled, scope, revision]);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const visible: VisibleLab[] = JSON.parse(visibleKey);
    const ids = new Set(visible.map((lab) => lab.id));
    for (const id of Object.keys(cache.current)) {
      if (!ids.has(Number(id))) delete cache.current[Number(id)];
    }
    setChecks({ ...cache.current });

    async function verify() {
      for (const lab of visible) {
        if (controller.signal.aborted) return;
        const key = checkKey(lab, scope, revision);
        if (cache.current[lab.id]?.key === key) continue;
        let result: LabFirewallStatus | null = null;
        let errorMessage: string | undefined;
        try {
          const response = await labFirewallService.checkStatus(lab.id, controller.signal);
          if (response.labId === lab.id && response.subnet === lab.subnet && response.databaseStatus === lab.status) result = response;
        } catch (error) {
          errorMessage = apiErrorMessage(error);
        }
        if (controller.signal.aborted) return;
        cache.current[lab.id] = { key, result, error: errorMessage };
        setChecks({ ...cache.current });
      }
    }
    void verify();
    return () => controller.abort();
  }, [visibleKey, enabled, scope, revision]);

  function getCheck(lab: Lab) {
    const check = checks[lab.id];
    return check && cache.current[lab.id] === check && check.key === checkKey({ ...lab, version: versions[lab.id] ?? 0 }, scope, revision) ? check : undefined;
  }

  async function reconcileLab(lab: Lab) {
    const check = getCheck(lab);
    const observation = check?.result;
    if (!enabled || !observation || observation.error || observation.isSynchronized !== false || observation.firewallStatus === 'desconhecido') return null;
    const startedIn = context.current;
    const isCurrent = () => mounted.current && context.current === startedIn && cache.current[lab.id] === check;
    try {
      const result = await labFirewallService.reconcile(lab.id);
      if (!isCurrent()) return null;
      if (result.success !== true || result.isSynchronized !== true || result.error || result.labId !== lab.id || result.subnet !== lab.subnet || result.databaseStatus !== lab.status || result.firewallStatus !== lab.status) {
        const message = 'Não foi possível confirmar a sincronização com o firewall.';
        cache.current[lab.id] = { key: check.key, result: null, error: message };
        setChecks({ ...cache.current });
        return { success: false, message };
      }
      cache.current[lab.id] = { key: check.key, result };
      setChecks({ ...cache.current });
      return { success: true, message: 'Firewall sincronizado com sucesso.' };
    } catch (error) {
      if (!isCurrent()) return null;
      const details = error instanceof ApiError && error.details && typeof error.details === 'object'
        ? error.details as { changeApplied?: unknown } : null;
      const message = apiErrorMessage(error) + (details?.changeApplied === null
        ? ' O resultado da aplicação é incerto. Consulte o estado antes de tentar novamente.'
        : details?.changeApplied === true ? ' O comando foi aplicado, mas a sincronização não foi confirmada.' : '');
      // Diagnostic observations from failed reconciliation are not proof of success.
      cache.current[lab.id] = { key: check.key, result: diagnosticDetails(error, lab), error: message };
      setChecks({ ...cache.current });
      return { success: false, message };
    }
  }

  return {
    getCheck,
    checking: enabled && labs.some((lab) => !getCheck(lab)),
    refresh: () => setRevision((current) => current + 1),
    refreshLab: (id: number) => setVersions((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 })),
    reconcileLab,
  };
}
