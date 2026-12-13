import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';

import { loadWithFallback, useOffline } from '@/lib/offline';

const bundled = { generatedAt: '2026-12-01T00:00:00.000Z', data: ['built-in'] };
const saved = (savedAt: string, data: string[]) =>
  AsyncStorage.setItem('offline:items', JSON.stringify({ savedAt, data }));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

it('returns server data and saves a copy on the device', async () => {
  await expect(loadWithFallback('items', async () => ['fresh'], bundled)).resolves.toEqual(['fresh']);
  const copy = JSON.parse((await AsyncStorage.getItem('offline:items'))!);
  expect(copy.data).toEqual(['fresh']);
});

it('falls back to the saved copy when the request fails', async () => {
  await saved('2026-12-05T00:00:00.000Z', ['saved']);
  const failing = () => Promise.reject(new Error('Network request failed'));
  await expect(loadWithFallback('items', failing, bundled)).resolves.toEqual(['saved']);
});

it('uses the built-in copy when there is no saved copy, or it is older', async () => {
  const failing = () => Promise.reject(new Error('Network request failed'));
  await expect(loadWithFallback('items', failing, bundled)).resolves.toEqual(['built-in']);
  await saved('2026-11-01T00:00:00.000Z', ['old']);
  await expect(loadWithFallback('items', failing, bundled)).resolves.toEqual(['built-in']);
});

it('stops waiting for a slow server after the timeout', async () => {
  const never = () => new Promise<string[]>(() => undefined);
  await expect(loadWithFallback('items', never, bundled, 10)).resolves.toEqual(['built-in']);
});

it('reports offline while showing fallback data, and online again after a success', async () => {
  const { result } = await renderHook(() => useOffline());
  await act(() => loadWithFallback('items', () => Promise.reject(new Error('down')), bundled));
  expect(result.current).toBe(true);
  await act(() => loadWithFallback('items', async () => ['fresh'], bundled));
  expect(result.current).toBe(false);
});
