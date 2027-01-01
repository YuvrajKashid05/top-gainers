// Official NSE Capital Market weekday trading holidays (YYYY-MM-DD, IST).
// Weekend holidays are already covered by isWeekday().
export const NSE_MARKET_HOLIDAYS = new Set([
  // 2026
  '2026-01-26', // Republic Day
  '2026-03-03', // Holi
  '2026-03-26', // Shri Ram Navami
  '2026-03-31', // Shri Mahavir Jayanti
  '2026-04-03', // Good Friday
  '2026-04-14', // Dr. Baba Saheb Ambedkar Jayanti
  '2026-05-01', // Maharashtra Day
  '2026-05-28', // Bakri Id
  '2026-06-26', // Muharram
  '2026-09-14', // Ganesh Chaturthi
  '2026-10-02', // Mahatma Gandhi Jayanti
  '2026-10-20', // Dussehra
  '2026-11-10', // Diwali-Balipratipada
  '2026-11-24', // Prakash Gurpurb Sri Guru Nanak Dev
  '2026-12-25', // Christmas

  // 2027
  '2027-01-26', // Republic Day
  '2027-03-10', // Id-Ul-Fitr (Ramadan Eid)
  '2027-03-22', // Holi
  '2027-03-26', // Good Friday
  '2027-04-14', // Dr. Baba Saheb Ambedkar Jayanti
  '2027-04-15', // Shri Ram Navami
  '2027-04-19', // Shri Mahavir Jayanti
  '2027-05-17', // Bakri Id
  '2027-06-16', // Muharram
  '2027-10-29', // Diwali Laxmi Pujan
]);

function parseExtraHolidays(value = process.env.MARKET_HOLIDAYS || '') {
  return String(value)
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry));
}

export function nowIso() {
  return new Date().toISOString();
}

const indianDateTimeFormatters = new Map();

function getIndianDateTimeFormatter(timeZone) {
  let formatter = indianDateTimeFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-IN', {
      timeZone,
      dateStyle: 'medium',
      timeStyle: 'medium',
    });
    indianDateTimeFormatters.set(timeZone, formatter);
  }
  return formatter;
}

export function formatIndianDateTime(value, timeZone = 'Asia/Kolkata') {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return getIndianDateTimeFormatter(timeZone).format(date);
}

export function marketNowParts(timeZone = 'Asia/Kolkata', date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  return Object.fromEntries(
    parts.filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]),
  );
}

export function formatMarketDate(parts) {
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isWeekday(parts) {
  return !['Sat', 'Sun'].includes(parts.weekday);
}

export function isMarketHoliday(parts, extraHolidays = parseExtraHolidays()) {
  const dateKey = formatMarketDate(parts);
  if (NSE_MARKET_HOLIDAYS.has(dateKey)) return true;
  return extraHolidays.includes(dateKey);
}

export function isTradingDay(parts, extraHolidays = parseExtraHolidays()) {
  return isWeekday(parts) && !isMarketHoliday(parts, extraHolidays);
}

export function isWithinMarketHours(
  open = '09:15',
  close = '15:15',
  timeZone = 'Asia/Kolkata',
  date = new Date(),
) {
  const p = marketNowParts(timeZone, date);
  if (!isTradingDay(p)) return false;
  const current = `${p.hour}:${p.minute}`;
  return current >= open && current <= close;
}

export function isSnapshotMinute(timeZone = 'Asia/Kolkata', date = new Date()) {
  const p = marketNowParts(timeZone, date);
  if (!isTradingDay(p)) return false;
  const minute = Number(p.minute);
  return minute % 5 === 0;
}
