import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { Redirect, router } from 'expo-router';
import { Text } from 'react-native';

import HomeScreen from '@/app/index';
import WelcomeScreen from '@/app/welcome';
import { LocationProvider } from '@/hooks/use-current-location';
import { WelcomeProvider } from '@/hooks/use-welcome';

jest.setTimeout(15000);

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  Redirect: jest.fn(() => null),
}));
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));
jest.mock('@/hooks/use-emergency-data', () => ({
  useEmergencyTypes: () => ({ data: [], loading: false, error: undefined, reload: jest.fn() }),
  useAedBuildings: () => ({ data: [], loading: false, error: undefined, reload: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});
jest.mock('expo-image', () => ({ Image: () => null }));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

const home = () => (
  <WelcomeProvider>
    <HomeScreen />
  </WelcomeProvider>
);

it('sends a first-time user to the welcome screen', async () => {
  await render(home());
  await waitFor(() => expect(Redirect).toHaveBeenCalledWith(expect.objectContaining({ href: '/welcome' }), undefined));
});

it('goes straight to the home screen once the welcome has been seen', async () => {
  await AsyncStorage.setItem('welcome-seen', '1');
  await render(home());
  expect(await screen.findByText('Select an Emergency')).toBeTruthy();
  expect(Redirect).not.toHaveBeenCalled();
});

it('remembers the welcome after "Get started" and opens the home screen', async () => {
  await render(
    <WelcomeProvider>
      <WelcomeScreen />
    </WelcomeProvider>
  );
  expect(screen.getByText('Welcome to the BU Emergency Guidance App')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Get started' }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  expect(await AsyncStorage.getItem('welcome-seen')).toBe('1');
});

it('does not ask for location until the welcome screen is done', async () => {
  const location = jest.mocked(Location);
  location.getForegroundPermissionsAsync.mockResolvedValue({
    status: 'denied',
    canAskAgain: true,
    granted: false,
    expires: 'never',
  } as Location.LocationPermissionResponse);
  location.requestForegroundPermissionsAsync.mockResolvedValue({
    status: 'denied',
    canAskAgain: false,
    granted: false,
    expires: 'never',
  } as Location.LocationPermissionResponse);
  const view = await render(
    <LocationProvider enabled={false}>
      <Text>App</Text>
    </LocationProvider>
  );
  expect(location.getForegroundPermissionsAsync).not.toHaveBeenCalled();
  await view.rerender(
    <LocationProvider enabled>
      <Text>App</Text>
    </LocationProvider>
  );
  await waitFor(() => expect(location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1));
});
