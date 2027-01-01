export function shouldPollMarketData({ inFlight, hidden }) {
  return !inFlight && !hidden;
}
