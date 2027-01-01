import { useCallback, useEffect, useRef } from 'react';
import { api } from '@/services/api.js';
import { UI_POLL_INTERVAL_MS } from '@/config/constants.js';
import { useAsync } from '@/hooks/useAsync.js';
import { shouldPollMarketData } from './marketPolling.js';

function isSameMarketPayload(prev, next) {
  return (
    prev.lastUpdated === next.lastUpdated &&
    prev.latestRefresh?.id === next.latestRefresh?.id &&
    prev.marketOpen === next.marketOpen &&
    prev.stale === next.stale &&
    prev.topN === next.topN &&
    prev.minPrice === next.minPrice
  );
}

export function useMarketData(auto = true) {
  const loader = useCallback(({ signal } = {}) => api.top(undefined, { signal }), []);
  const state = useAsync(loader, { isEqual: isSameMarketPayload });
  const { execute } = state;
  const inFlightRef = useRef(false);

  const poll = useCallback(async () => {
    if (!shouldPollMarketData({ inFlight: inFlightRef.current, hidden: document.hidden })) return;
    inFlightRef.current = true;
    try {
      await execute({ silent: true });
    } finally {
      inFlightRef.current = false;
    }
  }, [execute]);

  useEffect(() => {
    if (!auto) return undefined;

    const id = setInterval(poll, UI_POLL_INTERVAL_MS);
    const onVisibilityChange = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [auto, poll]);

  return state;
}
