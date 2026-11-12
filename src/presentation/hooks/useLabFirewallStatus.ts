import { useEffect, useRef, useState } from 'react';
import { ApiError, labFirewallService, type Lab, type LabFirewallStatus } from '@core';

type VisibleLab = Pick<Lab, 'id' | 'status' | 'subnet'> & { version: number };
interface Check {
  key: string;
  result: LabFirewallStatus | null;
}

function checkKey(lab: VisibleLab, scope: string, revision: number) {
  return JSON.stringify([scope, revision, lab.id, lab.status, lab.subnet, lab.version]);
}

function reconcileErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return 'A sincronização não pôde ser concluída porque existe uma operação em andamento ou a divergência persiste.';
    if (error.status === 404) return 'Este laboratório não está mais disponível.';
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente para sincronizar o firewall.';
    if (error.status === 403) return 'Você não tem permissão para sincronizar o firewall deste laboratório.';
  }
  return 'Não foi possível confirmar a sincronização com o firewall. Verifique a conexão e tente consultar o status novamente.';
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
        try {
          const response = await labFirewallService.checkStatus(lab.id, controller.signal);
          if (response.labId === lab.id && response.subnet === lab.subnet && response.databaseStatus === lab.status) result = response;
        } catch {
          // Network/authentication/404 failures are informational, never synchronized.
        }
        if (controller.signal.aborted) return;
        cache.current[lab.id] = { key, result };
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
        return { success: false, message: reconcileErrorMessage(null) };
      }
      cache.current[lab.id] = { key: check.key, result };
      setChecks({ ...cache.current });
      return { success: true, message: 'Firewall sincronizado com sucesso.' };
    } catch (error) {
      return isCurrent() ? { success: false, message: reconcileErrorMessage(error) } : null;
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
