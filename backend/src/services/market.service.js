import { collectMarketMovers, getAngelSessionStatus } from './angel.service.js';
import { getSettings } from './settings.service.js';
import {
  getLatestStocks,
  getStockCount,
  replaceLatestStocks,
} from '../repositories/stock.repository.js';
import {
  cleanupHistory,
  getHistoryCount,
  insertSnapshot,
} from '../repositories/history.repository.js';
import {
  getLatestRefresh,
  getLastSuccessfulRefresh,
  saveRefreshLog,
} from '../repositories/refresh-log.repository.js';
import { withTransaction } from '../database/db.js';
import { isSnapshotMinute, isWithinMarketHours, nowIso } from '../utils/time.js';
import { env } from '../config/env.js';

let refreshLock = false;
let marketCache = null;

export function invalidateMarketCache() {
  marketCache = null;
}

async function loadMarketCache() {
  if (marketCache) return marketCache;
  const [settings, allRows, latest, lastSuccessful] = await Promise.all([
    getSettings(),
    getLatestStocks(),
    getLatestRefresh(),
    getLastSuccessfulRefresh(),
  ]);
  const gainers = allRows.filter((row) => row.category === 'gainers');
  const losers = allRows.filter((row) => row.category === 'losers');
  marketCache = {
    gainers,
    losers,
    topN: settings.topN,
    minPrice: settings.minPrice,
    lastUpdated: lastSuccessful?.completedAt || null,
    totalStocksScanned: lastSuccessful?.stocksScanned || 0,
    totalQualifyingStocks: lastSuccessful?.stocksQualifying || allRows.length,
    latestRefresh: latest,
    lastSuccessful,
    stale: latest?.status === 'FAILED',
  };
  return marketCache;
}

export async function refreshMarket({ manual = false } = {}) {
  if (refreshLock)
    return { ok: false, skipped: true, message: 'A market refresh is already running.' };
  const startedAt = nowIso();
  refreshLock = true;
  let settings;
  try {
    settings = await getSettings();
    if (!isWithinMarketHours(env.MARKET_OPEN, env.MARKET_CLOSE, env.MARKET_TIMEZONE))
      return {
        ok: false,
        skipped: true,
        message: 'Market snapshot skipped: NSE market is closed (09:15-15:15 IST).',
        marketOpen: false,
      };
    if (!isSnapshotMinute(env.MARKET_TIMEZONE))
      return {
        ok: false,
        skipped: true,
        message: 'Market snapshot skipped: snapshots are captured only every 5 minutes.',
        marketOpen: true,
      };
    const result = await collectMarketMovers({ minPrice: settings.minPrice });
    const gainerRows = result.gainers.slice(0, settings.topN).map((row, index) => ({
      ...row,
      rank: index + 1,
      category: 'gainers',
    }));
    const loserRows = result.losers.slice(0, settings.topN).map((row, index) => ({
      ...row,
      rank: index + 1,
      category: 'losers',
    }));
    const allRows = [...gainerRows, ...loserRows];
    const completedAt = nowIso();
    if (!allRows.length)
      throw new Error(
        `Angel One returned no qualifying NSE EQ gainers or losers priced above ₹${settings.minPrice}.`,
      );
    await withTransaction(async (client) => {
      await replaceLatestStocks(allRows, client);
      if (gainerRows.length) {
        await insertSnapshot(
          gainerRows,
          {
            topN: settings.topN,
            minPrice: settings.minPrice,
            capturedAt: completedAt,
            category: 'gainers',
          },
          client,
        );
      }
      if (loserRows.length) {
        await insertSnapshot(
          loserRows,
          {
            topN: settings.topN,
            minPrice: settings.minPrice,
            capturedAt: completedAt,
            category: 'losers',
          },
          client,
        );
      }
      await saveRefreshLog(
        {
          status: 'SUCCESS',
          stocksScanned: result.universeCount,
          stocksQualifying: result.qualifyingCount,
          stocksSaved: allRows.length,
          errorMessage: null,
          startedAt,
          completedAt,
        },
        client,
      );
      await cleanupHistory(settings.historyDays, client);
    });
    invalidateMarketCache();
    return {
      ok: true,
      manual,
      topN: settings.topN,
      minPrice: settings.minPrice,
      stocksScanned: result.universeCount,
      qualifyingStocks: result.qualifyingCount,
      qualifyingGainers: result.gainers.length,
      qualifyingLosers: result.losers.length,
      stocksSaved: allRows.length,
      gainersSaved: gainerRows.length,
      losersSaved: loserRows.length,
      completedAt,
      marketOpen: true,
      source: 'Angel One SmartAPI',
    };
  } catch (error) {
    if (!isWithinMarketHours(env.MARKET_OPEN, env.MARKET_CLOSE, env.MARKET_TIMEZONE)) {
      return {
        ok: false,
        skipped: true,
        message: 'Market snapshot stopped: NSE market is closed (09:15-15:15 IST).',
        marketOpen: false,
      };
    }
    const completedAt = nowIso();
    const message = error instanceof Error ? error.message : 'Unknown market refresh error';
    await saveRefreshLog({
      status: 'FAILED',
      stocksScanned: 0,
      stocksQualifying: 0,
      stocksSaved: 0,
      errorMessage: String(message).slice(0, 1000),
      startedAt,
      completedAt,
    });
    invalidateMarketCache();
    return {
      ok: false,
      manual,
      message,
      lastSuccessful: await getLastSuccessfulRefresh(),
    };
  } finally {
    refreshLock = false;
  }
}

export async function getMarketPayload(category = 'gainers') {
  const cached = await loadMarketCache();
  const marketOpen = isWithinMarketHours(env.MARKET_OPEN, env.MARKET_CLOSE, env.MARKET_TIMEZONE);
  return {
    category,
    gainers: cached.gainers,
    losers: cached.losers,
    topN: cached.topN,
    minPrice: cached.minPrice,
    lastUpdated: cached.lastUpdated,
    totalStocksScanned: cached.totalStocksScanned,
    totalQualifyingStocks: cached.totalQualifyingStocks,
    dataSource: 'Angel One SmartAPI',
    marketStatus: marketOpen ? 'OPEN' : 'CLOSED',
    marketOpen,
    latestRefresh: cached.latestRefresh,
    lastSuccessful: cached.lastSuccessful,
    stale: cached.stale,
    angel: getAngelSessionStatus(),
  };
}

export async function getDatabaseStatus() {
  const [latest, lastSuccessful, stockCount, historyCount] = await Promise.all([
    getLatestRefresh(),
    getLastSuccessfulRefresh(),
    getStockCount(),
    getHistoryCount(),
  ]);
  return {
    latest,
    lastSuccessful,
    stockCount,
    historyCount,
  };
}
