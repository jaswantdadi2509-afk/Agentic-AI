import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Route,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

const SHIPMENT_STATUS_STYLES = {
  in_transit: {
    label: 'In Transit',
    className:
      'bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300 dark:ring-sky-400/30',
    icon: Clock,
  },
  delayed: {
    label: 'Delayed',
    className:
      'bg-amber-500/15 text-amber-700 ring-amber-500/35 dark:text-amber-300 dark:ring-amber-400/35',
    icon: AlertTriangle,
  },
  rerouted: {
    label: 'Rerouted',
    className:
      'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300 dark:ring-emerald-400/30',
    icon: Route,
  },
  delivered: {
    label: 'Delivered',
    className:
      'bg-slate-500/15 text-slate-700 ring-slate-400/30 dark:text-slate-300 dark:ring-slate-400/25',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    className:
      'bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300 dark:ring-rose-400/30',
    icon: XCircle,
  },
};

const RISK_STYLES = {
  Low: {
    className:
      'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300 dark:ring-emerald-400/30',
    icon: ShieldCheck,
  },
  Medium: {
    className:
      'bg-amber-500/15 text-amber-700 ring-amber-500/35 dark:text-amber-300 dark:ring-amber-400/35',
    icon: AlertTriangle,
  },
  High: {
    className:
      'bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300 dark:ring-rose-400/30',
    icon: ShieldAlert,
  },
};

export function ShipmentStatusBadge({ status }) {
  const cfg = SHIPMENT_STATUS_STYLES[status] || SHIPMENT_STATUS_STYLES.in_transit;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${cfg.className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {cfg.label}
    </span>
  );
}

export function RiskBadge({ riskLevel }) {
  const key = riskLevel === 'High' || riskLevel === 'Low' ? riskLevel : 'Medium';
  const cfg = RISK_STYLES[key];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {key} Risk
    </span>
  );
}
