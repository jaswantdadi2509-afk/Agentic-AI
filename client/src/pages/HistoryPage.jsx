import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Fuel,
  History,
  Loader2,
  Plus,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Navbar from '../components/Navbar';
import { RiskBadge } from '../components/StatusBadge';

export default function HistoryPage() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data } = await api.get('/optimizer/history');
        if (active) {
          const list = data.runs || [];
          setRuns(list);
          if (list.length > 0) setExpandedId(list[0].id);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Failed to load optimization history.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page-shell">
      <div className="ai-grid-overlay pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="ai-ambient-glows pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10">
        <Navbar />

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Optimization &amp; Disruption History
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Auditable log of past Gemini AI route optimizations and disruption simulations.
              </p>
            </div>
            <Link to="/Dashboard" className="btn-primary text-xs">
              <Plus className="h-4 w-4" />
              New Optimization
            </Link>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="card-surface flex items-center justify-center gap-3 p-14 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-500" />
              Loading optimization history...
            </div>
          ) : runs.length === 0 ? (
            <div className="card-surface flex flex-col items-center justify-center p-14 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200/70 text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                <History className="h-7 w-7" />
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                No optimization runs yet
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Run a simulation scenario on the Dashboard to persist your first AI reasoning trace.
              </p>
              <Link to="/Dashboard" className="btn-primary mt-6">
                Go to Dashboard
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {runs.map((run) => {
                const isOpen = expandedId === run.id;
                return (
                  <div
                    key={run.id}
                    className={`card-surface overflow-hidden transition ${
                      isOpen ? 'ring-1 ring-cyan-500/40' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : run.id)}
                      className="flex w-full flex-col gap-3 px-5 py-4 text-left transition hover:bg-slate-100/70 dark:hover:bg-slate-800/35 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {run.scenarioType}
                          </span>
                          <RiskBadge riskLevel={run.riskLevel} />
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                            <Clock className="h-3 w-3" />
                            {new Date(run.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                          {run.executiveSummary || run.summary}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-4">
                        <div className="flex items-center gap-3 font-mono text-xs font-semibold">
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300">
                            <Clock className="h-3.5 w-3.5" />
                            {run.timeSavedMinutes}m
                          </span>
                          <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-300">
                            <Fuel className="h-3.5 w-3.5" />
                            {run.fuelSavedPercent}%
                          </span>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="space-y-4 border-t border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800/80 dark:bg-slate-950/40">
                        <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/[0.08] p-4 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                          {run.executiveSummary || run.summary}
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          {/* Reasoning Trace */}
                          <div>
                            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              AI Reasoning Trace
                            </h3>
                            <ol className="space-y-2">
                              {(run.agentSteps || []).map((st) => (
                                <li
                                  key={st.step}
                                  className="flex gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900/70"
                                >
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                  <div>
                                    <div className="font-semibold text-slate-900 dark:text-white">
                                      Step {st.step}: {st.action}
                                    </div>
                                    <div className="mt-0.5 text-slate-600 dark:text-slate-400">
                                      {st.detail}
                                    </div>
                                  </div>
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Optimized Stops & Driver Reassignments */}
                          <div className="space-y-4">
                            <div>
                              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                Optimized Stop Order
                              </h3>
                              <div className="space-y-1.5">
                                {(run.optimizedOrder || []).map((stop, idx) => (
                                  <div
                                    key={`${stop.shipmentId}-${idx}`}
                                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/70"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-slate-950">
                                        {idx + 1}
                                      </span>
                                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                        {stop.shipmentId}
                                      </span>
                                    </div>
                                    <span className="font-mono text-emerald-600 dark:text-emerald-300">
                                      ETA {stop.etaMinutes}m
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {(run.reroutedDrivers || []).length > 0 && (
                              <div>
                                <h3 className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                  <Users className="h-3 w-3 text-amber-500" />
                                  Driver Reassignments
                                </h3>
                                <div className="space-y-1.5">
                                  {run.reroutedDrivers.map((r, i) => (
                                    <div
                                      key={`${r.shipmentId}-${i}`}
                                      className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-2.5 text-xs text-slate-800 dark:text-amber-100"
                                    >
                                      <strong className="font-mono">{r.shipmentId}</strong>:{' '}
                                      {r.fromDriver} → <strong>{r.toDriver}</strong>
                                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-amber-200/80">
                                        {r.reason}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
