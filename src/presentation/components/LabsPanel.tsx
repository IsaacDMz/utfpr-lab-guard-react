import { FormEvent, useState } from 'react';
import { Plus, Server, X } from 'lucide-react';
import type { Lab, LabStatus } from '@core';
import { LabRow } from './LabRow';

interface LabsPanelProps {
  labs: Lab[];
  toggleLab: (id: number, nextStatus: LabStatus) => void;
  createLab: (params: { name: string; block: string; subnet: string; status: LabStatus }) => Promise<string | undefined>;
}

const initialForm = { name: '', block: '', subnet: '', status: 'liberado' as LabStatus };

export function LabsPanel({ labs, toggleLab, createLab }: LabsPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function closeForm() {
    setShowForm(false);
    setForm(initialForm);
    setError('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const createError = await createLab(form);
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
                <input value={form.block} onChange={(event) => setForm({ ...form, block: event.target.value })} placeholder="Ex.: Bloco C" />
              </label>
              <label>
                Sub-rede
                <input value={form.subnet} onChange={(event) => setForm({ ...form, subnet: event.target.value })} placeholder="Ex.: 192.168.50.0/24" />
              </label>
              <label>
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
