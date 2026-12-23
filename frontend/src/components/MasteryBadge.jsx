export function MasteryBadge({ probability }) {
  const pct = Math.round((probability ?? 0) * 100);
  let color = 'bg-rose-100 text-rose-700 border-rose-200';
  let label = 'Needs Work';
  if (pct >= 75) {
    color = 'bg-emerald-100 text-emerald-700 border-emerald-200';
    label = 'Mastered';
  } else if (pct >= 50) {
    color = 'bg-amber-100 text-amber-700 border-amber-200';
    label = 'Developing';
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${color}`}>
      <span>{pct}%</span>
      <span className="opacity-80">· {label}</span>
    </span>
  );
}

export function LearningStatusBadge({ status }) {
  const styles = {
    'Mastered / On Track': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    Developing: 'bg-blue-100 text-blue-700 border-blue-200',
    'Needs Attention': 'bg-rose-100 text-rose-700 border-rose-200',
    'Not Started': 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[status] || styles['Not Started']}`}>
      {status}
    </span>
  );
}
