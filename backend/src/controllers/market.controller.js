import {
  getHistory,
  getHistoryExport,
  getSymbolHistory,
} from '../repositories/history.repository.js';
import { getLatestStocks } from '../repositories/stock.repository.js';
import { getDatabaseStatus, getMarketPayload, refreshMarket } from '../services/market.service.js';
import { getSettings } from '../services/settings.service.js';
import { getSchedulerStatus } from '../jobs/scheduler.js';
import { env } from '../config/env.js';
import { formatIndianDateTime } from '../utils/time.js';

function csvEscape(value) {
  const string = value == null ? '' : String(value);
  return `"${string.replaceAll('"', '""')}"`;
}

export async function topController(req, res) {
  const category = req.validated?.query?.category || 'gainers';
  return res.json({ success: true, ...(await getMarketPayload(category)) });
}
export async function losersController(_req, res) {
  return res.json({ success: true, ...(await getMarketPayload('losers')) });
}
export async function latestController(req, res) {
  const category = req.validated?.query?.category;
  const [settings, rows] = await Promise.all([getSettings(), getLatestStocks(category)]);
  return res.json({ success: true, settings, rows });
}
export async function manualRefreshController(_req, res) {
  const result = await refreshMarket({ manual: true });
  return res.status(result.ok ? 200 : 502).json(result);
}
export async function statusController(_req, res) {
  const [settings, database, market] = await Promise.all([
    getSettings(),
    getDatabaseStatus(),
    getMarketPayload(),
  ]);
  return res.json({ success: true, settings, database, scheduler: getSchedulerStatus(), market });
}
export async function historyController(req, res) {
  return res.json({ success: true, ...(await getHistory(req.validated.query)) });
}
export async function symbolHistoryController(req, res) {
  const { symbol } = req.validated.params;
  return res.json({ success: true, symbol, rows: await getSymbolHistory(symbol) });
}
const CSV_HEADERS = [
  'Rank',
  'Category',
  'Symbol',
  'Trading Symbol',
  'Token',
  'LTP',
  'Previous Close',
  'Change',
  'Change %',
  'Volume',
  'Traded Value',
  'Top N',
  'Min Price',
  'Captured At',
];

const EXPORT_CHUNK_SIZE = 500;

function exportFilePrefix(category) {
  return category === 'losers'
    ? 'nse-top-losers-history'
    : category === 'gainers'
      ? 'nse-top-gainers-history'
      : 'nse-top-movers-history';
}

export async function historyCsvController(req, res) {
  const rows = await getHistoryExport(req.validated.query);
  const filePrefix = exportFilePrefix(req.validated.query.category);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}.csv"`);
  res.setHeader('Cache-Control', 'no-store');
  res.write(`${CSV_HEADERS.map(csvEscape).join(',')}\n`);
  for (let i = 0; i < rows.length; i += EXPORT_CHUNK_SIZE) {
    const chunk = rows
      .slice(i, i + EXPORT_CHUNK_SIZE)
      .map((row) =>
        [
          row.rank,
          row.category || 'gainers',
          row.symbol,
          row.tradingSymbol,
          row.token,
          row.ltp,
          row.previousClose,
          row.changeValue,
          row.changePercent,
          row.volume,
          row.tradedValue,
          row.topNAtCapture,
          row.minPriceAtCapture,
          formatIndianDateTime(row.capturedAt, env.MARKET_TIMEZONE),
        ]
          .map(csvEscape)
          .join(','),
      )
      .join('\n');
    res.write(i + EXPORT_CHUNK_SIZE < rows.length ? `${chunk}\n` : chunk);
  }
  return res.end();
}
export async function historyJsonController(req, res) {
  const rows = await getHistoryExport(req.validated.query);
  const filePrefix = exportFilePrefix(req.validated.query.category);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}.json"`);
  res.setHeader('Cache-Control', 'no-store');
  res.write(`{"exportedAt":${JSON.stringify(new Date().toISOString())},"rows":[`);
  for (let i = 0; i < rows.length; i += EXPORT_CHUNK_SIZE) {
    const chunk = rows
      .slice(i, i + EXPORT_CHUNK_SIZE)
      .map((row) => JSON.stringify(row))
      .join(',');
    res.write(i === 0 ? chunk : `,${chunk}`);
  }
  return res.end(']}');
}
