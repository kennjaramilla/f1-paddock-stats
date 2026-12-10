import { shortRace } from './format';
import type { ResultRow, SeasonDetail, SeasonResults } from './types';

export type FinishCategory = 'win' | 'podium' | 'points' | 'finish' | 'out';

export interface GridCell { label: string; category: FinishCategory; description: string }
export interface GridRow { driverId: string; code: string | null; name: string; constructorId: string; cells: (GridCell | null)[] }
export interface ResultsGrid { rounds: { round: number; label: string; name: string }[]; rows: GridRow[] }

const CODES: Record<string, string> = { R: 'DNF', D: 'DSQ', W: 'DNS', N: 'NC', E: 'EX', F: 'DNQ' };

/** One race result as a short label plus a category, so the grid never relies on colour alone. */
export function gridCell(row: ResultRow, raceName: string): GridCell {
  const classified = /^\d+$/.test(row.positionText);
  const label = classified ? row.positionText : CODES[row.positionText] ?? row.positionText;
  const category: FinishCategory = !classified ? 'out'
    : row.position === 1 ? 'win'
    : row.position <= 3 ? 'podium'
    : row.points > 0 ? 'points'
    : 'finish';
  const start = row.grid > 0 ? `from grid ${row.grid}` : 'from the pit lane';
  const outcome = classified ? `P${row.position}` : `${label}${row.status ? ` (${row.status})` : ''}`;
  return { label, category, description: `${shortRace(raceName)}: ${outcome} ${start}` };
}

/** Every driver's race finish at every round, in championship order. Sprints are left out. */
export function buildResultsGrid(season: SeasonDetail, results: SeasonResults): ResultsGrid {
  const races = [...results.races].sort((a, b) => a.round - b.round);
  const byDriver = new Map<string, (GridCell | null)[]>();
  races.forEach((race, i) => {
    for (const row of race.race) {
      const cells = byDriver.get(row.driverId) ?? Array<GridCell | null>(races.length).fill(null);
      cells[i] = gridCell(row, race.name);
      byDriver.set(row.driverId, cells);
    }
  });
  return {
    rounds: races.map((r) => ({ round: r.round, label: `R${r.round}`, name: r.name })),
    rows: season.drivers
      .filter((d) => byDriver.has(d.driverId))
      .map((d) => ({ driverId: d.driverId, code: d.code, name: d.name, constructorId: d.constructorId, cells: byDriver.get(d.driverId)! })),
  };
}
