import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { buildResultsGrid } from '@/lib/resultsGrid';
import type { SeasonDetail } from '@/lib/types';
import { seasonResults } from '@/test/fixtures';
import { ResultsGrid } from './ResultsGrid';

vi.mock('./Providers', () => ({ useResolvedTheme: () => 'light' }));

const season = {
  drivers: [
    { driverId: 'hamilton', code: 'HAM', name: 'Lewis Hamilton', constructorId: 'mercedes' },
    { driverId: 'rosberg', code: 'ROS', name: 'Nico Rosberg', constructorId: 'mercedes' },
    { driverId: 'max_verstappen', code: 'VER', name: 'Max Verstappen', constructorId: 'red_bull' },
  ],
} as unknown as SeasonDetail;
const grid = buildResultsGrid(season, seasonResults[0]);

describe('ResultsGrid', () => {
  it('renders a row per driver with readable results and descriptions', () => {
    render(<ResultsGrid grid={grid} focus={null} onFocus={() => {}} />);
    const table = within(screen.getByRole('region', { name: 'Results grid' }));
    expect(table.getAllByRole('row')).toHaveLength(4);
    const ham = table.getByRole('row', { name: /Lewis Hamilton/ });
    expect(within(ham).getByTitle('Spanish: DNF (Accident) from grid 21')).toHaveTextContent('DNF');
    expect(within(table.getByRole('row', { name: /Max Verstappen/ })).getAllByText('Did not race')).toHaveLength(2);
    expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('Not classified');
  });

  it('highlights a driver when their name is clicked', async () => {
    const onFocus = vi.fn();
    const { rerender } = render(<ResultsGrid grid={grid} focus={null} onFocus={onFocus} />);
    await userEvent.click(screen.getByRole('button', { name: /Nico Rosberg/ }));
    expect(onFocus).toHaveBeenCalledWith('rosberg');
    rerender(<ResultsGrid grid={grid} focus="rosberg" onFocus={onFocus} />);
    expect(screen.getByRole('button', { name: /Nico Rosberg/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('row', { name: /Nico Rosberg/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('row', { name: /Lewis Hamilton/ })).toHaveAttribute('aria-selected', 'false');
  });
});
