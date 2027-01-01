import { useCallback, useEffect, useRef, useState } from 'react';

export function useAsync(asyncFunction, { immediate = true, isEqual } = {}) {
  const mounted = useRef(true);
  const requestId = useRef(0);
  const abortController = useRef(null);
  const [state, setState] = useState({ data: null, loading: immediate, error: '' });
  const execute = useCallback(
    async ({ silent = false } = {}) => {
      if (abortController.current) {
        abortController.current.abort();
      }
      const controller = new AbortController();
      abortController.current = controller;
      const currentId = requestId.current + 1;
      requestId.current = currentId;
      if (!silent) {
        setState((current) => ({ ...current, loading: true, error: '' }));
      }
      try {
        const data = await asyncFunction({ signal: controller.signal });
        if (mounted.current && requestId.current === currentId && !controller.signal.aborted) {
          setState((current) => {
            if (isEqual && current.data && data && !current.error && isEqual(current.data, data)) {
              return current.loading ? { ...current, loading: false } : current;
            }
            return { data, loading: false, error: '' };
          });
        }
        return data;
      } catch (error) {
        if (error?.name === 'AbortError') return null;
        if (mounted.current && requestId.current === currentId) {
          setState((current) => ({
            ...current,
            loading: false,
            error: error instanceof Error ? error.message : 'Request failed',
          }));
        }
        return null;
      } finally {
        if (abortController.current === controller) {
          abortController.current = null;
        }
      }
    },
    [asyncFunction, isEqual],
  );
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (abortController.current) {
        abortController.current.abort();
        abortController.current = null;
      }
    };
  }, []);
  useEffect(() => {
    if (immediate) execute();
  }, [execute, immediate]);
  return { ...state, execute };
}
