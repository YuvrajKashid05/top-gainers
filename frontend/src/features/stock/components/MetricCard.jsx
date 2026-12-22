export default function MetricCard({ label, value }) {
  return (
    <div className="metric-card">
      <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
        {label}
      </div>
      <div className="num mt-1 text-base font-semibold text-ink">{value}</div>
    </div>
  );
}
