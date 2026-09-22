import { type ReactNode } from 'react';
import { Activity, Database, Network, Server, Shield, Terminal, Wifi, WifiOff } from 'lucide-react';
import type { Lab, Metrics } from '@core';
import { LabRow } from './LabRow';

interface DashboardProps { metrics: Metrics; labs: Lab[]; }

function Card({ icon, label, value, helper }: { icon: ReactNode; label: string; value: string | number; helper: string }) {
  return <div className="card"><div className="cardIcon">{icon}</div><span>{label}</span><b>{value}</b><small>{helper}</small></div>;
}

function Step({ icon, text }: { icon: ReactNode; text: string }) {
  return <div className="step"><div>{icon}</div><span>{text}</span></div>;
}

export function Dashboard({ metrics, labs }: DashboardProps) {
  return (
    <>
      <section className="cards">
        <Card icon={<Server />} label="Laboratórios" value={metrics.total} helper="Ambientes cadastrados" />
        <Card icon={<Wifi />} label="Liberados" value={metrics.open} helper="Acesso à Internet ativo" />
        <Card icon={<WifiOff />} label="Bloqueados" value={metrics.blocked} helper="Regras IPTables aplicadas" />
        <Card icon={<Shield />} label="Firewall" value="On-line" helper="Servidor Linux disponível" />
      </section>
      <section className="panel heroPanel">
        <div>
          <p className="eyebrow">Visão geral</p>
          <h2>Gerenciamento centralizado dos laboratórios</h2>
          <p>Protótipo funcional para demonstrar a integração entre aplicação web, backend Node.js, conexão SSH e regras IPTables no firewall Linux.</p>
        </div>
        <div className="liveBox"><Activity size={20} /><strong>Sistema operacional</strong><span>Última sincronização: agora</span></div>
      </section>
      <section className="panel grid2">
        <div>
          <div className="sectionTitle"><div><p className="eyebrow">Monitoramento</p><h2>Status dos laboratórios</h2></div></div>
          {labs.map((lab) => <LabRow key={lab.id} lab={lab} compact />)}
        </div>
        <div className="flow">
          <p className="eyebrow">Integração técnica</p><h2>Fluxo de execução</h2>
          <Step icon={<Database size={18} />} text="Frontend envia a solicitação" />
          <Step icon={<Terminal size={18} />} text="Backend Node.js executa comando SSH" />
          <Step icon={<Shield size={18} />} text="Firewall Linux aplica regra IPTables" />
          <Step icon={<Network size={18} />} text="Sub-rede do laboratório é bloqueada/liberada" />
        </div>
      </section>
    </>
  );
}
