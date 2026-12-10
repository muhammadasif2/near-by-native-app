import { configureStore, createSlice } from '@reduxjs/toolkit';
import { DEFAULT_RADIUS_METERS } from '@/lib/constants';

const defaults = { radius: DEFAULT_RADIUS_METERS, sort: 'distance', minRating: 0, openNow: false, maxPrice: 0 };

export const initialState = {
  hydrated: false,
  /** coords of the device, only ever from an explicit permission grant */
  device: null,
  /** where results are searched; device position, a searched city, or the moved map */
  center: null,
  label: null,
  locationStatus: 'idle', // idle | locating | ready | denied | unavailable | timeout | unsupported
  filters: defaults,
  theme: 'system',
  view: 'map',
};

const slice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    hydrated(state, { payload }) {
      state.hydrated = true;
      if (payload.filters) state.filters = { ...defaults, ...payload.filters };
      if (payload.theme) state.theme = payload.theme;
      if (payload.center) {
        state.center = payload.center;
        state.label = payload.label;
      }
    },
    locating(state) {
      state.locationStatus = 'locating';
    },
    located(state, { payload }) {
      state.locationStatus = 'ready';
      state.device = payload;
      state.center = payload;
      state.label = null;
    },
    locationFailed(state, { payload }) {
      state.locationStatus = payload;
    },
    movedTo(state, { payload }) {
      state.center = payload.center;
      state.label = payload.label ?? null;
    },
    setFilters(state, { payload }) {
      Object.assign(state.filters, payload);
    },
    setTheme(state, { payload }) {
      state.theme = payload;
    },
    setView(state, { payload }) {
      state.view = payload;
    },
  },
});

export const actions = slice.actions;
export const makeStore = () => configureStore({ reducer: { app: slice.reducer } });
