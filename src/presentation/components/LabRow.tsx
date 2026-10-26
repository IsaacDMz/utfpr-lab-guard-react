import { Lock, Unlock } from 'lucide-react';
import type { Lab, LabStatus } from '@core';

interface LabRowProps {
  lab: Lab;
  toggleLab?: (id: number, nextStatus: LabStatus) => void;
  compact?: boolean;
}

export function LabRow({ lab, toggleLab, compact }: LabRowProps) {
  const blocked = lab.status === 'bloqueado';

  if (compact) {
    return (
      <div className="labRow labRowCompact">
        <div className="labIdentity">
          <strong>{lab.name}</strong>
          <span>
            {lab.block.name} · {lab.subnet}
          </span>
        </div>
        <span className={blocked ? 'status blocked' : 'status open'}>
          {blocked ? 'Bloqueado' : 'Liberado'}
        </span>
      </div>
    );
  }

  return (
    <div className="labRow labRowTable">
      <div className="labIdentity">
        <strong>{lab.name}</strong>
        <span>{lab.block.name}</span>
      </div>

      <div className="labSubnet">
        <span className="columnLabel">Sub-rede</span>
        <strong>{lab.subnet}</strong>
      </div>

      <span className={blocked ? 'status blocked' : 'status open'}>
        {blocked ? 'Bloqueado' : 'Liberado'}
      </span>

      <div className="labActions">
        {toggleLab ? (
          <button
            type="button"
            className={blocked ? 'allow' : 'block'}
            onClick={() => toggleLab(lab.id, blocked ? 'liberado' : 'bloqueado')}
          >
            {blocked ? <Unlock size={16} /> : <Lock size={16} />}
            {blocked ? 'Liberar Internet' : 'Bloquear Internet'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
