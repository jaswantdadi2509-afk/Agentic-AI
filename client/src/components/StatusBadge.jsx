import {
  AlertTriangle,
  Route,
  ShieldCheck,
  ShieldX,
  XCircle,
} from 'lucide-react';

const STATUS_STYLES = {
  AUTO_REROUTED: {
    label: 'Auto Rerouted',
    className:
      'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30 shadow-sm shadow-emerald-950/50',
    icon: Route,
  },
  POLICY_REJECTED: {
    label: 'Policy Rejected',
    className:
      'bg-rose-500/15 text-rose-300 ring-rose-400/30 shadow-sm shadow-rose-950/50',
    icon: XCircle,
  },
  NEEDS_DISPATCHER_REVIEW: {
    label: 'Needs Dispatcher Review',
    className:
      'bg-amber-500/15 text-amber-300 ring-amber-400/35 shadow-sm shadow-amber-950/50',
    icon: AlertTriangle,
  },
  DISPATCHER_APPROVED: {
    label: 'Dispatcher Approved',
    className:
      'bg-cyan-500/15 text-cyan-300 ring-cyan-400/35 shadow-sm shadow-cyan-950/50',
    icon: ShieldCheck,
  },
  DISPATCHER_REJECTED: {
    label: 'Dispatcher Rejected',
    className:
      'bg-slate-500/20 text-slate-300 ring-slate-400/30 shadow-sm shadow-black/40',
    icon: ShieldX,
  },
};

const SEVERITY_STYLES = {
  low: 'bg-slate-800/80 text-slate-300 ring-slate-700/80',
  medium: 'bg-sky-500/15 text-sky-300 ring-sky-400/25',
  high: 'bg-amber-500/15 text-amber-300 ring-amber-400/25',
  critical: 'bg-rose-500/15 text-rose-300 ring-rose-400/30',
};

export function StatusBadge({ status }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.NEEDS_DISPATCHER_REVIEW;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {cfg.label}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const key = String(severity || 'medium').toLowerCase();
  const cls = SEVERITY_STYLES[key] || SEVERITY_STYLES.medium;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset ${cls}`}
    >
      {key} severity
    </span>
  );
}
