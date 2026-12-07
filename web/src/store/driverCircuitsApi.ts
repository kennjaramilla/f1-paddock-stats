import type { DriverCircuits } from '@/lib/types';
import { paddockApi } from './api';

/** Feature endpoint injected into the shared API slice, so it shares the cache and the snapshot/live baseQuery. */
export const driverCircuitsApi = paddockApi.injectEndpoints({
  endpoints: (build) => ({
    getDriverCircuits: build.query<DriverCircuits, string>({ query: (id) => `drivers/${id}/circuits` }),
  }),
});

export const { useGetDriverCircuitsQuery } = driverCircuitsApi;
