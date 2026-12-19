import { useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { OPP_STAGES, todayISO } from '../core/config';
import { CareerState, Contact, Opportunity, OpportunityStage } from '../core/types';

interface CrmViewProps {
  state: CareerState;
  onAddContact: (c: Omit<Contact, 'id'>) => void;
  onAddOpportunity: (o: Omit<Opportunity, 'id'>) => void;
  onMoveOpportunity: (id: number, stage: OpportunityStage) => void;
}

export function CrmView({
  state,
  onAddContact,
  onAddOpportunity,
  onMoveOpportunity,
}: CrmViewProps) {
  const [subTab, setSubTab] = useState<'contactos' | 'empresas' | 'pipeline'>('contactos');
  const [selectedTiers, setSelectedTiers] = useState<number[]>([0, 1, 2, 3]);
  const [showContactForm, setShowContactForm] = useState(false);
  const [showOppForm, setShowOppForm] = useState(false);

  const companyNames = [...state.companies].map((c) => c.name).sort();
  const today = todayISO();

  // Contact form state
  const [ctName, setCtName] = useState('');
  const [ctCompany, setCtCompany] = useState(companyNames[0] ?? '');
  const [ctRole, setCtRole] = useState('');
  const [ctCountry, setCtCountry] = useState('ES');
  const [ctStrength, setCtStrength] = useState(2);
  const [ctChannel, setCtChannel] = useState('LinkedIn');
  const [ctAction, setCtAction] = useState('');
  const [ctDate, setCtDate] = useState(today);
  const [ctError, setCtError] = useState('');

  // Opportunity form state
  const [opCompany, setOpCompany] = useState(companyNames[0] ?? '');
  const [opRole, setOpRole] = useState('');
  const [opStage, setOpStage] = useState<OpportunityStage>('identificado');
  const [opFixed, setOpFixed] = useState(50000);
  const [opOteMin, setOpOteMin] = useState(60000);
  const [opOteMax, setOpOteMax] = useState(80000);
  const [opNext, setOpNext] = useState('');
  const [opDate, setOpDate] = useState(today);

  const sortedContacts = [...state.contacts].sort((a, b) =>
    a.next_date.localeCompare(b.next_date)
  );
  const filteredCompanies = [...state.companies]
    .filter((c) => selectedTiers.includes(c.tier))
    .sort((a, b) => a.tier - b.tier || b.fit - a.fit);

  const toggleTier = (tier: number) => {
    setSelectedTiers((prev) =>
      prev.includes(tier) ? prev.filter((t) => t !== tier) : [...prev, tier].sort()
    );
  };

  const handleAddContact = (e: FormEvent) => {
    e.preventDefault();
    if (!ctName.trim()) {
      setCtError('Nombre obligatorio.');
      return;
    }
    setCtError('');
    onAddContact({
      name: ctName.trim(),
      company: ctCompany || companyNames[0] || '',
      role: ctRole.trim(),
      country: ctCountry,
      strength: ctStrength,
      channel: ctChannel,
      next_action: ctAction.trim(),
      next_date: ctDate,
    });
    setCtName('');
    setCtRole('');
    setCtAction('');
    setShowContactForm(false);
  };

  const handleAddOpp = (e: FormEvent) => {
    e.preventDefault();
    onAddOpportunity({
      company: opCompany || companyNames[0] || '',
      role: opRole.trim() || 'Rol por definir',
      stage: opStage,
      ote_min: Number(opOteMin) || 0,
      ote_max: Number(opOteMax) || 0,
      fixed: Number(opFixed) || 0,
      next_step: opNext.trim(),
      next_date: opDate,
      notes: '',
    });
    setOpRole('');
    setOpNext('');
    setShowOppForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#161b22] border border-[#30363d]">
        {(
          [
            ['contactos', `Contactos (${state.contacts.length})`],
            ['empresas', `Empresas (${state.companies.length})`],
            ['pipeline', `Pipeline (${state.opportunities.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              subTab === id
                ? 'bg-[#21262d] text-[#e6edf3]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Contactos */}
      {subTab === 'contactos' && (
        <div className="space-y-4">
          <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                    <th className="px-4 py-2.5 font-medium">Nombre</th>
                    <th className="px-4 py-2.5 font-medium">Empresa</th>
                    <th className="px-4 py-2.5 font-medium">Rol</th>
                    <th className="px-4 py-2.5 font-medium">País</th>
                    <th className="px-4 py-2.5 font-medium text-right">Vínculo</th>
                    <th className="px-4 py-2.5 font-medium">Canal</th>
                    <th className="px-4 py-2.5 font-medium">Próxima acción</th>
                    <th className="px-4 py-2.5 font-medium text-right">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {sortedContacts.map((c) => {
                    const overdue = c.next_date <= today;
                    return (
                      <tr key={c.id} className="hover:bg-[#1c2128] transition-colors">
                        <td className="px-4 py-2.5 font-medium text-[#e6edf3] whitespace-nowrap">{c.name}</td>
                        <td className="px-4 py-2.5 text-[#c9d1d9] whitespace-nowrap">{c.company}</td>
                        <td className="px-4 py-2.5 text-[#8b949e] whitespace-nowrap">{c.role}</td>
                        <td className="px-4 py-2.5 font-mono text-xs text-[#8b949e]">{c.country}</td>
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#c9d1d9]">{c.strength}/5</td>
                        <td className="px-4 py-2.5 text-xs text-[#8b949e]">{c.channel}</td>
                        <td className="px-4 py-2.5 text-[#c9d1d9]">{c.next_action}</td>
                        <td
                          className={`px-4 py-2.5 font-mono text-xs tabular-nums text-right whitespace-nowrap ${
                            overdue ? 'text-[#d29922]' : 'text-[#8b949e]'
                          }`}
                        >
                          {c.next_date}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowContactForm((v) => !v)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#1c2128] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 text-sm font-medium text-[#e6edf3]">
                <Plus className="w-4 h-4 text-[#3fb950]" />
                Nuevo contacto
              </span>
              {showContactForm ? (
                <ChevronUp className="w-4 h-4 text-[#8b949e]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8b949e]" />
              )}
            </button>

            {showContactForm && (
              <form onSubmit={handleAddContact} className="px-5 pb-5 pt-3 border-t border-[#21262d] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Nombre</span>
                    <input
                      type="text"
                      value={ctName}
                      onChange={(e) => setCtName(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Empresa</span>
                    <select
                      value={ctCompany}
                      onChange={(e) => setCtCompany(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    >
                      {companyNames.map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Rol</span>
                    <input
                      type="text"
                      value={ctRole}
                      onChange={(e) => setCtRole(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>País</span>
                    <select
                      value={ctCountry}
                      onChange={(e) => setCtCountry(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    >
                      {['ES', 'IT', 'LATAM', 'EU', 'Otro'].map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Fuerza vínculo ({ctStrength}/5)</span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={ctStrength}
                      onChange={(e) => setCtStrength(Number(e.target.value))}
                      className="w-full mt-3"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Canal</span>
                    <select
                      value={ctChannel}
                      onChange={(e) => setCtChannel(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    >
                      {['LinkedIn', 'Email', 'Referido', 'Evento', 'Otro'].map((ch) => (
                        <option key={ch} value={ch}>{ch}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Próxima acción</span>
                    <input
                      type="text"
                      value={ctAction}
                      onChange={(e) => setCtAction(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Fecha próxima acción</span>
                    <input
                      type="date"
                      value={ctDate}
                      onChange={(e) => setCtDate(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#3fb950] hover:bg-[#2ea043] text-[#0d1117] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Añadir contacto
                  </button>
                  {ctError && <span className="text-xs text-[#f85149]">{ctError}</span>}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Empresas */}
      {subTab === 'empresas' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#8b949e] mr-1">Filtrar Tier:</span>
            {[0, 1, 2, 3].map((t) => {
              const active = selectedTiers.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTier(t)}
                  className={`px-3 py-1 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#21262d] border-[#3fb950]/70 text-[#e6edf3]'
                      : 'bg-[#0d1117] border-[#30363d] text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  Tier {t}
                </button>
              );
            })}
          </div>

          <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                    <th className="px-4 py-2.5 font-medium">Empresa</th>
                    <th className="px-4 py-2.5 font-medium text-right">Tier</th>
                    <th className="px-4 py-2.5 font-medium">Categoría</th>
                    <th className="px-4 py-2.5 font-medium">HQ</th>
                    <th className="px-4 py-2.5 font-medium">Presencia ES</th>
                    <th className="px-4 py-2.5 font-medium text-right">Fit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {filteredCompanies.map((c) => (
                    <tr key={c.id} className="hover:bg-[#1c2128] transition-colors">
                      <td className="px-4 py-2.5 font-medium text-[#e6edf3]">{c.name}</td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#8b949e]">{c.tier}</td>
                      <td className="px-4 py-2.5 text-[#c9d1d9]">{c.category}</td>
                      <td className="px-4 py-2.5 text-[#8b949e]">{c.hq}</td>
                      <td className="px-4 py-2.5 text-[#c9d1d9]">{c.es_presence}</td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#3fb950]">{c.fit}/5</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs text-[#8b949e]">
            Tier 0 = Plan B interno · 1 = global · 2 = tech logística EU · 3 = corredor IT. Fit = hipótesis 1–5, validar en scouting.
          </p>
        </div>
      )}

      {/* Pipeline */}
      {subTab === 'pipeline' && (
        <div className="space-y-4">
          {state.opportunities.length > 0 ? (
            <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                      <th className="px-4 py-2.5 font-medium">Empresa</th>
                      <th className="px-4 py-2.5 font-medium">Rol</th>
                      <th className="px-4 py-2.5 font-medium">Fase</th>
                      <th className="px-4 py-2.5 font-medium text-right">Fijo</th>
                      <th className="px-4 py-2.5 font-medium text-right">OTE</th>
                      <th className="px-4 py-2.5 font-medium">Siguiente paso</th>
                      <th className="px-4 py-2.5 font-medium text-right">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {state.opportunities.map((o) => (
                      <tr key={o.id} className="hover:bg-[#1c2128] transition-colors">
                        <td className="px-4 py-2.5 font-medium text-[#e6edf3] whitespace-nowrap">{o.company}</td>
                        <td className="px-4 py-2.5 text-[#c9d1d9] whitespace-nowrap">{o.role}</td>
                        <td className="px-4 py-2">
                          <select
                            value={o.stage}
                            onChange={(e) =>
                              onMoveOpportunity(o.id, e.target.value as OpportunityStage)
                            }
                            aria-label={`Fase de ${o.company}`}
                            className="rounded bg-[#0d1117] border border-[#30363d] px-2 py-1 text-xs font-mono text-[#e6edf3] focus:outline-none focus:border-[#3fb950] cursor-pointer"
                          >
                            {OPP_STAGES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#c9d1d9]">
                          €{o.fixed.toLocaleString('es-ES')}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#8b949e] whitespace-nowrap">
                          €{(o.ote_min / 1000).toFixed(0)}k–{(o.ote_max / 1000).toFixed(0)}k
                        </td>
                        <td className="px-4 py-2.5 text-[#c9d1d9]">{o.next_step}</td>
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#8b949e] whitespace-nowrap">
                          {o.next_date}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="border border-[#30363d] rounded-lg px-4 py-6 bg-[#161b22] text-sm text-[#8b949e]">
              Sin procesos aún — se abren en Q2/Q3.
            </div>
          )}

          <div className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOppForm((v) => !v)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#1c2128] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 text-sm font-medium text-[#e6edf3]">
                <Plus className="w-4 h-4 text-[#3fb950]" />
                Nuevo proceso
              </span>
              {showOppForm ? (
                <ChevronUp className="w-4 h-4 text-[#8b949e]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8b949e]" />
              )}
            </button>

            {showOppForm && (
              <form onSubmit={handleAddOpp} className="px-5 pb-5 pt-3 border-t border-[#21262d] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Empresa</span>
                    <select
                      value={opCompany}
                      onChange={(e) => setOpCompany(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    >
                      {companyNames.map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Rol</span>
                    <input
                      type="text"
                      value={opRole}
                      onChange={(e) => setOpRole(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Fase</span>
                    <select
                      value={opStage}
                      onChange={(e) => setOpStage(e.target.value as OpportunityStage)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    >
                      {OPP_STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Fijo (EUR)</span>
                    <input
                      type="number"
                      step={1000}
                      value={opFixed}
                      onChange={(e) => setOpFixed(Number(e.target.value))}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>OTE mín (EUR)</span>
                    <input
                      type="number"
                      step={1000}
                      value={opOteMin}
                      onChange={(e) => setOpOteMin(Number(e.target.value))}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>OTE máx (EUR)</span>
                    <input
                      type="number"
                      step={1000}
                      value={opOteMax}
                      onChange={(e) => setOpOteMax(Number(e.target.value))}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Siguiente paso</span>
                    <input
                      type="text"
                      value={opNext}
                      onChange={(e) => setOpNext(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#8b949e]">
                    <span>Fecha</span>
                    <input
                      type="date"
                      value={opDate}
                      onChange={(e) => setOpDate(e.target.value)}
                      className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#3fb950] hover:bg-[#2ea043] text-[#0d1117] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Añadir proceso
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
