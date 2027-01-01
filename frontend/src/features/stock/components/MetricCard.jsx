export default function MetricCard({ label, value }) {
  return (
    <div className="metric-card">
      <div className="text-xs font-medium text-ink-muted">{label}</div>
      <div className="num mt-1 text-base font-semibold text-ink">{value}</div>
    </div>
  );
}
