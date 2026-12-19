import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Download,
  Menu,
  Package,
  RotateCcw,
  Send,
  Target,
  Users,
  X,
} from 'lucide-react';
import { CONFIG } from './core/config';
import { computeScoreboard, exportSqlDump } from './core/metrics';
import { createDemoState } from './core/seeds';
import {
  ActiveTab,
  CareerState,
  Contact,
  CurriculumStatus,
  Deliverable,
  Opportunity,
  OpportunityStage,
  OutboundLead,
  OutboundStage,
  WeeklyLog,
} from './core/types';
import { CrmView } from './components/CrmView';
import { DiplomaView } from './components/DiplomaView';
import { EconomicsView } from './components/EconomicsView';
import { EntregablesView } from './components/EntregablesView';
import { MarcadorView } from './components/MarcadorView';
import { OutboundView } from './components/OutboundView';

const STORAGE_KEY = 'career_os_demo_state_v022';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof Target }> = [
  { id: 'marcador', label: 'Marcador', icon: Target },
  { id: 'crm', label: 'CRM', icon: Users },
  { id: 'diploma', label: 'Diploma', icon: BookOpen },
  { id: 'entregables', label: 'Entregables', icon: Package },
  { id: 'economics', label: 'Unit Economics', icon: BarChart3 },
  { id: 'outbound', label: 'Outbound', icon: Send },
];

function loadInitialState(): CareerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CareerState;
      if (parsed && Array.isArray(parsed.companies) && Array.isArray(parsed.outbound)) {
        // Strip legacy synthetic outbound leads so Outbound stays empty until real data is connected
        const realOutbound = parsed.outbound.filter(
          (l) => !/^demo\d+@example\.com$/i.test(l.uid) && !/^@demo_brand\d+$/i.test(l.username)
        );
        return { ...parsed, outbound: realOutbound };
      }
    }
  } catch {
    // Fallback cleanly to deterministic initial state
  }
  return createDemoState();
}

export default function App() {
  const [state, setState] = useState<CareerState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<ActiveTab>('marcador');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted iframe sessions
    }
  }, [state]);

  const scoreboard = useMemo(() => computeScoreboard(state), [state]);
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const handleReset = () => {
    const fresh = createDemoState();
    setState(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // noop
    }
  };

  const handleExportSql = () => {
    const sql = exportSqlDump(state);
    const blob = new Blob([sql], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'career_os_dump.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLogWeek = (entry: WeeklyLog) => {
    setState((prev) => {
      const rest = prev.weekly_log.filter((w) => w.week_start !== entry.week_start);
      return { ...prev, weekly_log: [...rest, entry] };
    });
  };

  const handleAddContact = (c: Omit<Contact, 'id'>) => {
    setState((prev) => {
      const maxId = prev.contacts.reduce((m, x) => Math.max(m, x.id), 0);
      return { ...prev, contacts: [...prev.contacts, { ...c, id: maxId + 1 }] };
    });
  };

  const handleAddOpportunity = (o: Omit<Opportunity, 'id'>) => {
    setState((prev) => {
      const maxId = prev.opportunities.reduce((m, x) => Math.max(m, x.id), 0);
      return { ...prev, opportunities: [...prev.opportunities, { ...o, id: maxId + 1 }] };
    });
  };

  const handleMoveOpportunity = (id: number, stage: OpportunityStage) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) => (o.id === id ? { ...o, stage } : o)),
    }));
  };

  const handleUpdateCurriculum = (id: number, estado: CurriculumStatus) => {
    setState((prev) => ({
      ...prev,
      curriculum: prev.curriculum.map((u) => (u.id === id ? { ...u, estado } : u)),
    }));
  };

  const handleUpdateDeliverable = (
    id: number,
    patch: Partial<Pick<Deliverable, 'estado' | 'url'>>
  ) => {
    setState((prev) => ({
      ...prev,
      deliverables: prev.deliverables.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  };

  const handleImportLeads = (next: OutboundLead[]) => {
    setState((prev) => ({ ...prev, outbound: next }));
  };

  const handleUpdateLeadStage = (uid: string, stage: OutboundStage) => {
    setState((prev) => ({
      ...prev,
      outbound: prev.outbound.map((l) => (l.uid === uid ? { ...l, stage } : l)),
    }));
  };

  const handleClearLeads = () => {
    setState((prev) => ({ ...prev, outbound: [] }));
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-[#21262d]">
        <div className="text-lg font-bold tracking-tight text-[#e6edf3]">Career OS</div>
        <div className="mt-0.5 text-xs text-[#8b949e]">Nico Coronel · Operación Fichaje</div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#21262d] text-[#e6edf3]'
                  : 'text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#1c2128]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#3fb950]' : 'text-[#8b949e]'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[#21262d] space-y-4">
        <div>
          <div className="text-xs text-[#8b949e]">Días para el objetivo</div>
          <div className="mt-0.5 font-mono text-3xl font-semibold tabular-nums text-[#e6edf3]">
            {scoreboard.dias}
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-[#8b949e]">
            OTE ≥70k · fijo ≥50k · {CONFIG.DEADLINE}
          </div>
        </div>

        <div className="pt-3 border-t border-[#21262d] space-y-2">
          <p className="text-xs text-[#8b949e] leading-relaxed">
            Sandbox con datos sintéticos guardados en tu navegador.
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleExportSql}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-[#0d1117] border border-[#30363d] hover:border-[#3fb950] text-xs font-medium text-[#e6edf3] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export SQL
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-transparent border border-[#30363d] hover:bg-[#1c2128] text-xs font-medium text-[#8b949e] hover:text-[#e6edf3] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset sandbox
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#21262d] bg-[#161b22] sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full bg-[#161b22] border-r border-[#21262d] z-50 overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Cerrar menú"
              className="absolute top-4 right-4 p-1.5 text-[#8b949e] hover:text-[#e6edf3] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-[#0d1117]/95 backdrop-blur border-b border-[#21262d] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="lg:hidden p-1.5 rounded-md border border-[#30363d] text-[#c9d1d9] hover:text-[#e6edf3] shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-[#8b949e] whitespace-nowrap">Career OS</span>
              <span className="text-[#484f58]">/</span>
              <span className="font-medium text-[#e6edf3] truncate">{currentNav.label}</span>
            </div>
          </div>

          <div className="text-xs text-[#8b949e] whitespace-nowrap shrink-0">
            {activeTab === 'outbound'
              ? 'Outbound · lista real (solo lectura)'
              : 'Demo pública · datos sintéticos'}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1280px] w-full mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#e6edf3]">
              {activeTab === 'marcador' ? 'Del atleta al operador' : currentNav.label}
            </h1>
            {activeTab === 'marcador' && (
              <p className="mt-1 text-sm text-[#8b949e]">
                Tracker de crecimiento · CRM de carrera · diploma simulado · unit economics · outbound.
              </p>
            )}
          </div>

          {activeTab === 'marcador' && (
            <MarcadorView state={state} onLogWeek={handleLogWeek} />
          )}
          {activeTab === 'crm' && (
            <CrmView
              state={state}
              onAddContact={handleAddContact}
              onAddOpportunity={handleAddOpportunity}
              onMoveOpportunity={handleMoveOpportunity}
            />
          )}
          {activeTab === 'diploma' && (
            <DiplomaView
              curriculum={state.curriculum}
              onUpdateStatus={handleUpdateCurriculum}
            />
          )}
          {activeTab === 'entregables' && (
            <EntregablesView
              deliverables={state.deliverables}
              onUpdateDeliverable={handleUpdateDeliverable}
            />
          )}
          {activeTab === 'economics' && <EconomicsView />}
          {activeTab === 'outbound' && (
            <OutboundView
              leads={state.outbound}
              onImportLeads={handleImportLeads}
              onUpdateLeadStage={handleUpdateLeadStage}
              onClearLeads={handleClearLeads}
            />
          )}
        </main>
      </div>
    </div>
  );
}
