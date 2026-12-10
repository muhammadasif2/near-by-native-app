// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Provider } from 'react-redux';
import { safeNext } from '@/client/forms';
import { actions, makeStore } from '@/client/store';
import LocationNotice from '@/components/LocationNotice';
import PlaceCard from '@/components/PlaceCard';

afterEach(() => {
  cleanup();
  delete navigator.geolocation;
});

const place = {
  ref: 'osm:node/1',
  name: 'City Pharmacy',
  address: { formatted: 'Main Road' },
  distanceMeters: 1500,
  rating: null,
  ratingCount: 0,
  priceLevel: null,
  openNow: null,
  featured: false,
};

describe('PlaceCard', () => {
  it('shows distance and does not invent a rating or open status', () => {
    render(<PlaceCard place={place} />);
    expect(screen.getByText('1.5 km')).toBeTruthy();
    expect(screen.queryByText(/Open|Closed/)).toBeNull();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/place?ref=osm%3Anode%2F1');
  });
});

function renderNotice(store = makeStore()) {
  render(
    <Provider store={store}>
      <LocationNotice />
    </Provider>,
  );
  return store;
}

function stubGeolocation(errorCode) {
  window.isSecureContext = true;
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition: (_ok, fail) => fail({ code: errorCode }) },
  });
}

describe('location states', () => {
  it.each([
    [1, 'denied', /blocked/],
    [2, 'unavailable', /GPS/],
    [3, 'timeout', /too long/],
  ])('explains geolocation error %i', async (code, status, message) => {
    stubGeolocation(code);
    const store = renderNotice();
    fireEvent.click(screen.getByRole('button', { name: /use my location/i }));
    expect(store.getState().app.locationStatus).toBe(status);
    expect(screen.getByText(message)).toBeTruthy();
  });

  it('disappears once a position is known', () => {
    const store = makeStore();
    store.dispatch(actions.located({ latitude: 1, longitude: 2 }));
    renderNotice(store);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('post sign-in redirect', () => {
  it('only allows paths on this site', () => {
    expect(safeNext('/favorites')).toBe('/favorites');
    expect(safeNext('https://evil.example')).toBe('/');
    expect(safeNext('//evil.example')).toBe('/');
    expect(safeNext('/\\evil.example')).toBe('/');
  });
});
