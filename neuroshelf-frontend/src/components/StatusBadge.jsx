import React from 'react';
import { CheckCircle2, Loader2, AlertCircle, UploadCloud } from 'lucide-react';

const STATUS_CONFIG = {
  UPLOADING: {
    label: 'Uploading',
    icon: UploadCloud,
    classes:
      'bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-sky-400/10 dark:text-sky-300 dark:border-sky-400/25',
    spin: false,
  },
  PROCESSING: {
    label: 'Processing',
    icon: Loader2,
    classes:
      'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25',
    spin: true,
  },
  INDEXED: {
    label: 'Indexed',
    icon: CheckCircle2,
    classes:
      'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25',
    spin: false,
  },
  FAILED: {
    label: 'Failed',
    icon: AlertCircle,
    classes:
      'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/25',
    spin: false,
  },
  UNKNOWN: {
    label: 'Unknown',
    icon: AlertCircle,
    classes:
      'bg-stone-500/10 text-stone-700 border-stone-500/25 dark:bg-stone-400/10 dark:text-stone-300 dark:border-stone-400/25',
    spin: false,
  },
};

export default function StatusBadge({ status = 'UNKNOWN' }) {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const config = STATUS_CONFIG[normalized] || STATUS_CONFIG.UNKNOWN;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full border ${config.classes}`}
    >
      <Icon className={`w-3 h-3 ${config.spin ? 'animate-spin' : ''}`} />
      {config.label}
    </span>
  );
}
