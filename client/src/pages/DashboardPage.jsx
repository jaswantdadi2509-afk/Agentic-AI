import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Play,
  Route,
  ShieldCheck,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import api from '../api/client';
import Navbar from '../components/Navbar';
import AgentTrace from '../components/AgentTrace';

const DEMO_PRESETS = [
  {
    shipmentId: 'SHP-201',
    label: 'Traffic Gridlock (28m)',
    tag: 'Auto-Reroute',
    icon: Route,
    accentClass:
      'border-emerald-500/25 bg-emerald-500/[0.06] hover:border-emerald-400/50 hover:bg-emerald-500/[0.12]',
    tagClass: 'bg-emerald-500/20 text-emerald-300 ring-emerald-400/30',
    iconClass: 'text-emerald-400',
    text:
      'Driver alert for shipment SHP-201: Major multi-car accident on Interstate 90 blocking two lanes. Projected delay is 28 minutes en route to Downtown Clinic.',
  },
  {
    shipmentId: 'SHP-203',
    label: 'High-Value Cargo Breakdown',
    tag: 'Dispatcher HITL',
    icon: AlertTriangle,
    accentClass:
      'border-amber-500/25 bg-amber-500/[0.06] hover:border-amber-400/50 hover:bg-amber-500/[0.12]',
    tagClass: 'bg-amber-500/20 text-amber-300 ring-amber-400/30',
    iconClass: 'text-amber-400',
    text:
      'Urgent alert for shipment SHP-203 (Precision Servo Array, $1,250): Delivery van experienced an alternator fault near Airport Hub. Estimated delay 75 minutes without backup courier.',
  },
  {
    shipmentId: 'SHP-204',
    label: 'Already Delivered Alert',
    tag: 'Policy Reject',
    icon: XCircle,
    accentClass:
      'border-rose-500/25 bg-rose-500/[0.06] hover:border-rose-400/50 hover:bg-rose-500/[0.12]',
    tagClass: 'bg-rose-500/20 text-rose-300 ring-rose-400/30',
    iconClass: 'text-rose-400',
    text:
      'Road closure reported near Oakridge Rd affecting shipment SHP-204. Expecting a 20 minute delay for Home Office Desk delivery.',
  },
];

const SHIPMENT_STATUS_BADGE = {
  in_transit: 'bg-sky-500/15 text-sky-300 ring-sky-400/25',
  delayed: 'bg-amber-500/15 text-amber-300 ring-amber-400/25',
  rerouted: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25',
  delivered: 'bg-slate-500/20 text-slate-300 ring-slate-400/25',
  cancelled: 'bg-rose-500/15 text-rose-300 ring-rose-400/25',
};

export default function DashboardPage() {
  const [disruptionText, setDisruptionText] = useState('');
  const [activePreset, setActivePreset] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [currentRun, setCurrentRun] = useState(null);
  const [error, setError] = useState('');

  const [shipments, setShipments] = useState([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(true);
  const [shipmentsOpen, setShipmentsOpen] = useState(true);

  const loadShipments = async () => {
    try {
      const { data } = await api.get('/shipments');
      setShipments(data.shipments || []);
    } catch {
      setShipments([]);
    } finally {
      setShipmentsLoading(false);
    }
  };

  useEffect(() => {
    loadShipments();
  }, []);

  const handleRunOptimizer = async (e) => {
    e.preventDefault();
    setError('');
    if (disruptionText.trim().length < 10) {
      setError('Please enter at least 10 characters describing the delivery disruption.');
      return;
    }

    setIsRunning(true);
    setCurrentRun(null);
    try {
      const { data } = await api.post('/optimizer/run', {
        disruptionText: disruptionText.trim(),
      });
      setCurrentRun(data);
      loadShipments();
    } catch (err) {
      const apiErr = err.response?.data;
      if (apiErr?.details?.disruptionText?.[0]) {
        setError(apiErr.details.disruptionText[0]);
      } else {
        setError(apiErr?.error || 'Failed to run RoutePulse AI optimizer.');
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleReview = async (runId, decision) => {
    setError('');
    setReviewLoading(true);
    try {
      const { data } = await api.patch(`/optimizer/${runId}/review`, { decision });
      setCurrentRun(data);
      loadShipments();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit dispatcher decision.');
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050816]">
      <div className="ai-grid-overlay pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div className="ai-ambient-glows pointer-events-none fixed inset-0 z-0" aria-hidden="true" />

      <div className="relative z-10">
        <Navbar />

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold text-cyan-300">
                <Sparkles className="h-3 w-3" />
                Live Logistics Agent • Gemini 2.5 Flash
              </div>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Last-Mile Disruption Command Center
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
                Report traffic jams, breakdowns, or SLA risks to trigger autonomous route
                re-optimization, live shipment updates, and dispatcher HITL approvals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-900/70 px-3.5 py-2 text-slate-300 backdrop-blur-md">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Auto-reroute: <strong className="text-white">≤ $500</strong></span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-900/70 px-3.5 py-2 text-slate-300 backdrop-blur-md">
                <Clock className="h-4 w-4 text-cyan-400" />
                <span>SLA cap: <strong className="text-white">≤ 60 min</strong></span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column */}
            <div className="space-y-6 lg:col-span-5">
              {/* Disruption Composer */}
              <div className="card-surface p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white">
                    Incoming Disruption Alert
                  </h2>
                  <span className="font-mono text-[11px] text-slate-500">
                    {disruptionText.length} chars
                  </span>
                </div>

                {/* Preset Scenarios */}
                <div className="mb-5">
                  <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    One-Click Simulation Scenarios
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {DEMO_PRESETS.map((preset) => {
                      const Icon = preset.icon;
                      const isSelected = activePreset === preset.shipmentId;
                      return (
                        <button
                          key={preset.shipmentId}
                          type="button"
                          onClick={() => {
                            setDisruptionText(preset.text);
                            setActivePreset(preset.shipmentId);
                            setError('');
                          }}
                          className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition duration-200 ${preset.accentClass} ${
                            isSelected ? 'ring-1 ring-cyan-400/50' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-950/70 ring-1 ring-white/10">
                              <Icon className={`h-4 w-4 ${preset.iconClass}`} />
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-white">
                                {preset.label}
                              </div>
                              <div className="font-mono text-[11px] text-slate-400">
                                {preset.shipmentId}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${preset.tagClass}`}
                          >
                            {preset.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form onSubmit={handleRunOptimizer} className="space-y-4">
                  <div>
                    <label htmlFor="disruption" className="sr-only">
                      Disruption Alert Description
                    </label>
                    <textarea
                      id="disruption"
                      rows={5}
                      className="input-field resize-y leading-relaxed"
                      placeholder="Describe the delay, accident, breakdown, or weather disruption (include a shipment ID like SHP-201)..."
                      value={disruptionText}
                      onChange={(e) => {
                        setDisruptionText(e.target.value);
                        setActivePreset(null);
                      }}
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isRunning}
                    className="btn-primary w-full py-3"
                  >
                    {isRunning ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    {isRunning ? 'Optimizing Route...' : 'Run RoutePulse Optimizer'}
                  </button>
                </form>
              </div>

              {/* Live Fleet Shipments Table */}
              <div className="card-surface overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShipmentsOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/25">
                      <Truck className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-sm font-semibold text-white">
                      Active Fleet Shipments
                    </span>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-300">
                      {shipments.length}
                    </span>
                  </div>
                  {shipmentsOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  )}
                </button>

                {shipmentsOpen && (
                  <div className="border-t border-slate-800/80">
                    {shipmentsLoading ? (
                      <div className="flex items-center justify-center gap-2 p-6 text-xs text-slate-400">
                        <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                        Loading fleet shipments...
                      </div>
                    ) : shipments.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No shipments found. Run{' '}
                        <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-cyan-300">
                          npm run seed
                        </code>{' '}
                        inside <code className="font-mono text-slate-300">/server</code>.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-950/60 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">ID</th>
                              <th className="px-4 py-2.5">Cargo / Route</th>
                              <th className="px-4 py-2.5 text-right">Value</th>
                              <th className="px-4 py-2.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {shipments.map((s) => (
                              <tr key={s.shipmentId} className="transition hover:bg-slate-800/35">
                                <td className="px-4 py-3 font-mono font-semibold text-cyan-300">
                                  {s.shipmentId}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-medium text-slate-100">{s.cargoName}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {s.origin} → {s.destination}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-right font-mono font-semibold text-slate-200">
                                  ${s.packageValue}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset ${
                                      SHIPMENT_STATUS_BADGE[s.status] ||
                                      'bg-slate-800 text-slate-300 ring-slate-700'
                                    }`}
                                  >
                                    {s.status.replace('_', ' ')}
                                  </span>
                                  {s.slaMinutes > 0 && (
                                    <div className="mt-1 font-mono text-[10px] text-slate-500">
                                      SLA {s.slaMinutes}m
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-7">
              <AgentTrace
                run={currentRun}
                isRunning={isRunning}
                onReview={handleReview}
                reviewLoading={reviewLoading}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
