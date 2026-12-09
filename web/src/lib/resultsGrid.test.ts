import { describe, expect, it } from 'vitest';
import { row, seasonResults } from '@/test/fixtures';
import { buildResultsGrid, gridCell } from './resultsGrid';
import type { SeasonDetail } from './types';

const season = {
  year: 2016,
  drivers: [
    { driverId: 'hamilton', code: 'HAM', name: 'Lewis Hamilton', constructorId: 'mercedes' },
    { driverId: 'rosberg', code: 'ROS', name: 'Nico Rosberg', constructorId: 'mercedes' },
    { driverId: 'max_verstappen', code: 'VER', name: 'Max Verstappen', constructorId: 'red_bull' },
    { driverId: 'massa', code: 'MAS', name: 'Felipe Massa', constructorId: 'williams' },
  ],
} as unknown as SeasonDetail;

describe('gridCell', () => {
  it('labels classified finishes and categorises them', () => {
    expect(gridCell(row('rosberg', 'mercedes', 1, 25), 'Australian Grand Prix')).toEqual({ label: '1', category: 'win', description: 'Australian: P1 from grid 1' });
    expect(gridCell(row('hamilton', 'mercedes', 3, 15), 'X').category).toBe('podium');
    expect(gridCell(row('massa', 'williams', 7, 6), 'X').category).toBe('points');
    expect(gridCell(row('massa', 'williams', 14), 'X').category).toBe('finish');
  });

  it('turns status codes into readable labels and notes pit lane starts', () => {
    const dnf = gridCell(row('hamilton', 'mercedes', 21, 0, 'R'), 'Spanish Grand Prix');
    expect(dnf).toEqual({ label: 'DNF', category: 'out', description: 'Spanish: DNF (Accident) from grid 21' });
    expect(gridCell({ ...row('massa', 'williams', 20, 0, 'D'), grid: 0 }, 'X').description).toBe('X: DSQ (Finished) from the pit lane');
    expect(gridCell(row('massa', 'williams', 20, 0, 'W'), 'X').label).toBe('DNS');
  });
});

describe('buildResultsGrid', () => {
  it('lays out every round in championship order and leaves gaps for missed races', () => {
    const grid = buildResultsGrid(season, seasonResults[0]);
    expect(grid.rounds.map((r) => r.label)).toEqual(['R1', 'R2', 'R3']);
    expect(grid.rows.map((r) => r.driverId)).toEqual(['hamilton', 'rosberg', 'max_verstappen']);
    expect(grid.rows[0].cells.map((c) => c?.label)).toEqual(['2', 'DNF', '1']);
    expect(grid.rows[2].cells.map((c) => c?.label ?? null)).toEqual([null, '1', null]);
  });
});
