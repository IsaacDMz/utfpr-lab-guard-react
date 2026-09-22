import { Activity } from 'lucide-react';
import type { HistoryEntry } from '@core';

interface HistoryPanelProps { history: HistoryEntry[]; }

function formatHistoryTime(time: string) {
  const date = new Date(time);
  return Number.isNaN(date.getTime()) ? time : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

export function HistoryPanel({ history }: HistoryPanelProps) {
  return (
    <section className="panel">
      <div className="sectionTitle"><div><p className="eyebrow">Auditoria</p><h2>Histórico de Ações</h2><p>Registro das operações realizadas pelos usuários no firewall.</p></div></div>
      {history.map((entry, index) => (
        <div className="history" key={`${entry.user}-${entry.lab}-${index}`}>
          <div className="historyIcon"><Activity size={18} /></div>
          <div><strong>{entry.action}</strong><span>{entry.lab} · {entry.user}</span></div>
          <em>{formatHistoryTime(entry.time)}</em>
        </div>
      ))}
    </section>
  );
}
