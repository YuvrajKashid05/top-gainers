import { db } from '../database/db.js';

const stockColumns = `
  rank, category, exchange, symbol, trading_symbol, company_name, token, ltp, previous_close,
  change_value, change_percent, open_price, high_price, low_price, volume, traded_value,
  total_buy_qty, total_sell_qty, week_high_52, week_low_52, exchange_feed_time, updated_at
`;
const stockValues = Array.from({ length: 22 }, (_, index) => `$${index + 1}`).join(', ');

function mapStock(row) {
  return {
    rank: row.rank,
    category: row.category || 'gainers',
    exchange: row.exchange,
    symbol: row.symbol,
    tradingSymbol: row.trading_symbol,
    companyName: row.company_name,
    token: row.token,
    ltp: row.ltp,
    previousClose: row.previous_close,
    changeValue: row.change_value,
    changePercent: row.change_percent,
    openPrice: row.open_price,
    highPrice: row.high_price,
    lowPrice: row.low_price,
    volume: row.volume,
    tradedValue: row.traded_value,
    totalBuyQty: row.total_buy_qty,
    totalSellQty: row.total_sell_qty,
    weekHigh52: row.week_high_52,
    weekLow52: row.week_low_52,
    exchangeFeedTime: row.exchange_feed_time,
    updatedAt: row.updated_at,
  };
}

export async function replaceLatestStocks(rows, client = db) {
  await client.query('DELETE FROM stocks');
  for (const [index, row] of rows.entries()) {
    await client.query(`INSERT INTO stocks (${stockColumns}) VALUES (${stockValues})`, [
      row.rank ?? index + 1,
      row.category || 'gainers',
      row.exchange,
      row.symbol,
      row.tradingSymbol,
      row.companyName,
      row.token,
      row.ltp,
      row.previousClose,
      row.changeValue,
      row.changePercent,
      row.openPrice,
      row.highPrice,
      row.lowPrice,
      row.volume,
      row.tradedValue,
      row.totalBuyQty,
      row.totalSellQty,
      row.weekHigh52,
      row.weekLow52,
      row.exchangeFeedTime,
      row.updatedAt,
    ]);
  }
}

export async function getLatestStocks(category) {
  if (category) {
    const { rows } = await db.query(
      'SELECT * FROM stocks WHERE category = $1 ORDER BY rank ASC',
      [category],
    );
    return rows.map(mapStock);
  }
  const { rows } = await db.query('SELECT * FROM stocks ORDER BY category ASC, rank ASC');
  return rows.map(mapStock);
}

export async function getStockCount() {
  const { rows } = await db.query('SELECT COUNT(*) AS count FROM stocks');
  return Number(rows[0].count);
}
