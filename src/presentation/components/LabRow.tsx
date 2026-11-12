import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Unlock } from 'lucide-react';
import type { Lab, LabFirewallStatus, LabStatus } from '@core';
import styles from './LabRow.module.css';

interface LabRowProps {
  lab: Lab;
  toggleLab?: (id: number, nextStatus: LabStatus) => void;
  compact?: boolean;
  checkingFirewall?: boolean;
  firewallStatus?: LabFirewallStatus | null;
  reconcileLab?: (lab: Lab) => Promise<{ success: boolean; message: string } | null>;
}

export function LabRow({ lab, toggleLab, compact, checkingFirewall, firewallStatus, reconcileLab }: LabRowProps) {
  const [confirmReconcile, setConfirmReconcile] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [reconcileMessage, setReconcileMessage] = useState<{ success: boolean; message: string } | null>(null);
  const running = useRef(false);
  const current = useRef<object | null>(null);
  useEffect(() => {
    current.current = {};
    setConfirmReconcile(false);
    setReconcileMessage(null);
    return () => { current.current = null; };
  }, [lab.id, lab.status, lab.subnet]);
  useEffect(() => {
    if (!confirmReconcile) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setConfirmReconcile(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [confirmReconcile]);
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

  async function handleReconcile() {
    if (running.current || !confirmReconcile || !reconcileLab || !toggleLab || checkingFirewall || !divergent) return;
    running.current = true;
    const startedIn = current.current;
    setConfirmReconcile(false);
    setReconciling(true);
    setReconcileMessage(null);
    try {
      const result = await reconcileLab(lab);
      if (current.current === startedIn) setReconcileMessage(result);
    } finally {
      running.current = false;
      if (current.current) setReconciling(false);
    }
  }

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
        {reconcileLab && toggleLab && (reconciling || (!checkingFirewall && divergent)) ? (
          <button type="button" className={`secondaryButton ${styles.reconcileButton}`} disabled={reconciling} onClick={() => { setReconcileMessage(null); setConfirmReconcile(true); }}>
            {reconciling ? 'Sincronizando...' : 'Sincronizar'}
          </button>
        ) : null}
        {reconcileMessage ? <small className={`${styles.reconcileMessage} ${reconcileMessage.success ? styles.successMessage : styles.errorMessage}`} role={reconcileMessage.success ? 'status' : 'alert'}>{reconcileMessage.message}</small> : null}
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
      {confirmReconcile && reconcileLab && toggleLab && !checkingFirewall && divergent ? createPortal(
        <div className="modalBackdrop" role="presentation" onMouseDown={() => setConfirmReconcile(false)}>
          <div className="labForm" role="dialog" aria-modal="true" aria-label="Sincronizar laboratório?" onMouseDown={(event) => event.stopPropagation()}>
            <div className="formHeading">
              <div>
                <h3>Sincronizar laboratório?</h3>
                <p>O laboratório {lab.name} está configurado como {firewallStatus?.databaseStatus} no sistema, mas o firewall está {firewallStatus?.firewallStatus}. Deseja reaplicar {firewallStatus?.databaseStatus === 'bloqueado' ? 'o bloqueio' : 'a liberação'}?</p>
              </div>
            </div>
            <div className="formActions">
              <button autoFocus type="button" className="secondaryButton" onClick={() => setConfirmReconcile(false)}>Cancelar</button>
              <button type="button" className="submitButton" onClick={handleReconcile}>Sincronizar</button>
            </div>
          </div>
        </div>, document.body
      ) : null}
    </div>
  );
}
