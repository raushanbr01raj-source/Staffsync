const STYLES = {
  // Statuses
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  late: 'bg-amber-50 text-amber-700 border-amber-200',
  ongoing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'in-progress': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  enrolled: 'bg-sky-50 text-sky-700 border-sky-200',
  upcoming: 'bg-sky-50 text-sky-700 border-sky-200',
  'half-day': 'bg-orange-50 text-orange-700 border-orange-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  absent: 'bg-rose-50 text-rose-700 border-rose-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  policy: 'bg-violet-50 text-violet-700 border-violet-200',
  event: 'bg-sky-50 text-sky-700 border-sky-200',
  general: 'bg-slate-100 text-slate-700 border-slate-200',
  // Roles
  hr: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  manager: 'bg-sky-50 text-sky-700 border-sky-200',
  employee: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function Badge({ value, label }) {
  const key = String(value || '').toLowerCase();
  const cls = STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${cls}`}
    >
      {label || (key === 'hr' ? 'HR Admin' : key.replace('-', ' '))}
    </span>
  );
}
