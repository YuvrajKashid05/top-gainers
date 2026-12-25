const ANGEL_ONE_ONELINK_URL = 'https://angel-one.onelink.me/JAAb';
const NSE_CASH_SEGMENT_ID = '1';
const CASH_INSTRUMENT_NAME = 'CASH';

export function isNseEqStock(row) {
  if (!row) return false;
  const exchange = String(row.exchange || '')
    .trim()
    .toUpperCase();
  const tradingSymbol = String(row.tradingSymbol || '')
    .trim()
    .toUpperCase();
  const token = String(row.token ?? '').trim();
  return exchange === 'NSE' && tradingSymbol.endsWith('-EQ') && token.length > 0;
}

export function getAngelOneStockUrl(row) {
  if (!isNseEqStock(row)) return null;

  const tradingSymbol = String(row.tradingSymbol).trim().toUpperCase();
  const symbolName = String(row.symbol || tradingSymbol.replace(/-EQ$/, ''))
    .trim()
    .toUpperCase();
  const tokenID = String(row.token).trim();
  if (!symbolName || !tokenID) return null;

  const params = new URLSearchParams({
    af_xp: 'custom',
    pid: 'overview',
    c: 'overview',
    tokenID,
    tradeSymbol: tradingSymbol,
    symbolName,
    instrumentName: CASH_INSTRUMENT_NAME,
    segmentID: NSE_CASH_SEGMENT_ID,
  });

  if (row.priceTick != null && String(row.priceTick).trim() !== '') {
    params.set('priceTick', String(row.priceTick).trim());
  }
  if (row.isCashWithFnO != null) {
    params.set('isCashWithFnO', String(Boolean(row.isCashWithFnO)));
  }
  if (row.isin != null && String(row.isin).trim() !== '') {
    params.set('isin', String(row.isin).trim().toUpperCase());
  }

  return `${ANGEL_ONE_ONELINK_URL}?${params.toString()}`;
}
