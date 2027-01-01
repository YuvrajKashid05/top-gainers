import { env } from '../config/env.js';
import { getSchedulerStatus } from '../jobs/scheduler.js';
import {
  getHistory,
  getSymbolHistory,
  streamHistoryExport,
} from '../repositories/history.repository.js';
import { getLatestStocks } from '../repositories/stock.repository.js';
import { getDatabaseStatus, getMarketPayload, refreshMarket } from '../services/market.service.js';
import { getSettings } from '../services/settings.service.js';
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
const drainWaiters = new WeakMap();

function writeWithBackpressure(res, chunk) {
  if (res.destroyed || res.writableEnded) return Promise.resolve(false);
  if (!drainWaiters.has(res)) {
    // One listener per response: compression() does not let res.off() remove 'drain' listeners.
    const waiter = { resolve: null };
    drainWaiters.set(res, waiter);
    const wake = (ok) => {
      waiter.resolve?.(ok);
      waiter.resolve = null;
    };
    res.on('drain', () => wake(true));
    res.on('close', () => wake(false));
  }
  if (res.write(chunk)) return Promise.resolve(true);
  return new Promise((resolve) => {
    drainWaiters.get(res).resolve = resolve;
  });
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

function exportFilePrefix(category) {
  return category === 'losers'
    ? 'nse-top-losers-history'
    : category === 'gainers'
      ? 'nse-top-gainers-history'
      : 'nse-top-movers-history';
}

function formatCsvRow(row) {
  return [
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
    .join(',');
}

export async function historyCsvController(req, res) {
  const filePrefix = exportFilePrefix(req.validated.query.category);
  let aborted = false;
  let headersSent = false;
  let hasWrittenRow = false;
  const onClose = () => {
    if (!res.writableEnded) aborted = true;
  };
  req.on('close', onClose);

  try {
    await streamHistoryExport(req.validated.query, {
      shouldStop: () => aborted || res.destroyed,
      onBatch: async (batch) => {
        if (!headersSent) {
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}.csv"`);
          res.setHeader('Cache-Control', 'no-store');
          headersSent = true;
          if (!(await writeWithBackpressure(res, `${CSV_HEADERS.map(csvEscape).join(',')}\n`))) {
            return false;
          }
        }
        const chunk = batch.map(formatCsvRow).join('\n');
        const payload = hasWrittenRow ? `\n${chunk}` : chunk;
        hasWrittenRow = true;
        return writeWithBackpressure(res, payload);
      },
    });
    if (!aborted && !res.destroyed) {
      if (!headersSent) {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}.csv"`);
        res.setHeader('Cache-Control', 'no-store');
        res.write(`${CSV_HEADERS.map(csvEscape).join(',')}\n`);
      }
      res.end();
    }
  } finally {
    req.off('close', onClose);
  }
}

export async function historyJsonController(req, res) {
  const filePrefix = exportFilePrefix(req.validated.query.category);
  let aborted = false;
  let headersSent = false;
  let hasWrittenRow = false;
  const onClose = () => {
    if (!res.writableEnded) aborted = true;
  };
  req.on('close', onClose);

  try {
    await streamHistoryExport(req.validated.query, {
      shouldStop: () => aborted || res.destroyed,
      onBatch: async (batch) => {
        if (!headersSent) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}.json"`);
          res.setHeader('Cache-Control', 'no-store');
          headersSent = true;
          const prefix = `{"exportedAt":${JSON.stringify(new Date().toISOString())},"rows":[`;
          if (!(await writeWithBackpressure(res, prefix))) {
            return false;
          }
        }
        const chunk = batch.map((row) => JSON.stringify(row)).join(',');
        const payload = hasWrittenRow ? `,${chunk}` : chunk;
        hasWrittenRow = true;
        return writeWithBackpressure(res, payload);
      },
    });
    if (!aborted && !res.destroyed) {
      if (!headersSent) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}.json"`);
        res.setHeader('Cache-Control', 'no-store');
        res.write(`{"exportedAt":${JSON.stringify(new Date().toISOString())},"rows":[`);
      }
      res.end(']}');
    }
  } finally {
    req.off('close', onClose);
  }
}
