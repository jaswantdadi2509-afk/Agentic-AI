import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Layers,
  Loader2,
  Plus,
  Route,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Navbar from '../components/Navbar';
import AgentTrace from '../components/AgentTrace';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge';

export default function HistoryPage() {
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        const { data } = await api.get('/optimizer/history');
        if (active) {
          const list = data.runs || [];
          setRuns(list);
          if (list.length > 0) setExpandedId(list[0].id);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Failed to load dispatch log.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, []);

  const handleReview = async (runId, decision) => {
    setError('');
    setReviewLoading(true);
    try {
      const { data } = await api.patch(`/optimizer/${runId}/review`, { decision });
      setRuns((prev) => prev.map((r) => (r.id === runId ? data : r)));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update dispatcher decision.');
    } finally {
      setReviewLoading(false);
    }
  };

  const stats = useMemo(() => {
    return runs.reduce(
      (acc, r) => {
        acc.total += 1;
        if (r.status === 'AUTO_REROUTED' || r.status === 'DISPATCHER_APPROVED') acc.rerouted += 1;
        if (r.status === 'NEEDS_DISPATCHER_REVIEW') acc.pending += 1;
        if (r.status === 'POLICY_REJECTED' || r.status === 'DISPATCHER_REJECTED') acc.rejected += 1;
        return acc;
      },
      { total: 0, rerouted: 0, pending: 0, rejected: 0 }
    );
  }, [runs]);

  return (
    <div className="relative min-h-screen bg-[#050816]">
      <div className="ai-grid-overlay pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="ai-ambient-glows pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10">
        <Navbar />

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Dispatch Optimization Log
              </h1>
              <p className="mt-1.5 text-sm text-slate-400">
                Every autonomous reroute and dispatcher override persisted in your database, newest first.
              </p>
            </div>
            <Link to="/dashboard" className="btn-primary text-xs">
              <Plus className="h-4 w-4" />
              New Disruption Alert
            </Link>
          </div>

          {!loading && runs.length > 0 && (
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="card-surface p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Total Alerts</span>
                  <Layers className="h-4 w-4 text-cyan-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-white">{stats.total}</div>
              </div>
              <div className="card-surface p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Rerouted</span>
                  <Route className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-emerald-300">
                  {stats.rerouted}
                </div>
              </div>
              <div className="card-surface p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Needs Review</span>
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-amber-300">
                  {stats.pending}
                </div>
              </div>
              <div className="card-surface p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Rejected / Held</span>
                  <XCircle className="h-4 w-4 text-rose-400" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-rose-300">
                  {stats.rejected}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="card-surface flex items-center justify-center gap-3 p-14 text-sm text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
              Loading persisted dispatch log...
            </div>
          ) : runs.length === 0 ? (
            <div className="card-surface flex flex-col items-center justify-center p-14 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-800/60 text-slate-400">
                <History className="h-7 w-7" />
              </div>
              <h2 className="text-base font-semibold text-white">No optimizations recorded yet</h2>
              <p className="mt-1.5 max-w-sm text-sm text-slate-400">
                Run your first disruption alert from the Command Center to see the full routing
                trace and ETA alert saved here.
              </p>
              <Link to="/dashboard" className="btn-primary mt-6">
                Open Command Center
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {runs.map((run) => {
                const isOpen = expandedId === run.id;
                return (
                  <div
                    key={run.id}
                    className={`card-surface overflow-hidden transition duration-200 ${
                      isOpen
                        ? 'border-cyan-500/40 ring-1 ring-cyan-500/15'
                        : 'hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : run.id)}
                      className="flex w-full flex-col gap-3 px-5 py-4 text-left transition hover:bg-slate-800/35 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-cyan-400/25 bg-cyan-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                            {run.shipmentId || 'NO-ID'}
                          </span>
                          <SeverityBadge severity={run.severity} />
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                            <Clock className="h-3 w-3" />
                            {new Date(run.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-1 text-sm font-medium text-slate-100">
                          {run.disruptionText}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <StatusBadge status={run.status} />
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/70 text-slate-400 transition ${
                            isOpen ? 'text-cyan-300' : ''
                          }`}
                        >
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </div>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-800/80 bg-slate-950/40 p-4 sm:p-6">
                        <div className="mb-4 rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 text-xs leading-relaxed text-slate-300">
                          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                            Original Disruption Alert
                          </div>
                          {run.disruptionText}
                        </div>
                        <AgentTrace
                          run={run}
                          isRunning={false}
                          onReview={handleReview}
                          reviewLoading={reviewLoading}
                        />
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
