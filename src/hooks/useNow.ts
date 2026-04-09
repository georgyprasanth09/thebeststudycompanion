import { useEffect, useRef, useState } from "react";

// ─── Worker singleton ────────────────────────────────────────────────────────

let sharedWorker: Worker | null = null;
let workerFailed = false;

type TickListener = (timestamp: number) => void;
const tickListeners = new Set<TickListener>();
const activeIntervals = new Set<number>();
let currentWorkerIntervalMs = 1000;

function ensureWorker(): Worker | null {
  if (workerFailed) return null;
  if (sharedWorker) return sharedWorker;

  try {
    sharedWorker = new Worker(
      new URL("../workers/timer-worker.ts", import.meta.url),
      { type: "module" }
    );

    sharedWorker.onmessage = (e: MessageEvent<{ type: string; timestamp: number }>) => {
      const { type, timestamp } = e.data;

      if (type === "TICK") {
        tickListeners.forEach((fn) => fn(timestamp));
      }

      if (type === "PONG") {
        tickListeners.forEach((fn) => fn(timestamp));
        window.dispatchEvent(
          new CustomEvent<number>("timer:worker-timestamp", { detail: timestamp })
        );
      }
    };

    sharedWorker.onerror = () => {
      console.warn("[useNow] Web Worker failed — using main-thread setInterval fallback.");
      workerFailed = true;
      sharedWorker = null;
    };

    window.addEventListener("timer:request-worker-timestamp", () => {
      if (sharedWorker) {
        sharedWorker.postMessage({ type: "PING" });
      }
    });

    return sharedWorker;
  } catch {
    workerFailed = true;
    return null;
  }
}

function syncWorkerInterval(): void {
  if (!sharedWorker || activeIntervals.size === 0) return;
  const minMs = Math.min(...activeIntervals);
  if (minMs !== currentWorkerIntervalMs) {
    currentWorkerIntervalMs = minMs;
    sharedWorker.postMessage({ type: "SET_INTERVAL", intervalMs: minMs });
  }
}

// ─── Worker-backed implementation ───────────────────────────────────────────

function useNowWorker(intervalMs: number): number {
  const [now, setNow] = useState<number>(() => Date.now());
  const mountedRef = useRef(true);
  const lastTickRef = useRef<number>(Date.now());
  const watchdogRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;

    const worker = ensureWorker();
    if (!worker) return;

    const onTick: TickListener = (ts: number) => {
      if (!mountedRef.current) return;
      lastTickRef.current = ts;
      setNow(ts);
    };

    tickListeners.add(onTick);
    activeIntervals.add(intervalMs);
    syncWorkerInterval();

    setNow(Date.now());

    const watchdogMs = Math.max(intervalMs * 3, 5000);
    watchdogRef.current = window.setInterval(() => {
      if (mountedRef.current && Date.now() - lastTickRef.current > watchdogMs) {
        setNow(Date.now());
      }
    }, watchdogMs);

    return () => {
      mountedRef.current = false;
      tickListeners.delete(onTick);
      activeIntervals.delete(intervalMs);
      syncWorkerInterval();
      if (watchdogRef.current !== null) {
        window.clearInterval(watchdogRef.current);
        watchdogRef.current = null;
      }
    };
  }, [intervalMs]);

  return now;
}

// ─── Fallback: main-thread setInterval ──────────────────────────────────────

const MAX_JUMP_MS = 30_000;
const HIDDEN_INTERVAL_MS = 10_000;

function useNowFallback(intervalMs: number): number {
  const [now, setNow] = useState<number>(() => Date.now());
  const lastTickRef = useRef<number>(Date.now());
  const idRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const real = Date.now();
      const delta = real - lastTickRef.current;
      lastTickRef.current = real;
      if (delta > MAX_JUMP_MS) {
        setNow(real);
        return;
      }
      setNow(real);
    };

    const effectiveInterval = () =>
      document.visibilityState === "hidden" ? HIDDEN_INTERVAL_MS : intervalMs;

    const restart = () => {
      if (idRef.current !== null) window.clearInterval(idRef.current);
      idRef.current = window.setInterval(tick, effectiveInterval());
    };

    const onVisibility = () => {
      restart();
      if (document.visibilityState === "visible") tick();
    };

    restart();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (idRef.current !== null) window.clearInterval(idRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervalMs]);

  return now;
}

// ─── HMR cleanup (development only) ─────────────────────────────────────────
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (sharedWorker) {
      sharedWorker.terminate();
      sharedWorker = null;
    }
    tickListeners.clear();
    activeIntervals.clear();
  });
}

// ─── Public export ───────────────────────────────────────────────────────────
export const useNow = (intervalMs = 1000): number =>
  typeof Worker !== "undefined" ? useNowWorker(intervalMs) : useNowFallback(intervalMs);
