import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Loader2,
  Mail,
  Navigation,
  Route,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { SeverityBadge, StatusBadge } from './StatusBadge';

const RUNNING_STEPS = [
  {
    step: 1,
    action: 'Parse Disruption Alert',
    detail: 'Extracting disruption type, severity, delay estimate, and shipment ID via Gemini 2.5 Flash...',
  },
  {
    step: 2,
    action: 'Check Fleet & SLA Policy',
    detail: 'Querying live Shipments database and evaluating deterministic value & SLA guardrails...',
  },
  {
    step: 3,
    action: 'Plan Reroute & Notify Customer',
    detail: 'Computing bypass corridor, estimating cost/ETA impact, and drafting customer notification...',
  },
];

export default function AgentTrace({ run, isRunning, onReview, reviewLoading }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!run?.finalMessage) return;
    try {
      await navigator.clipboard.writeText(run.finalMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (isRunning) {
    return (
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/40 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Route Optimization Trace
              </h2>
              <p className="text-xs text-slate-400">
                Running 3-step autonomous logistics workflow...
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-inset ring-cyan-400/30">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            Optimizing
          </span>
        </div>

        <div className="p-6">
          <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-px before:bg-gradient-to-b before:from-cyan-500/70 before:via-slate-700 before:to-slate-800">
            {RUNNING_STEPS.map((s, idx) => (
              <li
                key={s.step}
                className="relative flex gap-4 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4"
              >
                <div
                  className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                    idx === 0
                      ? 'bg-cyan-500/20 text-cyan-300 ring-cyan-400/40'
                      : 'bg-slate-900 text-slate-500 ring-slate-700'
                  }`}
                >
                  {idx === 0 ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span className="font-mono text-xs font-semibold">0{s.step}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="text-sm font-semibold text-slate-100">{s.action}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="card-surface flex min-h-[480px] flex-col items-center justify-center p-10 text-center">
        <div className="relative mb-5">
          <div className="absolute -inset-3 rounded-3xl bg-cyan-500/20 blur-xl" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">
            <Navigation className="h-8 w-8" />
          </div>
        </div>
        <h2 className="text-lg font-semibold text-white">
          Ready to Optimize a Delivery Disruption
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Submit a driver alert, traffic delay, or breakdown report on the left—or click a
          demo preset—to watch RoutePulse AI inspect live fleet records, evaluate SLA
          guardrails, compute a bypass plan, and draft a customer ETA notification.
        </p>

        <div className="mt-7 grid w-full max-w-md grid-cols-3 gap-3 text-left">
          {[
            { num: '01', title: 'Parse', desc: 'Alert & Delay' },
            { num: '02', title: 'Evaluate', desc: 'Fleet & SLA' },
            { num: '03', title: 'Reroute', desc: 'Plan & Notify' },
          ].map((item) => (
            <div
              key={item.num}
              className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3"
            >
              <div className="font-mono text-[11px] font-semibold text-cyan-400">
                {item.num}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-200">{item.title}</div>
              <div className="text-[11px] text-slate-500">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isEscalated = run.status === 'NEEDS_DISPATCHER_REVIEW';
  const etaSaved = Number(run.etaDeltaMinutes || 0);

  return (
    <div className="card-surface overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-950/50 px-6 py-4">
        <div>
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Route Optimization Trace
            </h2>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5">
              <span className="text-slate-500">Type:</span>
              <code className="font-mono text-[11px] text-cyan-300">{run.disruptionType}</code>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5">
              <span className="text-slate-500">Shipment:</span>
              <strong className="font-mono text-[11px] text-slate-100">
                {run.shipmentId || 'Not found'}
              </strong>
            </span>
            <SeverityBadge severity={run.severity} />
          </div>
        </div>
        <StatusBadge status={run.status} />
      </div>

      {/* Body */}
      <div className="p-6">
        {/* Impact KPI Row */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Reported Delay</span>
              <Clock className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-white">
              {run.delayMinutes || 0} min
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>ETA Impact</span>
              <Route className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div
              className={`mt-1 font-mono text-lg font-bold ${
                etaSaved < 0 ? 'text-emerald-300' : 'text-slate-200'
              }`}
            >
              {etaSaved < 0 ? `${etaSaved} min saved` : 'Unchanged'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Est. Reroute Cost</span>
              <DollarSign className="h-3.5 w-3.5 text-cyan-400" />
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-cyan-300">
              ${Number(run.estimatedCostUsd || 0).toFixed(2)}
            </div>
          </div>
        </div>

        {/* Reroute Plan Box */}
        {run.reroutePlan && (
          <div className="mb-6 rounded-xl border border-cyan-500/25 bg-cyan-500/[0.07] p-4">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
              <Navigation className="h-3.5 w-3.5" />
              Recommended Routing Action
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{run.reroutePlan}</p>
          </div>
        )}

        {/* Reasoning Timeline */}
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Autonomous Decision Timeline
          </h3>
          <span className="font-mono text-[11px] text-slate-500">
            {(run.steps || []).length} steps executed
          </span>
        </div>

        <ol className="relative space-y-3.5 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-px before:bg-gradient-to-b before:from-emerald-500/50 before:via-slate-700 before:to-slate-800">
          {(run.steps || []).map((s) => {
            const needsReview = s.status === 'needs_review';
            return (
              <li
                key={s.step}
                className={`relative flex gap-4 rounded-xl border p-4 transition ${
                  needsReview
                    ? 'border-amber-500/30 bg-amber-500/10'
                    : 'border-slate-800/80 bg-slate-950/60 hover:border-slate-700/80'
                }`}
              >
                <div
                  className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                    needsReview
                      ? 'bg-amber-500/20 text-amber-300 ring-amber-400/40'
                      : 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30'
                  }`}
                >
                  {needsReview ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        0{s.step}
                      </span>
                      <span className="text-sm font-semibold text-slate-100">
                        {s.action}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${
                        needsReview
                          ? 'bg-amber-500/15 text-amber-300 ring-amber-400/30'
                          : 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25'
                      }`}
                    >
                      {String(s.status || 'completed').replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300/90">
                    {s.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Dispatcher HITL panel */}
        {isEscalated && onReview && (
          <div className="mt-5 rounded-xl border border-amber-500/35 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-orange-500/10 p-4 shadow-lg shadow-amber-950/30">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  Dispatcher Authorization Required
                </h4>
                <p className="mt-0.5 text-xs text-amber-200/75">
                  High-value cargo, critical severity, or SLA threshold exceeded. Approve to dispatch reroute.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={reviewLoading}
                  onClick={() => onReview(run.id, 'DISPATCHER_APPROVED')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-55"
                >
                  {reviewLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  Approve Reroute
                </button>
                <button
                  type="button"
                  disabled={reviewLoading}
                  onClick={() => onReview(run.id, 'DISPATCHER_REJECTED')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-500/20 transition hover:bg-rose-400 disabled:opacity-55"
                >
                  {reviewLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ShieldX className="h-3.5 w-3.5" />
                  )}
                  Hold Route
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Drafted customer ETA update */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              <Mail className="h-3.5 w-3.5 text-cyan-400" />
              Customer ETA Notification Draft
            </h3>
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                copied
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700/80 bg-slate-800/70 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Alert
                </>
              )}
            </button>
          </div>
          <div className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/90 p-5 text-sm leading-relaxed text-slate-200 shadow-inner">
            {run.finalMessage}
          </div>
        </div>
      </div>
    </div>
  );
}
