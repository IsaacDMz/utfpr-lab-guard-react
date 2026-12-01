import './AdminPanels.css';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Plus, RefreshCw, Server, X } from 'lucide-react';
import { apiErrorMessage, blockService, httpLabRepository, type Block, type Lab, type LabStatus, validateIpv4NetworkCidr } from '@core';
import { LabRow } from './LabRow';
import { useLabFirewallStatus } from '../hooks/useLabFirewallStatus';
import styles from './LabsPanel.module.css';

interface LabsPanelProps {
  labs: Lab[];
  toggleLab: (id: number, nextStatus: LabStatus) => void | Promise<void>;
  createLab: (params: { name: string; blockId: string; subnet: string; status: LabStatus }) => Promise<string | undefined>;
  canReconcileFirewall?: boolean;
  canManageLabs: boolean;
  refreshSnapshot: () => Promise<void>;
}

const initialForm = { name: '', blockId: '', subnet: '', status: 'liberado' as LabStatus };

export function LabsPanel({ labs, toggleLab, createLab, canReconcileFirewall = false, canManageLabs, refreshSnapshot }: LabsPanelProps) {
  const [editingLab, setEditingLab] = useState<Lab | null>(null);
  const [notice, setNotice] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const busy = useRef(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [subnetError, setSubnetError] = useState('');
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [filteredLabs, setFilteredLabs] = useState<Lab[]>(labs);
  const [loadingLabs, setLoadingLabs] = useState(true);
  const [filterError, setFilterError] = useState('');
  const [blocksError, setBlocksError] = useState('');
  const [listedBlockId, setListedBlockId] = useState('');
  const firewall = useLabFirewallStatus(filteredLabs, !loadingLabs && !filterError && listedBlockId === selectedBlockId, selectedBlockId);

  useEffect(() => {
    let active = true;
    setLoadingBlocks(true);
    setBlocksError('');
    blockService.listBlocks()
      .then((result) => { if (active) setBlocks(result); })
      .catch((requestError: unknown) => {
        if (!active) return;
        const message = apiErrorMessage(requestError);
        setBlocksError(message);
        if (showForm) setError(message);
      })
      .finally(() => { if (active) setLoadingBlocks(false); });
    return () => { active = false; };
  }, [showForm]);

  useEffect(() => {
    let active = true;
    setLoadingLabs(true);
    setFilterError('');
    httpLabRepository.listLabs(selectedBlockId === 'without-block' ? { withoutBlock: true } : { blockId: selectedBlockId || undefined })
      .then((result) => { if (active) { setFilteredLabs(result); setListedBlockId(selectedBlockId); } })
      .catch((requestError: unknown) => {
        if (active) setFilterError(apiErrorMessage(requestError));
      })
      .finally(() => { if (active) setLoadingLabs(false); });
    return () => { active = false; };
  }, [selectedBlockId, labs]);

  async function toggleAndVerifyLab(id: number, nextStatus: LabStatus) {
    try {
      await toggleLab(id, nextStatus);
      firewall.refreshLab(id);
    } catch {
      // App reports the error; do not issue another request after access denial.
    }
  }

  function closeForm() {
    if (busy.current) return;
    setShowForm(false);
    setEditingLab(null);
    setForm(initialForm);
    setError('');
    setSubnetError('');
  }

  function validateSubnetOnBlur() {
    const validation = validateIpv4NetworkCidr(form.subnet);
    setForm((current) => ({ ...current, subnet: validation.normalized }));
    setSubnetError(validation.error ?? '');
  }

  function openEdit(lab: Lab) {
    if (!canManageLabs || busy.current) return;
    setEditingLab(lab); setForm({ name: lab.name, subnet: lab.subnet, blockId: lab.block?.id ?? '', status: lab.status });
    setError(''); setSubnetError(''); setShowForm(true);
  }

  async function deleteLab(lab: Lab) {
    if (!canManageLabs || busy.current || !window.confirm(`Excluir o laboratório "${lab.name}"? A exclusão não libera a Internet automaticamente.`)) return;
    busy.current = true; setDeletingId(lab.id); setError(''); setNotice('');
    try {
      await httpLabRepository.deleteLab(lab.id);
      setFilteredLabs((current) => current.filter((item) => item.id !== lab.id));
      setNotice('Laboratório excluído com sucesso.');
      try { await refreshSnapshot(); } catch (requestError) { setFilterError(`Exclusão concluída. Falha ao atualizar: ${apiErrorMessage(requestError)}`); }
    } catch (requestError) { setError(apiErrorMessage(requestError)); }
    finally { busy.current = false; setDeletingId(null); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManageLabs || busy.current) return;
    if (!form.name.trim()) { setError('Informe o nome do laboratório.'); return; }
    const subnetValidation = validateIpv4NetworkCidr(form.subnet);
    setForm((current) => ({ ...current, subnet: subnetValidation.normalized }));
    setSubnetError(subnetValidation.error ?? '');
    if (subnetValidation.error) return;
    busy.current = true; setSaving(true); setError(''); setNotice('');
    let succeeded = false;
    try {
      if (editingLab) {
        await httpLabRepository.updateLab(editingLab.id, {
          name: form.name.trim(), subnet: subnetValidation.normalized,
          ...(form.blockId === (editingLab.block?.id ?? '') ? {} : { blockId: form.blockId || null }),
        });
        succeeded = true;
        try { await refreshSnapshot(); } catch (requestError) { setFilterError(`Alteração concluída. Falha ao atualizar: ${apiErrorMessage(requestError)}`); }
      } else {
        const createError = await createLab({ ...form, subnet: subnetValidation.normalized });
        if (createError) { setError(createError); return; }
        succeeded = true;
      }
      setNotice(editingLab ? 'Laboratório atualizado com sucesso.' : 'Laboratório cadastrado com sucesso.');
    } catch (requestError) { setError(apiErrorMessage(requestError)); }
    finally {
      busy.current = false; setSaving(false);
      if (succeeded) closeForm();
    }
  }

  return (
    <section className="panel adminPanel">
      <div className="sectionTitle">
        <div>
          <p className="eyebrow">Controle de acesso</p>
          <h2>Gerenciamento de Laboratórios</h2>
          <p>Selecione um laboratório para bloquear ou liberar o acesso à Internet.</p>
        </div>
        <div className="panelActions">
          {canManageLabs ? <button type="button" className="createLabButton" disabled={saving || deletingId !== null} onClick={() => { setEditingLab(null); setForm(initialForm); setError(''); setShowForm(true); }}>
            <Plus size={18} />
            Novo laboratório
          </button> : null}
          <div className="titleIcon">
            <Server size={22} />
          </div>
        </div>
      </div>

      <div className={`${styles.blockFilter} ${styles.labFilters}`}>
        <div className={styles.filterField}><label htmlFor="labs-block-filter">Bloco</label>
        <select id="labs-block-filter" value={selectedBlockId} onChange={(event) => setSelectedBlockId(event.target.value)} disabled={loadingBlocks} aria-busy={loadingBlocks}>
          <option value="">Todos os blocos</option>
          <option value="without-block">Sem bloco</option>
          {blocks.map((block) => <option key={block.id} value={block.id}>{block.name}</option>)}
        </select></div>
        <button type="button" className={`secondaryButton ${styles.refreshFirewall}`} onClick={firewall.refresh} disabled={loadingLabs || !!filterError || firewall.checking || !filteredLabs.length}>
          <RefreshCw size={16} aria-hidden="true" /> Atualizar verificação
        </button>
      </div>
      {notice ? <p className="formNotice" role="status">{notice}</p> : null}
      {error && !showForm ? <p className="formError" role="alert">{error}</p> : null}
      {blocksError ? <p className="formError" role="alert">{blocksError}</p> : null}
      {filterError ? <p className="formError" role="alert">{filterError}</p> : null}

      <div className="labsTable" aria-busy={loadingLabs}>
        <div className="labsTableHeader" aria-hidden="true">
          <span>Laboratório</span>
          <span>Sub-rede</span>
          <span>Status</span>
          <span>Ações</span>
        </div>

        <div className="labsList">
          {loadingLabs ? <p className="emptyState" role="status">Carregando...</p> : null}
          {!loadingLabs && !filterError ? filteredLabs.map((lab) => (
            <LabRow key={lab.id} lab={lab} toggleLab={toggleAndVerifyLab} checkingFirewall={!firewall.getCheck(lab)} firewallStatus={firewall.getCheck(lab)?.result} firewallError={firewall.getCheck(lab)?.error} editLab={canManageLabs ? openEdit : undefined} deleteLab={canManageLabs ? deleteLab : undefined} deleting={deletingId === lab.id} adminBusy={saving || deletingId !== null} reconcileLab={canReconcileFirewall ? firewall.reconcileLab : undefined} />
          )) : null}
          {!loadingLabs && !filterError && !filteredLabs.length ? <p className="emptyState">Nenhum laboratório encontrado.</p> : null}
        </div>
      </div>

      {showForm && canManageLabs ? (
        <div className="modalBackdrop" role="presentation" onMouseDown={closeForm}>
          <form className="labForm" role="dialog" aria-modal="true" aria-labelledby="lab-form-title" onSubmit={handleSubmit} onMouseDown={(event) => event.stopPropagation()}>
            <div className="formHeading">
              <div>
                <p className="eyebrow">{editingLab ? 'Editar ambiente' : 'Novo ambiente'}</p>
                <h3 id="lab-form-title">{editingLab ? 'Editar laboratório' : 'Cadastrar laboratório'}</h3>
                <p>Defina a identificação e a sub-rede que será controlada pelo firewall.</p>
              </div>
              <button type="button" className="closeButton" onClick={closeForm} disabled={saving} aria-label="Fechar formulário">
                <X size={20} />
              </button>
            </div>

            <div className="formGrid">
              <label>
                Nome do laboratório
                <input autoFocus required maxLength={120} disabled={saving} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ex.: LABINFO 05" />
              </label>
              <label>
                Bloco
                <select value={form.blockId} onChange={(event) => setForm({ ...form, blockId: event.target.value })} disabled={loadingBlocks || saving}>
                  <option value="">Sem bloco</option>
                  {blocks.map((block) => <option key={block.id} value={block.id}>{block.name}</option>)}
                </select>
              </label>
              <label className="subnetField">
                Sub-rede IPv4 (CIDR)
                <input required disabled={saving} value={form.subnet} onChange={(event) => { setForm({ ...form, subnet: event.target.value }); setSubnetError(''); }} onBlur={validateSubnetOnBlur} placeholder="192.168.50.1/24" aria-describedby="subnet-help subnet-error" />
                <small id="subnet-help" className="fieldHelp">Informe um endereço IPv4 válido seguido de /prefixo. Exemplo: 192.168.50.1/24.</small>
                {subnetError ? <span id="subnet-error" className="fieldError" role="alert">{subnetError}</span> : null}
              </label>
              {!editingLab ? <label className="statusField">
                Status inicial
                <select disabled={saving} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as LabStatus })}>
                  <option value="liberado">Internet liberada</option>
                  <option value="bloqueado">Internet bloqueada</option>
                </select>
              </label> : null}
            </div>

            {error ? <p className="formError" role="alert">{error}</p> : null}

            <div className="formActions">
              <button type="button" className="secondaryButton" disabled={saving} onClick={closeForm}>Cancelar</button>
              <button type="submit" className="submitButton" disabled={saving}>{saving ? 'Salvando...' : editingLab ? 'Salvar alterações' : 'Cadastrar laboratório'}</button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
