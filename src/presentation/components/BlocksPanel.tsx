import { FormEvent, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ApiError, blockService, type Block } from '@core';

function errorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Não foi possível se comunicar com o servidor. Tente novamente.';
  if (error.code === 'BLOCK_IN_USE') return 'Este bloco não pode ser excluído porque está em uso por um laboratório.';
  if (error.code === 'BLOCK_NOT_FOUND') return 'Bloco não encontrado.';
  if (error.code === 'FORBIDDEN') return 'Apenas administradores podem gerenciar blocos.';
  return error.message;
}

export function BlocksPanel() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingBlock, setEditingBlock] = useState<Block | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    blockService.listBlocks()
      .then((result) => { if (active) setBlocks(result); })
      .catch((requestError: unknown) => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function openCreate() { setName(''); setError(''); setEditingBlock(null); }
  function openEdit(block: Block) { setName(block.name); setError(''); setEditingBlock(block); }
  function closeForm() { setEditingBlock(undefined); setName(''); setError(''); }

  async function saveBlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) { setError('Informe o nome do bloco.'); return; }
    setSaving(true); setError('');
    try {
      if (editingBlock) {
        const updated = await blockService.updateBlock(editingBlock.id, normalizedName);
        setBlocks((current) => current.map((block) => block.id === updated.id ? updated : block));
      } else {
        const created = await blockService.createBlock(normalizedName);
        setBlocks((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
      }
      closeForm();
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setSaving(false); }
  }

  async function deleteBlock(block: Block) {
    if (!window.confirm(`Excluir o bloco "${block.name}"?`)) return;
    setDeletingId(block.id); setError('');
    try {
      await blockService.deleteBlock(block.id);
      setBlocks((current) => current.filter((item) => item.id !== block.id));
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setDeletingId(null); }
  }

  return <section className="panel">
    <div className="sectionTitle">
      <div><p className="eyebrow">Administração</p><h2>Blocos</h2><p>Cadastre e organize os blocos disponíveis para os laboratórios.</p></div>
      <div className="panelActions"><button type="button" className="createLabButton" onClick={openCreate}><Plus size={18} /> Novo bloco</button></div>
    </div>
    {error && editingBlock === undefined ? <p className="formError" role="alert">{error}</p> : null}
    {loading ? <p className="emptyState">Carregando blocos...</p> : null}
    {!loading ? <div className="blocksList">
      {blocks.map((block) => <article className="blockRow" key={block.id}>
        <div><strong>{block.name}</strong><span>Identificador: {block.id}</span></div>
        <div className="blockActions"><button type="button" className="editButton" onClick={() => openEdit(block)}><Pencil size={16} /> Editar</button><button type="button" className="deleteButton" onClick={() => deleteBlock(block)} disabled={deletingId === block.id}>{deletingId === block.id ? 'Excluindo...' : <><Trash2 size={16} /> Excluir</>}</button></div>
      </article>)}
      {!blocks.length ? <p className="emptyState">Nenhum bloco cadastrado.</p> : null}
    </div> : null}
    {editingBlock !== undefined ? <div className="modalBackdrop" role="presentation" onMouseDown={closeForm}>
      <form className="labForm" onSubmit={saveBlock} onMouseDown={(event) => event.stopPropagation()}>
        <div className="formHeading"><div><p className="eyebrow">{editingBlock ? 'Editar bloco' : 'Novo bloco'}</p><h3>{editingBlock ? 'Editar bloco' : 'Cadastrar bloco'}</h3><p>Use um nome claro para facilitar a seleção no cadastro de laboratórios.</p></div><button type="button" className="closeButton" onClick={closeForm} aria-label="Fechar formulário"><X size={20} /></button></div>
        <div className="formGrid"><label>Nome do bloco<input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Bloco A" maxLength={255} required /></label></div>
        {error ? <p className="formError" role="alert">{error}</p> : null}
        <div className="formActions"><button type="button" className="secondaryButton" onClick={closeForm}>Cancelar</button><button type="submit" className="submitButton" disabled={saving}>{saving ? 'Salvando...' : editingBlock ? 'Salvar alterações' : 'Cadastrar bloco'}</button></div>
      </form>
    </div> : null}
  </section>;
}
