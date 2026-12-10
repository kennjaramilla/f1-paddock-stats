import { describe, expect, it } from 'vitest';
import { finishTone, visitLabel, visitShort } from './trackRecord';

const visit = (position: number | null, positionText = String(position), grid = 4) => ({ season: 2019, position, positionText, grid });

describe('finishTone', () => {
  it('groups finishes into win, podium, points, other finish and out', () => {
    expect([1, 3, 10, 11].map((p) => finishTone(visit(p)))).toEqual(['win', 'podium', 'points', 'finish']);
    expect(finishTone(visit(null, 'R'))).toBe('out');
  });
});

describe('visitShort', () => {
  it('shows the position, or a short code for unclassified results', () => {
    expect(visitShort(visit(7))).toBe('7');
    expect(visitShort(visit(null, 'R'))).toBe('DNF');
    expect(visitShort(visit(null, 'D'))).toBe('DSQ');
    expect(visitShort(visit(null, 'Z'))).toBe('Z');
  });
});

describe('visitLabel', () => {
  it('reads the season, result and grid slot', () => {
    expect(visitLabel(visit(2))).toBe('2019: 2nd from 4th on the grid');
    expect(visitLabel(visit(null, 'R', 0))).toBe('2019: retired from the pit lane');
  });
});
