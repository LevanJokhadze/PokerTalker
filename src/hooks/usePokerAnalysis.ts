"use client";

import { useCallback, useRef, useState } from "react";
import type { AnalyzeResponse, PokerTableState } from "@/types/poker";

interface UsePokerAnalysisResult {
  analyzeImage: (image: string) => Promise<PokerTableState | null>;
  data: PokerTableState | null;
  loading: boolean;
  error: string | null;
  reset: () => void;
}

export function usePokerAnalysis(): UsePokerAnalysisResult {
  const [data, setData] = useState<PokerTableState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  const analyzeImage = useCallback(
    async (image: string): Promise<PokerTableState | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image }),
          signal: controller.signal,
        });

        const body = (await res.json().catch(() => null)) as AnalyzeResponse | null;

        if (!body) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        if (!body.ok) {
          throw new Error(body.error || `Request failed with status ${res.status}`);
        }

        setData(body.data);
        return body.data;
      } catch (err) {
        if ((err as Error).name === "AbortError") return null;
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        return null;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setLoading(false);
      }
    },
    [],
  );

  return { analyzeImage, data, loading, error, reset };
}
