import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DriverCircuitRecord, DriverCircuits } from '@/lib/types';
import { TrackRecord } from './TrackRecord';

const circuit = (i: number): DriverCircuitRecord => ({
  circuitId: `c${i}`, name: `Circuit ${i}`, country: 'Testland', starts: 2, wins: i === 0 ? 1 : 0, podiums: i === 0 ? 1 : 0,
  bestFinish: 1, averageFinish: 4.5,
  visits: [
    { season: 2019, round: 1, constructorId: 'mercedes', grid: 3, position: i === 0 ? 1 : 8, positionText: i === 0 ? '1' : '8' },
    { season: 2020, round: 1, constructorId: 'mercedes', grid: 0, position: null, positionText: 'R' },
  ],
});

let data: DriverCircuits | undefined;
vi.mock('@/store/driverCircuitsApi', () => ({ useGetDriverCircuitsQuery: () => ({ data, error: undefined, refetch: vi.fn() }) }));

describe('TrackRecord', () => {
  it('lists the best circuits first with a labelled chip per start, and expands to all', async () => {
    data = { driverId: 'hamilton', circuits: Array.from({ length: 10 }, (_, i) => circuit(i)) };
    render(<TrackRecord driverId="hamilton" familyName="Hamilton" />);

    const list = screen.getByRole('list', { name: "Hamilton's record by circuit" });
    expect(within(list).getAllByRole('link')).toHaveLength(8);
    const first = screen.getByRole('list', { name: 'Results at Circuit 0, oldest first' });
    expect(within(first).getByLabelText('2019: 1st from 3rd on the grid')).toHaveTextContent('1');
    expect(within(first).getByLabelText('2020: retired from the pit lane')).toHaveTextContent('DNF');
    expect(screen.getByText('2 starts · 1 win · 1 podium · avg 4.5')).toBeInTheDocument();

    const toggle = screen.getByRole('button', { name: 'Show all 10 circuits' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(within(list).getAllByRole('link')).toHaveLength(10);
    expect(screen.getByRole('button', { name: 'Show fewer' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders nothing for a driver without starts', () => {
    data = { driverId: 'reserve', circuits: [] };
    const { container } = render(<TrackRecord driverId="reserve" familyName="Reserve" />);
    expect(container).toBeEmptyDOMElement();
  });
});
