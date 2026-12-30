import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Fuel,
  Loader2,
  Navigation,
  Plus,
  Route,
  Sparkles,
  Truck,
  Users,
  Zap,
} from 'lucide-react';
import api from '../api/client';
import Navbar from '../components/Navbar';
import FleetMap from '../components/FleetMap';
import AddShipmentModal from '../components/AddShipmentModal';
import { RiskBadge, ShipmentStatusBadge } from '../components/StatusBadge';

const SCENARIOS = [
  {
    type: 'Heavy Traffic Congestion',
    label: 'Heavy Traffic Congestion',
    desc: 'I-80 / SoMa gridlock adding ~25m delay.',
    accent: 'border-amber-500/30 bg-amber-500/10 hover:border-amber-400/60',
    iconClass: 'text-amber-500 dark:text-amber-400',
    icon: AlertTriangle,
    details:
      'Severe gridlock reported across Market St and SoMa corridor due to multi-vehicle collision. Re-sequence stops to bypass downtown bottlenecks.',
  },
  {
    type: 'Vehicle Breakdown',
    label: 'Vehicle Breakdown',
    desc: 'Primary van offline; reassign urgent cargo.',
    accent: 'border-rose-500/30 bg-rose-500/10 hover:border-rose-400/60',
    iconClass: 'text-rose-500 dark:text-rose-400',
    icon: Truck,
    details:
      'Driver Devon K. reported an alternator failure near SoMa Tech Hub B4. Reassign delayed high-value cargo to backup unit immediately.',
  },
  {
    type: 'Urgent Medical SLA Surge',
    label: 'Urgent Medical SLA Surge',
    desc: 'Prioritize clinic & cold-chain windows.',
    accent: 'border-emerald-500/30 bg-emerald-500/10 hover:border-emerald-400/60',
    iconClass: 'text-emerald-500 dark:text-emerald-400',
    icon: Zap,
    details:
      'Hospital requested expedited delivery for SHP-201 Medical Supply Kit within 15 minutes. Prioritize cold-chain and medical SLA stops.',
  },
];

export default function DashboardPage() {
  const [shipments, setShipments] = useState([]);
  const [historyRuns, setHistoryRuns] = useState([]);
  const [loadingShipments, setLoadingShipments] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [scenarioType, setScenarioType] = useState(SCENARIOS[0].type);
  const [incidentDetails, setIncidentDetails] = useState(SCENARIOS[0].details);
  const [selectedIds, setSelectedIds] = useState([]);

  const [optimizing, setOptimizing] = useState(false);
  const [latestRun, setLatestRun] = useState(null);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [shipRes, histRes] = await Promise.all([
        api.get('/shipments'),
        api.get('/optimizer/history'),
      ]);
      const list = shipRes.data.shipments || [];
      setShipments(list);
      const runs = histRes.data.runs || [];
      setHistoryRuns(runs);
      if (runs.length > 0 && !latestRun) {
        setLatestRun(runs[0]);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load fleet data.');
    } finally {
      setLoadingShipments(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kpis = useMemo(() => {
    const active = shipments.filter((s) => s.status !== 'delivered' && s.status !== 'cancelled').length;
    const delayed = shipments.filter((s) => s.status === 'delayed').length;
    const totalTimeSaved = historyRuns.reduce((sum, r) => sum + Number(r.timeSavedMinutes || 0), 0);
    const avgFuelSaved =
      historyRuns.length > 0
        ? (
            historyRuns.reduce((sum, r) => sum + Number(r.fuelSavedPercent || 0), 0) /
            historyRuns.length
          ).toFixed(1)
        : '0.0';
    return { active, delayed, totalTimeSaved, avgFuelSaved };
  }, [shipments, historyRuns]);

  const toggleSelect = (shipmentId) => {
    setSelectedIds((prev) =>
      prev.includes(shipmentId) ? prev.filter((id) => id !== shipmentId) : [...prev, shipmentId]
    );
  };

  const handleStatusChange = async (shipmentId, status) => {
    setError('');
    try {
      const { data } = await api.patch(`/shipments/${shipmentId}`, { status });
      setShipments((prev) => prev.map((s) => (s.shipmentId === shipmentId ? data : s)));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update shipment status.');
    }
  };

  const handleRunOptimizer = async () => {
    setError('');
    setOptimizing(true);
    try {
      const { data } = await api.post('/optimizer/run', {
        scenarioType,
        shipmentIds: selectedIds.length > 0 ? selectedIds : undefined,
        incidentDetails,
      });
      setLatestRun(data);
      setHistoryRuns((prev) => [data, ...prev]);
      const shipRes = await api.get('/shipments');
      setShipments(shipRes.data.shipments || []);
    } catch (err) {
      setError(err.response?.data?.error || 'AI Route Optimizer failed. Please try again.');
    } finally {
      setOptimizing(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="ai-grid-overlay pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="ai-ambient-glows pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10">
        <Navbar />

        <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
          {/* Top KPI Bar */}
          <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Active Shipments</span>
                <Truck className="h-4 w-4 text-sky-500" />
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                {kpis.active}
              </div>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Delayed / At-Risk</span>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-amber-600 dark:text-amber-300">
                {kpis.delayed}
              </div>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Total Minutes Saved</span>
                <Clock className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-300">
                {kpis.totalTimeSaved}m
              </div>
            </div>

            <div className="card-surface p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Fuel Saved %</span>
                <Fuel className="h-4 w-4 text-cyan-500" />
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-cyan-600 dark:text-cyan-300">
                {kpis.avgFuelSaved}%
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* 3-Panel Hackathon Command Center */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* LEFT PANEL: Live Shipment Queue */}
            <section className="card-surface flex flex-col overflow-hidden xl:col-span-3">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3.5 dark:border-slate-800/80">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Live Shipment Queue
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedIds.length > 0
                      ? `${selectedIds.length} selected for optimization`
                      : 'All active stops included'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="btn-primary px-2.5 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              <div className="max-h-[580px] flex-1 space-y-2.5 overflow-y-auto p-3.5">
                {loadingShipments ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-cyan-500" />
                    Loading fleet...
                  </div>
                ) : shipments.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    No shipments yet. Click <strong>Add</strong> or run <code className="font-mono">npm run seed</code>.
                  </div>
                ) : (
                  shipments.map((s) => {
                    const checked = selectedIds.includes(s.shipmentId);
                    return (
                      <div
                        key={s.shipmentId}
                        className={`rounded-xl border p-3 transition ${
                          checked
                            ? 'border-cyan-500/60 bg-cyan-500/[0.06] dark:bg-cyan-500/10'
                            : 'border-slate-200/80 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-950/60 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelect(s.shipmentId)}
                              className="h-3.5 w-3.5 rounded border-slate-400 text-cyan-500 focus:ring-cyan-400"
                            />
                            <span className="font-mono text-xs font-bold text-cyan-600 dark:text-cyan-300">
                              {s.shipmentId}
                            </span>
                          </label>
                          <ShipmentStatusBadge status={s.status} />
                        </div>

                        <div className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {s.cargoName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.destination}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px] dark:border-slate-800/70">
                          <span className="truncate text-slate-600 dark:text-slate-400">
                            {s.driverName} • <strong className="font-mono">SLA {s.slaMinutes}m</strong>
                          </span>
                          <select
                            aria-label={`Update status for ${s.shipmentId}`}
                            value={s.status}
                            onChange={(e) => handleStatusChange(s.shipmentId, e.target.value)}
                            className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <option value="in_transit">In Transit</option>
                            <option value="delayed">Delayed</option>
                            <option value="rerouted">Rerouted</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* CENTER PANEL: Interactive Leaflet Map */}
            <section className="card-surface flex flex-col overflow-hidden xl:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3.5 dark:border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Navigation className="h-4 w-4 text-emerald-500" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Live Fleet Map
                  </h2>
                </div>
                {latestRun?.optimizedOrder?.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/30 dark:text-emerald-300">
                    <Route className="h-3 w-3" />
                    AI Route Active
                  </span>
                )}
              </div>
              <div className="min-h-[480px] flex-1 p-3">
                <FleetMap
                  shipments={shipments}
                  optimizedOrder={latestRun?.optimizedOrder || []}
                />
              </div>
            </section>

            {/* RIGHT PANEL: Simulation Scenarios & AI Reasoning Trace */}
            <section className="card-surface flex flex-col overflow-hidden xl:col-span-4">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3.5 dark:border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-500 dark:text-cyan-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    AI Route Optimizer
                  </h2>
                </div>
                <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:text-cyan-300">
                  gemini-2.5-flash
                </span>
              </div>

              <div className="max-h-[580px] flex-1 space-y-4 overflow-y-auto p-4">
                {/* 3 One-Click Simulation Scenarios */}
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Simulation Scenarios
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {SCENARIOS.map((sc) => {
                      const Icon = sc.icon;
                      const active = scenarioType === sc.type;
                      return (
                        <button
                          key={sc.type}
                          type="button"
                          onClick={() => {
                            setScenarioType(sc.type);
                            setIncidentDetails(sc.details);
                          }}
                          className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${sc.accent} ${
                            active ? 'ring-2 ring-cyan-500/50' : ''
                          }`}
                        >
                          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${sc.iconClass}`} />
                          <div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              {sc.label}
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-400">
                              {sc.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Incident Context */}
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    Incident Context
                  </label>
                  <textarea
                    rows={2}
                    className="input-field resize-none text-xs"
                    value={incidentDetails}
                    onChange={(e) => setIncidentDetails(e.target.value)}
                    placeholder="Add custom traffic, weather, or breakdown details..."
                  />
                </div>

                <button
                  type="button"
                  disabled={optimizing}
                  onClick={handleRunOptimizer}
                  className="btn-primary w-full py-2.5"
                >
                  {optimizing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {optimizing ? 'Gemini Optimizing Routes...' : 'Run AI Route Optimizer'}
                </button>

                {/* Live AI Output */}
                {latestRun && (
                  <div className="space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-800/80">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {latestRun.scenarioType}
                      </span>
                      <RiskBadge riskLevel={latestRun.riskLevel} />
                    </div>

                    <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/[0.08] p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                        Executive Summary
                      </div>
                      {latestRun.executiveSummary || latestRun.summary}
                    </div>

                    {/* Optimized Stop Sequence */}
                    {latestRun.optimizedOrder?.length > 0 && (
                      <div>
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Optimized Stop Sequence
                        </div>
                        <div className="space-y-1.5">
                          {latestRun.optimizedOrder.map((stop, idx) => (
                            <div
                              key={stop.shipmentId}
                              className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950/70"
                            >
                              <div className="flex items-center gap-2">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-slate-950">
                                  {idx + 1}
                                </span>
                                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                  {stop.shipmentId}
                                </span>
                              </div>
                              <span className="font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
                                ETA {stop.etaMinutes}m
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Driver Reassignments */}
                    {latestRun.reroutedDrivers?.length > 0 && (
                      <div>
                        <div className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          <Users className="h-3 w-3 text-amber-500" />
                          Driver Reassignments
                        </div>
                        <div className="space-y-1.5">
                          {latestRun.reroutedDrivers.map((r, i) => (
                            <div
                              key={`${r.shipmentId}-${i}`}
                              className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-2 text-[11px] text-slate-800 dark:text-amber-100"
                            >
                              <strong className="font-mono">{r.shipmentId}</strong>: {r.fromDriver}{' '}
                              → <strong>{r.toDriver}</strong>
                              <div className="mt-0.5 text-slate-600 dark:text-amber-200/80">
                                {r.reason}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step-by-step Agent Reasoning Trace */}
                    {latestRun.agentSteps?.length > 0 && (
                      <div>
                        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Agent Reasoning Trace
                        </div>
                        <ol className="space-y-2">
                          {latestRun.agentSteps.map((st) => (
                            <li
                              key={st.step}
                              className="flex gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                              <div>
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  Step {st.step}: {st.action}
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                                  {st.detail}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>

      <AddShipmentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(created) => setShipments((prev) => [...prev, created])}
      />
    </div>
  );
}
