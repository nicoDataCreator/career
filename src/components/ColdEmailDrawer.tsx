import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Loader2, Sparkles, X } from 'lucide-react';
import { OutboundLead } from '../core/types';
import { readApiJson } from '../lib/http';

type ProviderChoice = 'auto' | 'gemini' | 'openrouter';

interface ColdEmailResponse {
  providerUsed: 'gemini' | 'openrouter';
  modelUsed: string;
  research: string;
  expansionPotential: string;
  subject: string;
  body: string;
  sources: Array<{ url: string; title?: string }>;
  warning?: string;
}

interface ProviderStatus {
  geminiConfigured: boolean;
  openrouterConfigured: boolean;
}

interface ColdEmailDrawerProps {
  lead: OutboundLead | null;
  onClose: () => void;
}

const DEFAULT_INSTRUCTIONS =
  'Enfócate en cómo optimizar fulfillment, tiempos de entrega y expansión internacional (ES/IT/EU) sin añadir fricción operativa. Evita sonar a venta agresiva: abre con una observación específica de la marca y cierra con una pregunta breve.';

const INSTRUCTIONS_KEY = 'career_os_cold_email_instructions_v1';

export function ColdEmailDrawer({ lead, onClose }: ColdEmailDrawerProps) {
  const [provider, setProvider] = useState<ProviderChoice>('auto');
  const [language, setLanguage] = useState('Español');
  const [tone, setTone] = useState('Directo y consultivo');
  const [instructions, setInstructions] = useState(() => {
    try {
      return window.localStorage.getItem(INSTRUCTIONS_KEY) || DEFAULT_INSTRUCTIONS;
    } catch {
      return DEFAULT_INSTRUCTIONS;
    }
  });
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ColdEmailResponse | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [copiedField, setCopiedField] = useState<'subject' | 'body' | 'all' | null>(null);

  useEffect(() => {
    if (!lead) return;
    setError(null);
    setResult(null);
    setSubject('');
    setBody('');
    setCopiedField(null);

    fetch('/api/config/providers')
      .then((r) => (r.ok ? readApiJson<ProviderStatus>(r, '') : null))
      .then((data) => {
        if (data) setProviderStatus(data);
      })
      .catch(() => {
        setProviderStatus(null);
      });
  }, [lead]);

  useEffect(() => {
    try {
      window.localStorage.setItem(INSTRUCTIONS_KEY, instructions);
    } catch {
      // ignore storage errors
    }
  }, [instructions]);

  if (!lead) return null;

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/outbound/research-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead: {
            company: lead.company,
            contact: lead.contact,
            role: lead.role,
            username: lead.username,
            followers: lead.followers,
            sector: lead.sector,
            arr: lead.arr,
            country: lead.country,
            link: lead.link,
            notes: lead.notes,
          },
          provider,
          language,
          tone,
          instructions,
        }),
      });

      const data = await readApiJson<ColdEmailResponse & { error?: string }>(
        res,
        `Error al generar el email (HTTP ${res.status}).`
      );

      if (!res.ok || data.error) {
        throw new Error(data.error || `Error al generar el email (HTTP ${res.status}).`);
      }

      setResult(data);
      setSubject(data.subject);
      setBody(data.body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el email.');
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text: string, field: 'subject' | 'body' | 'all') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setError('No se pudo copiar al portapapeles.');
    }
  };

  const safeLeadLink = lead.link && /^https?:\/\//i.test(lead.link) ? lead.link : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />
      <aside className="relative z-10 w-full max-w-2xl h-full bg-[#0d1117] border-l border-[#30363d] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#21262d] bg-[#161b22] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#e6edf3] truncate">
              Email en frío · {lead.company || lead.contact || lead.username}
            </h2>
            <p className="mt-0.5 text-xs text-[#8b949e] truncate">
              {[
                lead.contact,
                lead.username,
                lead.sector,
                lead.followers !== null ? `${lead.followers.toLocaleString('es-ES')} followers` : null,
                lead.arr !== null ? `ARR €${Math.round(lead.arr).toLocaleString('es-ES')}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {safeLeadLink && (
              <a
                href={safeLeadLink}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-md border border-[#30363d] text-[#8b949e] hover:text-[#3fb950] transition-colors"
                aria-label="Abrir perfil del lead"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel"
              className="p-1.5 rounded-md border border-[#30363d] text-[#8b949e] hover:text-[#e6edf3] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs text-[#8b949e]">
              <span>Motor IA (free tier)</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as ProviderChoice)}
                className="w-full rounded-md bg-[#161b22] border border-[#30363d] px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
              >
                <option value="auto">Auto (Gemini → OpenRouter)</option>
                <option value="gemini">Gemini (free + búsqueda web)</option>
                <option value="openrouter">OpenRouter (modelos :free)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs text-[#8b949e]">
              <span>Idioma</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-md bg-[#161b22] border border-[#30363d] px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
              >
                <option value="Español">Español</option>
                <option value="Inglés">Inglés</option>
                <option value="Italiano">Italiano</option>
              </select>
            </label>
            <label className="space-y-1 text-xs text-[#8b949e]">
              <span>Tono</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full rounded-md bg-[#161b22] border border-[#30363d] px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
              >
                <option value="Directo y consultivo">Directo y consultivo</option>
                <option value="Cercano y natural">Cercano y natural</option>
                <option value="Ejecutivo breve">Ejecutivo breve</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs text-[#8b949e]">
            <span>Instrucciones para la IA (research + ángulo comercial)</span>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full rounded-md bg-[#161b22] border border-[#30363d] px-3 py-2 text-xs leading-relaxed text-[#e6edf3] placeholder:text-[#6e7681] focus:outline-none focus:border-[#3fb950]"
            />
          </label>

          {providerStatus && (
            <div className="text-xs text-[#8b949e]">
              Proveedores detectados:{' '}
              <span className={providerStatus.geminiConfigured ? 'text-[#3fb950]' : 'text-[#8b949e]'}>
                Gemini {providerStatus.geminiConfigured ? 'listo' : 'sin clave'}
              </span>
              {' · '}
              <span
                className={
                  providerStatus.openrouterConfigured ? 'text-[#3fb950]' : 'text-[#8b949e]'
                }
              >
                OpenRouter {providerStatus.openrouterConfigured ? 'listo' : 'sin clave opcional'}
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#3fb950] hover:bg-[#2ea043] disabled:opacity-60 text-[#0d1117] text-sm font-semibold transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Investigando empresa y redactando...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Investigar y redactar email en frío
              </>
            )}
          </button>

          {error && (
            <div className="rounded-md border border-[#f85149]/50 bg-[#f85149]/10 px-4 py-3 text-xs text-[#ffa198] leading-relaxed">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-4 pt-2 border-t border-[#21262d]">
              <div className="flex items-center justify-between gap-2 text-xs text-[#8b949e]">
                <span>
                  Generado con{' '}
                  <span className="font-mono text-[#e6edf3]">
                    {result.providerUsed === 'gemini' ? 'Gemini' : 'OpenRouter'} · {result.modelUsed}
                  </span>
                </span>
                {result.warning && <span className="text-[#d29922]">{result.warning}</span>}
              </div>

              {/* Research */}
              <div className="rounded-lg bg-[#161b22] border border-[#30363d] p-4 space-y-2">
                <div className="text-xs font-medium text-[#e6edf3]">Research de contexto</div>
                <p className="text-xs leading-relaxed text-[#c9d1d9]">{result.research}</p>
                {result.sources.length > 0 && (
                  <div className="pt-2 border-t border-[#21262d] space-y-1">
                    <div className="text-[11px] text-[#8b949e]">Fuentes web</div>
                    <ul className="space-y-1">
                      {result.sources.slice(0, 5).map((src) => (
                        <li key={src.url} className="truncate">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#58a6ff] hover:underline"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{src.title || src.url}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Expansion */}
              {result.expansionPotential && (
                <div className="rounded-lg bg-[#161b22] border border-[#30363d] p-4 space-y-1.5">
                  <div className="text-xs font-medium text-[#e6edf3]">
                    Potencial de expansión (followers, sector, ARR)
                  </div>
                  <p className="text-xs leading-relaxed text-[#c9d1d9]">
                    {result.expansionPotential}
                  </p>
                </div>
              )}

              {/* Draft subject */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#e6edf3]">Asunto</label>
                  <button
                    type="button"
                    onClick={() => copyText(subject, 'subject')}
                    className="inline-flex items-center gap-1 text-xs text-[#8b949e] hover:text-[#3fb950] cursor-pointer"
                  >
                    {copiedField === 'subject' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#3fb950]" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-md bg-[#161b22] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                />
              </div>

              {/* Draft body */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#e6edf3]">Cuerpo del email</label>
                  <button
                    type="button"
                    onClick={() => copyText(body, 'body')}
                    className="inline-flex items-center gap-1 text-xs text-[#8b949e] hover:text-[#3fb950] cursor-pointer"
                  >
                    {copiedField === 'body' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#3fb950]" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-md bg-[#161b22] border border-[#30363d] px-3 py-2.5 text-sm leading-relaxed text-[#e6edf3] focus:outline-none focus:border-[#3fb950]"
                />
              </div>

              <button
                type="button"
                onClick={() => copyText(`Asunto: ${subject}\n\n${body}`, 'all')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#161b22] border border-[#30363d] hover:border-[#3fb950] text-xs font-medium text-[#e6edf3] transition-colors cursor-pointer"
              >
                {copiedField === 'all' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3fb950]" /> Email completo copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copiar asunto + cuerpo
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
