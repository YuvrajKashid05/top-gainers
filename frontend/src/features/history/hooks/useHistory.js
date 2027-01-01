import { useCallback, useState } from 'react';
import { api } from '@/services/api.js';
import { HISTORY_PAGE_SIZE } from '@/config/constants.js';
import { useAsync } from '@/hooks/useAsync.js';

const EMPTY_FILTERS = {
  date: '',
  symbol: '',
  rank: '',
  topN: '',
  page: 1,
  pageSize: HISTORY_PAGE_SIZE,
};

const INITIAL_FILTERS = {
  ...EMPTY_FILTERS,
  category: 'gainers',
};

export function useHistory() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const loader = useCallback(
    ({ signal } = {}) => api.history(filters, { signal }),
    [filters],
  );
  const state = useAsync(loader);
  const update = (key, value) =>
    setFilters((current) => ({ ...current, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }));
  const apply = (nextFilters) => setFilters((current) => ({ ...current, ...nextFilters, page: 1 }));
  const reset = () => setFilters((current) => ({ ...EMPTY_FILTERS, category: current.category }));
  return { ...state, filters, update, apply, reset };
}
