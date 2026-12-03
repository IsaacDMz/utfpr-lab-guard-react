import './AdminPanels.css';
import { IconActionButton } from './IconActionButton';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link2Off, Plus, RefreshCw, X } from 'lucide-react';
import { apiErrorMessage, assignmentService, httpLabRepository, userService, type AssignmentResponse, type AssignmentFilter, type Lab, type SystemUser } from '@core';
import styles from './LabsPanel.module.css';
import confirmationStyles from './AssignmentsPanel.module.css';

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleString('pt-BR');
}

export function AssignmentsPanel() {
  const [assignments, setAssignments] = useState<AssignmentResponse[]>([]);
  const [references, setReferences] = useState<AssignmentResponse[]>([]);
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [teacherId, setTeacherId] = useState('');
  const [labId, setLabId] = useState('');
  const [status, setStatus] = useState<AssignmentFilter['status']>('active');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ teacherId: '', labId: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [assignmentToRemove, setAssignmentToRemove] = useState<AssignmentResponse | null>(null);
  const confirmationRef = useRef<HTMLDialogElement>(null);
  const cancelRemovalRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    const dialog = confirmationRef.current;
    if (assignmentToRemove && dialog && !dialog.open) {
      dialog.showModal();
      cancelRemovalRef.current?.focus();
    } else if (!assignmentToRemove && dialog?.open) {
      dialog.close();
      if (document.activeElement === document.body) headingRef.current?.focus();
    }
  }, [assignmentToRemove]);

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    Promise.all([
      assignmentService.list({ teacherId: teacherId || undefined, labId: labId ? Number(labId) : undefined, status }),
      assignmentService.list({ status: 'all' }),
      userService.listUsers(), httpLabRepository.listLabs(),
    ]).then(([rows, history, nextUsers, nextLabs]) => {
      if (!active) return;
      setAssignments(rows); setReferences(history); setUsers(nextUsers); setLabs(nextLabs);
    }).catch((requestError: unknown) => { if (active) setError(apiErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [teacherId, labId, status, revision, showForm]);

  const eligibleTeachers = users.filter((user) => user.role === 'PROFESSOR' && user.isActive === true);
  // Include references preserved by the API even after a user or lab has been deleted.
  const teacherOptions = new Map(references.map((row) => [row.teacher.id, row.teacher.username]));
  users.filter((user) => user.role === 'PROFESSOR').forEach((user) => teacherOptions.set(user.id, user.username));
  const labOptions = new Map(references.map((row) => [String(row.lab.id), row.lab.name]));
  labs.forEach((lab) => labOptions.set(String(lab.id), lab.name));

  function closeForm() { if (!busy.current) { setShowForm(false); setFormError(''); } }

  async function createAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const numericLabId = Number(form.labId);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(form.teacherId) || !eligibleTeachers.some((teacher) => teacher.id === form.teacherId)) {
      setFormError('Selecione um professor ativo válido.'); return;
    }
    if (!Number.isInteger(numericLabId) || numericLabId <= 0 || numericLabId > 2147483647 || !labs.some((lab) => lab.id === numericLabId)) {
      setFormError('Selecione um laboratório válido.'); return;
    }
    busy.current = true; setSaving(true); setFormError(''); setNotice('');
    try {
      await assignmentService.create({ labId: numericLabId, teacherId: form.teacherId });
      setShowForm(false); setRevision((value) => value + 1);
      setNotice('Professor vinculado ao laboratório com sucesso.');
    } catch (requestError) { setFormError(apiErrorMessage(requestError)); }
    finally { busy.current = false; setSaving(false); }
  }

  async function removeAssignment(assignment: AssignmentResponse) {
    if (busy.current) return;
    busy.current = true; setRemovingId(assignment.id); setError(''); setNotice('');
    try {
      await assignmentService.remove(assignment.id);
      confirmationRef.current?.close();
      // The removed row may disappear on refresh; restore focus to a stable heading.
      headingRef.current?.focus();
      setRevision((value) => value + 1); setNotice('Vínculo removido com sucesso.');
    } catch (requestError) { setError(apiErrorMessage(requestError)); }
    finally { busy.current = false; setRemovingId(null); setAssignmentToRemove(null); }
  }

  function closeConfirmation() { if (!busy.current) setAssignmentToRemove(null); }

  return <section className="panel adminPanel">
    <div className="sectionTitle">
      <div><p className="eyebrow">Administração</p><h2 ref={headingRef} tabIndex={-1}>Professores por Laboratório</h2><p>Gerencie os vínculos e consulte as vinculações e remoções anteriores.</p></div>
      <button type="button" className="createLabButton" disabled={saving || !!removingId} onClick={() => { setForm({ teacherId: '', labId: '' }); setFormError(''); setShowForm(true); }}><Plus size={18} /> Vincular professor</button>
    </div>
    <div className={styles.blockFilter}>
      <div className={styles.filterField}><label htmlFor="assignment-teacher">Professor</label>
      <select id="assignment-teacher" value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="">Todos os professores</option>{Array.from(teacherOptions, ([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
      <div className={styles.filterField}><label htmlFor="assignment-lab">Laboratório</label>
      <select id="assignment-lab" value={labId} onChange={(event) => setLabId(event.target.value)}><option value="">Todos os laboratórios</option>{Array.from(labOptions, ([id, name]) => <option key={id} value={id}>{name}</option>)}</select></div>
      <div className={styles.filterField}><label htmlFor="assignment-status">Situação</label>
      <select id="assignment-status" value={status} onChange={(event) => setStatus(event.target.value as AssignmentFilter['status'])}><option value="active">Ativos</option><option value="removed">Removidos</option><option value="all">Todos</option></select></div>
      <button type="button" className={`secondaryButton ${styles.refreshFirewall}`} disabled={loading} onClick={() => setRevision((value) => value + 1)}><RefreshCw size={16} aria-hidden="true" /> Atualizar</button>
    </div>
    {notice ? <p className="formNotice" role="status">{notice}</p> : null}
    {error ? <p className="formError" role="alert">{error}</p> : null}
    <div className="assignmentTable" aria-busy={loading} tabIndex={0} role="region" aria-label="Vínculos entre professores e laboratórios">
      {loading ? <p className="emptyState" role="status">Carregando vínculos...</p> : !error && assignments.length ? <table>
        <caption className="fieldHelp">Os nomes correspondem aos registros atuais. A situação indica a remoção do vínculo.</caption>
        <thead><tr><th scope="col">Professor</th><th scope="col">Laboratório</th><th scope="col">{status === 'active' ? 'Vinculado em' : 'Vinculação'}</th>{status === 'active' ? <th scope="col">Vinculado por</th> : null}<th scope="col">Situação</th>{status !== 'active' ? <th scope="col">Remoção</th> : null}<th scope="col" className="assignmentActionsHeading">Ações</th></tr></thead>
        <tbody>{assignments.map((assignment) => <tr key={assignment.id}>
          <td className="assignmentIdentity">{assignment.teacher.username}</td><td>{assignment.lab.name}</td>
          <td><span className="assignmentDate">{formatDate(assignment.assignedAt)}</span>{status !== 'active' ? <span className="assignmentBy">Por: {assignment.assignedBy.username}</span> : null}</td>
          {status === 'active' ? <td>{assignment.assignedBy.username}</td> : null}
          <td><span className={assignment.status === 'active' ? 'status open' : 'status blocked'}>{assignment.status === 'active' ? 'Ativo' : 'Removido'}</span></td>
          {status !== 'active' ? <td>{assignment.status === 'removed' ? <><span className="assignmentDate">{formatDate(assignment.removedAt)}</span><span className="assignmentBy">Por: {assignment.removedBy?.username ?? '—'}</span></> : <span className="assignmentBy">—</span>}</td> : null}
          <td className="assignmentActions">{assignment.status === 'active' ? <IconActionButton icon={Link2Off} label="Remover vínculo" title={`Remover vínculo de ${assignment.teacher.username} com ${assignment.lab.name}`} variant="danger" disabled={!!removingId || saving} loading={removingId === assignment.id} onClick={() => { if (!busy.current) setAssignmentToRemove(assignment); }} /> : <span className="assignmentBy">—</span>}</td>
        </tr>)}</tbody>
      </table> : null}
      {!loading && !error && !assignments.length ? <div className="assignmentEmpty" role="status"><span className="assignmentEmptyIcon"><Link2Off size={24} aria-hidden="true" /></span><strong>{status === 'active' ? 'Nenhum vínculo ativo encontrado.' : status === 'removed' ? 'Nenhum vínculo removido encontrado.' : 'Nenhum vínculo encontrado.'}</strong><p>Revise os filtros selecionados para consultar outros vínculos.</p></div> : null}
    </div>
    <dialog ref={confirmationRef} className={`labForm ${confirmationStyles.confirmation}`} aria-labelledby="remove-assignment-title" aria-describedby="remove-assignment-description" aria-busy={!!removingId}
      onCancel={(event) => { event.preventDefault(); closeConfirmation(); }}
      onClick={(event) => { if (event.target === event.currentTarget) closeConfirmation(); }}>
      <div onClick={(event) => event.stopPropagation()}>
        <div className="formHeading">
          <div><h3 id="remove-assignment-title">Remover vínculo</h3><p id="remove-assignment-description">Tem certeza de que deseja remover o vínculo deste professor com o laboratório?</p></div>
          <button type="button" className="closeButton" disabled={!!removingId} onClick={closeConfirmation} aria-label="Fechar confirmação"><X size={20} aria-hidden="true" /></button>
        </div>
        <div className="formActions">
          <button ref={cancelRemovalRef} autoFocus type="button" className="secondaryButton" disabled={!!removingId} onClick={closeConfirmation}>Cancelar</button>
          <button type="button" className={`deleteButton ${confirmationStyles.removeButton}`} disabled={!!removingId} onClick={() => { if (assignmentToRemove) void removeAssignment(assignmentToRemove); }}>{removingId ? 'Removendo...' : 'Remover vínculo'}</button>
        </div>
      </div>
    </dialog>
    {showForm ? <div className="modalBackdrop" role="presentation" onMouseDown={closeForm}>
      <form className="labForm" role="dialog" aria-modal="true" aria-labelledby="assignment-title" onSubmit={createAssignment} onMouseDown={(event) => event.stopPropagation()}>
        <div className="formHeading"><div><p className="eyebrow">Administração</p><h3 id="assignment-title">Vincular professor</h3></div><button type="button" className="closeButton" disabled={saving} onClick={closeForm} aria-label="Fechar formulário"><X size={20} /></button></div>
        <div className="formGrid">
          <label>Professor<select autoFocus required value={form.teacherId} disabled={loading || saving} onChange={(event) => setForm({ ...form, teacherId: event.target.value })}><option value="">Selecione um professor</option>{eligibleTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.username} — {teacher.email}</option>)}</select></label>
          <label>Laboratório<select required value={form.labId} disabled={loading || saving} onChange={(event) => setForm({ ...form, labId: event.target.value })}><option value="">Selecione um laboratório</option>{labs.map((lab) => <option key={lab.id} value={lab.id}>{lab.name} — {lab.block?.name ?? 'Sem bloco'}</option>)}</select></label>
        </div>
        {loading ? <p className="emptyState" role="status">Carregando opções...</p> : null}
        {!loading && !eligibleTeachers.length ? <p className="emptyState">Nenhum professor ativo disponível.</p> : null}
        {!loading && !labs.length ? <p className="emptyState">Nenhum laboratório disponível.</p> : null}
        {formError || error ? <p className="formError" role="alert">{formError || error}</p> : null}
        <div className="formActions"><button type="button" className="secondaryButton" disabled={saving} onClick={closeForm}>Cancelar</button><button type="submit" className="submitButton" disabled={saving || loading || !!error || !eligibleTeachers.length || !labs.length}>{saving ? 'Vinculando...' : 'Vincular professor'}</button></div>
      </form>
    </div> : null}
  </section>;
}
