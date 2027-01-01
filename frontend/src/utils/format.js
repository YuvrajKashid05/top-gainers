export const numberFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const integerFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'medium',
});
const shortTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});
export function money(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `₹${numberFormatter.format(Number(value))}`;
}
export function number(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return numberFormatter.format(Number(value));
}
export function integer(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return integerFormatter.format(Number(value));
}
export function percent(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `${Number(value) >= 0 ? '+' : ''}${Number(value).toFixed(2)}%`;
}
export function dateTime(value) {
  if (!value) return '—';
  return dateTimeFormatter.format(new Date(value));
}
export function compactVolume(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  if (num >= 1e7) return `${(num / 1e7).toFixed(2)} Cr`;
  if (num >= 1e5) return `${(num / 1e5).toFixed(2)} L`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(1)} K`;
  return integerFormatter.format(num);
}
export function compactMoney(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  if (num >= 1e7) return `₹${(num / 1e7).toFixed(2)} Cr`;
  if (num >= 1e5) return `₹${(num / 1e5).toFixed(2)} L`;
  return money(num);
}
export function shortTime(value) {
  if (!value) return '—';
  return shortTimeFormatter.format(new Date(value));
}
