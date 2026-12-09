'use client';
import { useMemo } from 'react';
import { ROLE_LABEL } from '@/lib/auth/roles';
import { buildResultsGrid } from '@/lib/resultsGrid';
import type { SeasonDetail } from '@/lib/types';
import { useGetSeasonResultsQuery } from '@/store/api';
import { useSession } from '@/store/authApi';
import { selectSeasonFocus, selectUi } from '@/store/selectors';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { driverFollowed, highlightToggled } from '@/store/uiSlice';
import { ResultsGrid } from './ResultsGrid';
import { LockIcon } from './RoleGate';
import { Card, ErrorState, Skeleton } from './ui';

/** Season results grid; race-by-race results are Analyst data, so Viewers see a locked card instead. */
export function SeasonResultsGrid({ season }: { season: SeasonDetail }) {
  const { can, loading } = useSession();
  const dispatch = useAppDispatch();
  const view = useAppSelector(selectUi).standingsView;
  const focus = useAppSelector((s) => selectSeasonFocus(s, season.year));
  // Rows are drivers, so a click from the teams view switches to drivers first.
  const onFocus = (id: string) => dispatch(view === 'drivers' ? highlightToggled(id) : driverFollowed(id));
  const allowed = can('analyst');
  const { data, error, refetch } = useGetSeasonResultsQuery([season.year], { skip: !allowed });
  const grid = useMemo(() => (data ? buildResultsGrid(season, data[0]) : null), [season, data]);

  return (
    <Card title="Results grid">
      {loading ? (
        <Skeleton className="h-64" label="Loading results grid" />
      ) : !allowed ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center" data-testid="results-grid-locked">
          <LockIcon className="text-ink-3" />
          <p className="font-semibold">Requires {ROLE_LABEL.analyst} role</p>
          <p className="max-w-sm text-sm text-ink-2">Every driver&apos;s finish at every round, as a heatmap. Sign in with the Analyst demo account to see it.</p>
        </div>
      ) : error ? (
        <ErrorState message="We couldn't load this season's results." onRetry={() => refetch()} />
      ) : grid ? (
        <ResultsGrid grid={grid} focus={view === 'drivers' ? focus : null} onFocus={onFocus} />
      ) : (
        <Skeleton className="h-64" label="Loading results grid" />
      )}
    </Card>
  );
}
