import { Lock, Unlock } from 'lucide-react';
import type { Lab, LabFirewallStatus, LabStatus } from '@core';
import styles from './LabRow.module.css';

interface LabRowProps {
  lab: Lab;
  toggleLab?: (id: number, nextStatus: LabStatus) => void;
  compact?: boolean;
  checkingFirewall?: boolean;
  firewallStatus?: LabFirewallStatus | null;
}

export function LabRow({ lab, toggleLab, compact, checkingFirewall, firewallStatus }: LabRowProps) {
  const blocked = lab.status === 'bloqueado';
  const verified = firewallStatus && !firewallStatus.error && firewallStatus.firewallStatus !== 'desconhecido';
  const synchronized = verified && firewallStatus.isSynchronized === true;
  const divergent = verified && firewallStatus.isSynchronized === false;
  const checkLabel = checkingFirewall ? 'Verificando...' : synchronized ? 'Sincronizado' : divergent ? 'Divergente' : 'Não foi possível verificar';
  const checkDate = firewallStatus ? new Date(firewallStatus.checkedAt) : null;
  const checkDetails = [
    `Status no sistema: ${firewallStatus?.databaseStatus ?? lab.status}`,
    `Status no firewall: ${firewallStatus?.firewallStatus ?? 'desconhecido'}`,
    checkDate && !Number.isNaN(checkDate.getTime()) ? `Última verificação: ${checkDate.toLocaleString('pt-BR')}` : '',
    !checkingFirewall && !synchronized && !divergent ? 'Não foi possível consultar o firewall. Tente atualizar a verificação.' : '',
  ].filter(Boolean).join('\n');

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
        {checkingFirewall !== undefined ? (
          <small className={`${styles.firewallIndicator} ${!checkingFirewall && synchronized ? 'open' : !checkingFirewall && divergent ? 'blocked' : styles.neutral}`} title={checkDetails} aria-label={`Firewall: ${checkLabel}`}>
            {checkLabel}
          </small>
        ) : null}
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
