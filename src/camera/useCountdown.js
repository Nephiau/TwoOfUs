/**
 * TwoOfUs — countdown hook (WS1).
 *
 * `start(cb)` ticks once per second and fires `cb` when the count reaches 0.
 * A tap during a running countdown restarts it rather than stacking timers, and
 * every timer is cleared on unmount so navigating away can never fire a shot.
 *
 * The remaining count lives in a ref and mirrors into state for rendering —
 * side effects stay out of the state updater, which React may invoke twice
 * under StrictMode.
 */

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * @param {number} seconds total countdown length (default 3 per v3 §16)
 * @returns {{count: number, running: boolean,
 *            start: (cb?: () => void) => void, cancel: () => void}}
 */
export function useCountdown(seconds = 3) {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 3;

  const [count, setCount] = useState(total);
  const [running, setRunning] = useState(false);

  const timerRef = useRef(0);
  const remainingRef = useRef(total);
  const cbRef = useRef(null);
  const mounted = useRef(true);
  const runId = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = 0;
    }
  }, []);

  const cancel = useCallback(() => {
    runId.current += 1;
    clearTimer();
    cbRef.current = null;
    remainingRef.current = total;
    if (mounted.current) {
      setRunning(false);
      setCount(total);
    }
  }, [clearTimer, total]);

  const start = useCallback(
    (cb) => {
      clearTimer();
      runId.current += 1;
      const myRun = runId.current;

      cbRef.current = typeof cb === "function" ? cb : null;
      remainingRef.current = total;
      setRunning(true);
      setCount(total);

      // Tick after a full second, so the first number is visible for 1000 ms.
      timerRef.current = setInterval(() => {
        if (!mounted.current || myRun !== runId.current) {
          clearTimer();
          return;
        }

        const next = remainingRef.current - 1;
        remainingRef.current = next;
        setCount(next < 0 ? 0 : next);

        if (next > 0) return;

        clearTimer();
        setRunning(false);
        const fire = cbRef.current;
        cbRef.current = null;
        if (!fire) return;

        // Defer one microtask so the "0" frame paints before the capture runs.
        Promise.resolve().then(() => {
          if (mounted.current && myRun === runId.current) fire();
        });
      }, 1000);
    },
    [clearTimer, total],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      runId.current += 1;
      clearTimer();
      cbRef.current = null;
    };
  }, [clearTimer]);

  return { count, running, start, cancel };
}

export default useCountdown;
