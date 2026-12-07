'use client';
import Link from 'next/link';
import { useState } from 'react';
import { plural } from '@/lib/format';
import { finishTone, visitLabel, visitShort, type FinishTone } from '@/lib/trackRecord';
import type { DriverCircuitRecord } from '@/lib/types';
import { isNotFound } from '@/store/api';
import { useGetDriverCircuitsQuery } from '@/store/driverCircuitsApi';
import { Card, ErrorState, Skeleton } from './ui';

const VISIBLE = 8;

// Text carries the result too, so colour is never the only cue.
const TONE: Record<FinishTone, string> = {
  win: 'bg-accent text-accent-ink font-bold',
  podium: 'bg-ink text-bg font-semibold',
  points: 'bg-surface-2 text-ink border border-line-strong',
  finish: 'text-ink-2 border border-line',
  out: 'text-ink-3 border border-dashed border-line-strong',
};

const LEGEND: { tone: FinishTone; label: string }[] = [
  { tone: 'win', label: 'Win' },
  { tone: 'podium', label: 'Podium' },
  { tone: 'points', label: 'Points' },
  { tone: 'finish', label: 'Outside the points' },
  { tone: 'out', label: 'Not classified' },
];

/** Every circuit a driver has raced at, best first, with one chip per start. */
export function TrackRecord({ driverId, familyName }: { driverId: string; familyName: string }) {
  const { data, error, refetch } = useGetDriverCircuitsQuery(driverId);
  const [showAll, setShowAll] = useState(false);

  if (error && !isNotFound(error)) return <ErrorState message="We couldn't load this driver's track record." onRetry={() => refetch()} />;
  if (error || data?.circuits.length === 0) return null;
  if (!data) return <Skeleton className="h-72 w-full rounded-2xl" label="Loading track record" />;

  const rows = showAll ? data.circuits : data.circuits.slice(0, VISIBLE);
  return (
    <Card
      title="Track record"
      actions={<span className="text-xs text-ink-3">{plural(data.circuits.length, 'circuit')}, ranked by wins, podiums, then average finish</span>}
    >
      <ol className="divide-y divide-line" aria-label={`${familyName}'s record by circuit`} data-cy="track-record">
        {rows.map((c) => <TrackRow key={c.circuitId} record={c} />)}
      </ol>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-3 text-xs text-ink-2" aria-label="Legend">
          {LEGEND.map((l) => (
            <li key={l.tone} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={`inline-block h-3 w-3 rounded-sm ${TONE[l.tone]}`} />
              {l.label}
            </li>
          ))}
        </ul>
        {data.circuits.length > VISIBLE && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink-2 hover:text-ink"
            data-cy="track-record-toggle"
          >
            {showAll ? 'Show fewer' : `Show all ${data.circuits.length} circuits`}
          </button>
        )}
      </div>
    </Card>
  );
}

function TrackRow({ record: c }: { record: DriverCircuitRecord }) {
  const summary = [
    plural(c.starts, 'start'),
    c.wins > 0 && plural(c.wins, 'win'),
    c.podiums > 0 && plural(c.podiums, 'podium'),
    c.averageFinish != null && `avg ${c.averageFinish.toFixed(1)}`,
  ].filter(Boolean).join(' · ');

  return (
    <li className="grid gap-2 py-3 sm:grid-cols-[minmax(0,14rem)_1fr_auto] sm:items-center sm:gap-4">
      <div className="min-w-0">
        <Link href={`/circuits/${c.circuitId}`} className="block truncate font-semibold hover:text-accent hover:underline">{c.name}</Link>
        {c.country && <span className="text-xs text-ink-3">{c.country}</span>}
      </div>
      <ol className="flex flex-wrap gap-1" aria-label={`Results at ${c.name}, oldest first`}>
        {c.visits.map((v) => (
          <li
            key={`${v.season}-${v.round}`}
            title={visitLabel(v)}
            aria-label={visitLabel(v)}
            className={`flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-xs tabular ${TONE[finishTone(v)]}`}
          >
            <span aria-hidden>{visitShort(v)}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-ink-2 tabular sm:text-right">{summary}</p>
    </li>
  );
}
