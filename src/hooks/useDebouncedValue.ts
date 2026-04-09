import { useEffect, useRef, useState } from "react";

/**
 * Returns a debounced version of `value` that only updates after `delayMs`
 * of inactivity. Uses JSON serialisation for value comparison to avoid
 * reference-equality issues with object literals.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);
  const serialisedRef = useRef<string>(JSON.stringify(value));

  useEffect(() => {
    const serialised = JSON.stringify(value);

    if (serialised === serialisedRef.current) {
      return;
    }

    serialisedRef.current = serialised;

    const timeoutId = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => window.clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(value), delayMs]);

  return debounced;
}
