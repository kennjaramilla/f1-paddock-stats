import { ordinal } from './format';
import type { CircuitVisit } from './types';

export type FinishTone = 'win' | 'podium' | 'points' | 'finish' | 'out';

/** Points go to the top 10 in every cached season (2014 on). */
export function finishTone(v: Pick<CircuitVisit, 'position'>): FinishTone {
  if (v.position == null) return 'out';
  if (v.position === 1) return 'win';
  if (v.position <= 3) return 'podium';
  if (v.position <= 10) return 'points';
  return 'finish';
}

const UNCLASSIFIED: Record<string, string> = { R: 'DNF', D: 'DSQ', E: 'DSQ', W: 'DNS', N: 'NC', F: 'DNQ' };
const UNCLASSIFIED_LONG: Record<string, string> = {
  R: 'retired', D: 'disqualified', E: 'excluded', W: 'withdrew', N: 'not classified', F: 'did not qualify',
};

/** Text inside a result chip: the finishing position, or a short code for an unclassified result. */
export const visitShort = (v: Pick<CircuitVisit, 'position' | 'positionText'>) =>
  v.position != null ? String(v.position) : (UNCLASSIFIED[v.positionText] ?? v.positionText);

/** Accessible name for a chip, e.g. "2019: 2nd from 4th on the grid". */
export function visitLabel(v: Pick<CircuitVisit, 'season' | 'position' | 'positionText' | 'grid'>): string {
  const result = v.position != null ? ordinal(v.position) : (UNCLASSIFIED_LONG[v.positionText] ?? v.positionText);
  const grid = v.grid > 0 ? ` from ${ordinal(v.grid)} on the grid` : ' from the pit lane';
  return `${v.season}: ${result}${grid}`;
}
