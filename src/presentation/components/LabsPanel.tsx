import { FormEvent, useEffect, useState } from 'react';
import { Plus, Server, X } from 'lucide-react';
import { blockService, type Block, type Lab, type LabStatus, validateIpv4NetworkCidr } from '@core';
import { LabRow } from './LabRow';

interface LabsPanelProps {
  labs: Lab[];
  toggleLab: (id: number, nextStatus: LabStatus) => void;
  createLab: (params: { name: string; blockId: string; subnet: string; status: LabStatus }) => Promise<string | undefined>;
}

const initialForm = { name: '', blockId: '', subnet: '', status: 'liberado' as LabStatus };

export function LabsPanel({ labs, toggleLab, createLab }: LabsPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [subnetError, setSubnetError] = useState('');

  useEffect(() => {
    if (!showForm) return;
    let active = true;
    setLoadingBlocks(true);
    blockService.listBlocks()
      .then((result) => { if (active) setBlocks(result); })
      .catch(() => { if (active) setError('Não foi possível carregar os blocos. Tente novamente.'); })
      .finally(() => { if (active) setLoadingBlocks(false); });
    return () => { active = false; };
  }, [showForm]);

  function closeForm() {
    setShowForm(false);
    setForm(initialForm);
    setError('');
    setSubnetError('');
  }

  function validateSubnetOnBlur() {
    const validation = validateIpv4NetworkCidr(form.subnet);
    setForm((current) => ({ ...current, subnet: validation.normalized }));
    setSubnetError(validation.error ?? '');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subnetValidation = validateIpv4NetworkCidr(form.subnet);
    setForm((current) => ({ ...current, subnet: subnetValidation.normalized }));
    setSubnetError(subnetValidation.error ?? '');
    if (subnetValidation.error) return;
    setSaving(true);
    setError('');

    const createError = await createLab({ ...form, subnet: subnetValidation.normalized });
    setSaving(false);

    if (createError) {
      setError(createError);
      return;
    }

    closeForm();
  }

  return (
    <section className="panel">
      <div className="sectionTitle">
        <div>
          <p className="eyebrow">Controle de acesso</p>
          <h2>Gerenciamento de Laboratórios</h2>
          <p>Selecione um laboratório para bloquear ou liberar o acesso à Internet.</p>
        </div>
        <div className="panelActions">
          <button type="button" className="createLabButton" onClick={() => setShowForm(true)}>
            <Plus size={18} />
            Novo laboratório
          </button>
          <div className="titleIcon">
            <Server size={22} />
          </div>
        </div>
      </div>

      <div className="labsTable">
        <div className="labsTableHeader" aria-hidden="true">
          <span>Laboratório</span>
          <span>Sub-rede</span>
          <span>Status</span>
          <span>Ações</span>
        </div>

        <div className="labsList">
          {labs.map((lab) => (
            <LabRow key={lab.id} lab={lab} toggleLab={toggleLab} />
          ))}
        </div>
      </div>

      {showForm ? (
        <div className="modalBackdrop" role="presentation" onMouseDown={closeForm}>
          <form className="labForm" onSubmit={handleSubmit} onMouseDown={(event) => event.stopPropagation()}>
            <div className="formHeading">
              <div>
                <p className="eyebrow">Novo ambiente</p>
                <h3>Cadastrar laboratório</h3>
                <p>Defina a identificação e a sub-rede que será controlada pelo firewall.</p>
              </div>
              <button type="button" className="closeButton" onClick={closeForm} aria-label="Fechar formulário">
                <X size={20} />
              </button>
            </div>

            <div className="formGrid">
              <label>
                Nome do laboratório
                <input autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ex.: LABINFO 05" />
              </label>
              <label>
                Bloco
                <select value={form.blockId} onChange={(event) => setForm({ ...form, blockId: event.target.value })} disabled={loadingBlocks || !blocks.length} required>
                  <option value="">{loadingBlocks ? 'Carregando blocos...' : blocks.length ? 'Selecione um bloco' : 'Nenhum bloco disponível'}</option>
                  {blocks.map((block) => <option key={block.id} value={block.id}>{block.name}</option>)}
                </select>
              </label>
              <label className="subnetField">
                Sub-rede IPv4 (CIDR)
                <input value={form.subnet} onChange={(event) => { setForm({ ...form, subnet: event.target.value }); setSubnetError(''); }} onBlur={validateSubnetOnBlur} placeholder="192.168.50.1/24" aria-describedby="subnet-help subnet-error" />
                <small id="subnet-help" className="fieldHelp">Informe um endereço IPv4 válido seguido de /prefixo. Exemplo: 192.168.50.1/24.</small>
                {subnetError ? <span id="subnet-error" className="fieldError" role="alert">{subnetError}</span> : null}
              </label>
              <label className="statusField">
                Status inicial
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as LabStatus })}>
                  <option value="liberado">Internet liberada</option>
                  <option value="bloqueado">Internet bloqueada</option>
                </select>
              </label>
            </div>

            {error ? <p className="formError" role="alert">{error}</p> : null}

            <div className="formActions">
              <button type="button" className="secondaryButton" onClick={closeForm}>Cancelar</button>
              <button type="submit" className="submitButton" disabled={saving}>{saving ? 'Cadastrando...' : 'Cadastrar laboratório'}</button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
