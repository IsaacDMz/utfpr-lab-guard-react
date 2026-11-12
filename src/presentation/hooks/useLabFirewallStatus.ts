import { useEffect, useRef, useState } from 'react';
import { labFirewallService, type Lab, type LabFirewallStatus } from '@core';

type VisibleLab = Pick<Lab, 'id' | 'status' | 'subnet'> & { version: number };
interface Check {
  key: string;
  result: LabFirewallStatus | null;
}

function checkKey(lab: VisibleLab, scope: string, revision: number) {
  return JSON.stringify([scope, revision, lab.id, lab.status, lab.subnet, lab.version]);
}

export function useLabFirewallStatus(labs: Lab[], enabled: boolean, scope: string) {
  const [revision, setRevision] = useState(0);
  const [versions, setVersions] = useState<Record<number, number>>({});
  const [checks, setChecks] = useState<Record<number, Check>>({});
  const cache = useRef<Record<number, Check>>({});
  const visibleKey = JSON.stringify(labs.map(({ id, status, subnet }) => ({ id, status, subnet, version: versions[id] ?? 0 })));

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

  return {
    getCheck,
    checking: enabled && labs.some((lab) => !getCheck(lab)),
    refresh: () => setRevision((current) => current + 1),
    refreshLab: (id: number) => setVersions((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 })),
  };
}
