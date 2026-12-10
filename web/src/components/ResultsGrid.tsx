import { driverLabel, shortRace } from '@/lib/format';
import type { FinishCategory, ResultsGrid as Grid } from '@/lib/resultsGrid';
import { TeamSwatch } from './ui';

const CELL: Record<FinishCategory, string> = {
  win: 'bg-amber-300 font-bold text-amber-950',
  podium: 'bg-amber-100 font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-100',
  points: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100',
  finish: 'bg-surface-2 text-ink-2',
  out: 'bg-accent-soft text-[10px] font-semibold text-accent',
};

const LEGEND: [FinishCategory, string][] = [['win', 'Win'], ['podium', 'Podium'], ['points', 'Points'], ['finish', 'No points'], ['out', 'Not classified']];

/** Heatmap of race finishes: one row per driver, one column per round. Labels carry the result, colour only groups it. */
export function ResultsGrid({ grid, focus, onFocus }: { grid: Grid; focus: string | null; onFocus: (id: string) => void }) {
  return (
    <div>
      <div className="max-h-[560px] overflow-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label="Results grid" data-testid="results-grid">
        <table className="border-separate border-spacing-0.5 text-xs tabular">
          <caption className="sr-only">Race finish of every driver at every round</caption>
          <thead className="sticky top-0 z-10 bg-surface">
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-surface px-3 py-2 text-left text-sm">Driver</th>
              {grid.rounds.map((r) => (
                <th key={r.round} scope="col" className="min-w-8 px-1 py-2 text-center font-medium text-ink-3" title={r.name}>
                  {r.label}<span className="sr-only"> {shortRace(r.name)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((row) => (
              <tr key={row.driverId} aria-selected={focus === row.driverId} className={focus === row.driverId ? '[&>td]:ring-2 [&>td]:ring-accent [&>td]:ring-inset' : ''}>
                <th scope="row" className={`sticky left-0 px-3 py-0.5 text-left text-sm font-medium whitespace-nowrap ${focus === row.driverId ? 'bg-accent-soft' : 'bg-surface'}`}>
                  <button onClick={() => onFocus(row.driverId)} aria-pressed={focus === row.driverId} className="flex items-center gap-2 text-left hover:text-accent" title={row.name}>
                    <TeamSwatch constructorId={row.constructorId} />
                    {driverLabel(row)}
                    <span className="sr-only"> {row.name}</span>
                  </button>
                </th>
                {row.cells.map((c, i) =>
                  c ? (
                    <td key={i} className={`h-7 rounded text-center ${CELL[c.category]}`} title={c.description}>
                      {c.label}<span className="sr-only">, {c.description}</span>
                    </td>
                  ) : (
                    <td key={i}><span className="sr-only">Did not race</span></td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-label="Legend">
        {LEGEND.map(([category, label]) => (
          <li key={category} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={`inline-block h-3 w-4 rounded ${CELL[category]}`} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
