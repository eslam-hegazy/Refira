import { useCallback, useRef, useState } from 'react';

/**
 * Wraps an async action with a pending flag and double-submit protection.
 *
 *   const [save, saving] = useAction(async () => { await api.post(...) });
 *   <LoadingButton loading={saving} onClick={save}>Save</LoadingButton>
 *
 * For per-row actions use a key: `const [pendingKey, setPendingKey] = useState<string|null>(null)`
 * or call `useAction` and track which id is running.
 */
export function useAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const running = useRef(false);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async (...args: A): Promise<R | undefined> => {
    if (running.current) return undefined;
    running.current = true;
    setPending(true);
    try {
      return await fnRef.current(...args);
    } finally {
      running.current = false;
      setPending(false);
    }
  }, []);

  return [run, pending] as const;
}
