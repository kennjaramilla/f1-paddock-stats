import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SeasonDetail } from '@/lib/types';
import { paddockApi } from '@/store/api';
import { makeStore, type AppStore } from '@/store/store';
import { standingsViewChanged } from '@/store/uiSlice';
import { seasonResults } from '@/test/fixtures';
import { SeasonResultsGrid } from './SeasonResultsGrid';

const session = vi.hoisted(() => ({ role: 'analyst' }));
vi.mock('@/store/authApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/store/authApi')>()),
  useSession: () => ({ user: null, loading: false, can: (role: string) => role === 'viewer' || session.role === 'analyst' }),
}));
vi.mock('./Providers', () => ({ useResolvedTheme: () => 'light' }));

const season = {
  year: 2016, inProgress: false, races: [], reconciliation: { matches: true, checked: 2, officialRound: 3, mismatches: [] },
  drivers: [
    { driverId: 'hamilton', code: 'HAM', name: 'Lewis Hamilton', constructorId: 'mercedes', cumulative: [] },
    { driverId: 'rosberg', code: 'ROS', name: 'Nico Rosberg', constructorId: 'mercedes', cumulative: [] },
  ],
  constructors: [{ constructorId: 'mercedes', name: 'Mercedes', cumulative: [] }],
} as unknown as SeasonDetail;

describe('SeasonResultsGrid', () => {
  let store: AppStore;
  beforeEach(async () => {
    localStorage.clear();
    store = makeStore();
    await store.dispatch(paddockApi.util.upsertQueryData('getSeason', 2016, season));
    await store.dispatch(paddockApi.util.upsertQueryData('getSeasonResults', [2016], [seasonResults[0]]));
  });
  const renderGrid = () => render(<Provider store={store}><SeasonResultsGrid season={season} /></Provider>);

  it('shows a locked card to viewers', () => {
    session.role = 'viewer';
    renderGrid();
    expect(screen.getByTestId('results-grid-locked')).toHaveTextContent('Requires Analyst role');
    expect(screen.queryByRole('region', { name: 'Results grid' })).not.toBeInTheDocument();
  });

  it('shows the grid to analysts and follows a driver from the teams view', async () => {
    session.role = 'analyst';
    store.dispatch(standingsViewChanged('constructors'));
    renderGrid();
    expect(screen.getByRole('region', { name: 'Results grid' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Nico Rosberg/ }));
    expect(store.getState().ui).toMatchObject({ standingsView: 'drivers', highlighted: 'rosberg' });
    expect(screen.getByRole('button', { name: /Nico Rosberg/ })).toHaveAttribute('aria-pressed', 'true');
  });
});
