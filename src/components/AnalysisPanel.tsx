"use client";

import type { PokerTableState } from "@/types/poker";

interface AnalysisPanelProps {
  data: PokerTableState | null;
  loading: boolean;
  error: string | null;
}

export default function AnalysisPanel({ data, loading, error }: AnalysisPanelProps) {
  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-6 dark:border-neutral-800 dark:bg-neutral-900">
        <Spinner />
        <span className="text-sm text-neutral-600 dark:text-neutral-300">
          Analyzing table state…
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
      >
        <div className="font-medium">Analysis failed</div>
        <div className="mt-1 break-words">{error}</div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Table State</h3>
        <div className="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          {data.stage && <Badge label={`Stage: ${data.stage}`} />}
          {data.confidence != null && (
            <Badge label={`Confidence: ${(data.confidence * 100).toFixed(0)}%`} />
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Pot" value={data.pot ?? "—"} />
        <Stat label="Players" value={data.players.length} />
        <Stat
          label="Community"
          value={data.communityCards.length ? data.communityCards.join(" ") : "—"}
        />
        <Stat
          label="Hole Cards"
          value={data.holeCards.length ? data.holeCards.join(" ") : "—"}
        />
      </div>

      {data.players.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-neutral-500 dark:text-neutral-400">
              <tr>
                <th className="py-2 pr-3 font-medium">Name</th>
                <th className="py-2 pr-3 font-medium">Chips</th>
                <th className="py-2 pr-3 font-medium">Bet</th>
                <th className="py-2 pr-3 font-medium">Dealer</th>
                <th className="py-2 font-medium">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {data.players.map((p, i) => (
                <tr key={i} className="text-neutral-700 dark:text-neutral-200">
                  <td className="py-2 pr-3">{p.name ?? "—"}</td>
                  <td className="py-2 pr-3">{p.chips ?? "—"}</td>
                  <td className="py-2 pr-3">{p.currentBet ?? "—"}</td>
                  <td className="py-2 pr-3">{boolDot(p.isDealer)}</td>
                  <td className="py-2">{boolDot(p.isActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <details className="rounded-lg bg-neutral-50 dark:bg-neutral-950">
        <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
          Raw JSON
        </summary>
        <pre className="overflow-x-auto px-3 pb-3 text-xs leading-relaxed text-neutral-800 dark:text-neutral-200">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-neutral-50 px-3 py-2 dark:bg-neutral-950">
      <div className="text-[10px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-medium text-neutral-900 dark:text-neutral-100">
        {value}
      </div>
    </div>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
      {label}
    </span>
  );
}

function boolDot(value: boolean | null) {
  if (value === null) return <span className="text-neutral-400">—</span>;
  return value ? (
    <span className="text-emerald-600 dark:text-emerald-400">●</span>
  ) : (
    <span className="text-neutral-300 dark:text-neutral-600">○</span>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-blue-600 dark:border-neutral-700 dark:border-t-blue-400"
    />
  );
}
