import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import AedScreen from '@/app/aeds';
import GuidanceScreen from '@/app/emergency/[id]';
import { useCurrentLocation, type CurrentLocation } from '@/hooks/use-current-location';
import { useAedBuildings, useEmergencyTypes, useGuidanceSteps } from '@/hooks/use-emergency-data';

jest.setTimeout(15000);

jest.mock('@/hooks/use-emergency-data', () => ({
  useAedBuildings: jest.fn(),
  useEmergencyTypes: jest.fn(),
  useGuidanceSteps: jest.fn(),
}));
jest.mock('@/hooks/use-current-location', () => ({ useCurrentLocation: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});
jest.mock('expo-image', () => ({ Image: () => null }));

const buildings = [
  {
    id: '501',
    name: 'Fitness and Recreation Center',
    address: '915 Commonwealth Avenue',
    campus: 'CRC',
    latitude: 42.35182,
    longitude: -71.116462,
    aeds: [
      { id: '501-01-111', floor: '01', room: '111', location_note: 'Inside Weight Room near 111', sort_order: 1 },
      { id: '501-B-B02', floor: 'B', room: 'B02', location_note: 'Near the pool entrance', sort_order: 2 },
    ],
  },
  {
    id: '627',
    name: '890 Commonwealth Avenue',
    address: '890 Commonwealth Avenue',
    campus: 'CRC',
    latitude: 42.350502,
    longitude: -71.115617,
    aeds: [{ id: '627-01-100', floor: '01', room: '100', location_note: 'Main lobby', sort_order: 1 }],
  },
  {
    id: '909',
    name: 'T-Bldg - Talbot Building',
    address: '715 Albany Street',
    campus: 'MED',
    latitude: 42.335781,
    longitude: -71.071689,
    aeds: [{ id: '909-01-100', floor: '01', room: '100', location_note: 'Outside the elevators', sort_order: 1 }],
  },
];
const ready = <T,>(data: T) => ({ data, loading: false, error: undefined, reload: jest.fn() });
const located = (campus?: 'CRC' | 'MED', latitude = 0, longitude = 0): CurrentLocation => ({
  status: 'ready',
  coords: { latitude, longitude, accuracy: 10 },
  campus,
  refresh: jest.fn(),
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useAedBuildings).mockReturnValue(ready(buildings));
  jest.mocked(useCurrentLocation).mockReturnValue({ status: 'loading', refresh: jest.fn() });
  jest.mocked(useEmergencyTypes).mockReturnValue(ready([]));
  jest.mocked(useGuidanceSteps).mockReturnValue(ready([]));
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

const step = (step_order: number, link: string | null) => ({
  id: step_order,
  section: null,
  step_order,
  title: `Step ${step_order}`,
  body: 'Body',
  link,
  contacts: [],
});

it('opens the AED finder from the step that links to it', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'medical' });
  jest.mocked(useGuidanceSteps).mockReturnValue(ready([step(1, null), step(2, '/aeds')]));
  await render(<GuidanceScreen />);
  expect(screen.getAllByRole('button', { name: 'Find an AED' })).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Find an AED' }));
  expect(router.push).toHaveBeenCalledWith('/aeds');
});

it('ignores step links to unknown screens', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'fire' });
  jest.mocked(useGuidanceSteps).mockReturnValue(ready([step(1, '/unknown')]));
  await render(<GuidanceScreen />);
  expect(screen.queryByRole('button', { name: 'Find an AED' })).toBeNull();
});

it('offers directions to a building once it is opened', async () => {
  await render(<AedScreen />);
  expect(screen.queryByRole('button', { name: 'Directions to 915 Commonwealth Avenue' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /Fitness and Recreation Center/ }));
  expect(screen.getByRole('button', { name: 'Directions to 915 Commonwealth Avenue' })).toBeTruthy();
});

it('lists buildings for the Charles River Campus and expands to show AED locations', async () => {
  await render(<AedScreen />);
  expect(screen.getByText('Fitness and Recreation Center')).toBeTruthy();
  expect(screen.getByText('2 AEDs')).toBeTruthy();
  expect(screen.queryByText('T-Bldg - Talbot Building')).toBeNull();
  // The address is only repeated when it differs from the building name.
  expect(screen.getAllByText('890 Commonwealth Avenue')).toHaveLength(1);

  expect(screen.queryByText('Inside Weight Room near 111')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /Fitness and Recreation Center/ }));
  expect(screen.getByText('Inside Weight Room near 111')).toBeTruthy();
  expect(screen.getByText('Floor 1 · Room 111')).toBeTruthy();
  expect(screen.getByText('Basement · Room B02')).toBeTruthy();
});

it('leaves out the room when an AED has no room number', async () => {
  jest.mocked(useAedBuildings).mockReturnValue(
    ready([
      {
        id: 'met-1010-commonwealth',
        name: 'Metropolitan College (MET)',
        address: '1010 Commonwealth Avenue',
        campus: 'CRC',
        latitude: 42.351332,
        longitude: -71.120843,
        aeds: [
          {
            id: 'met-1010-commonwealth-01',
            floor: '01',
            room: '',
            location_note: 'First floor lobby by the elevator',
            sort_order: 1,
          },
        ],
      },
    ])
  );
  await render(<AedScreen />);
  await fireEvent.press(screen.getByRole('button', { name: /Metropolitan College/ }));
  expect(screen.getByText('First floor lobby by the elevator')).toBeTruthy();
  expect(screen.getByText('Floor 1')).toBeTruthy();
  expect(screen.queryByText(/Room/)).toBeNull();
});

it('selects the campus from the user location, and lets the user change it', async () => {
  jest.mocked(useCurrentLocation).mockReturnValue(located('MED'));
  await render(<AedScreen />);
  expect(screen.getByText('T-Bldg - Talbot Building')).toBeTruthy();
  expect(screen.queryByText('Fitness and Recreation Center')).toBeNull();

  await fireEvent.press(screen.getByRole('tab', { name: 'Charles River' }));
  expect(screen.getByText('Fitness and Recreation Center')).toBeTruthy();
});

it('filters buildings by name or address', async () => {
  await render(<AedScreen />);
  await fireEvent.changeText(screen.getByLabelText('Search buildings'), 'fitness');
  expect(screen.getByText('Fitness and Recreation Center')).toBeTruthy();
  expect(screen.queryByText('890 Commonwealth Avenue')).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('Search buildings'), '890 comm');
  expect(screen.getByText('890 Commonwealth Avenue')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Search buildings'), 'nowhere');
  expect(screen.getByText('No buildings on this campus match "nowhere".')).toBeTruthy();
});

it('lists the closest buildings first, with their distance, once the location is known', async () => {
  // Outside 890 Commonwealth Avenue, about 140 m from FitRec.
  jest.mocked(useCurrentLocation).mockReturnValue(located('CRC', 42.3505, -71.1157));
  await render(<AedScreen />);
  const names = screen
    .getAllByRole('button', { name: /Commonwealth Avenue/ })
    .map((b) => b.props.accessibilityLabel)
    .filter((label) => !label.startsWith('Your current location')); // the header names the nearest building
  expect(names[0]).toMatch(/^890 Commonwealth Avenue, 10 m away/);
  expect(names[1]).toMatch(/^Fitness and Recreation Center, 915 Commonwealth Avenue, \d+ m away/);
  expect(screen.getByText(/Closest buildings are listed first/)).toBeTruthy();
});

it('opens on the building chosen from the home screen map', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ building: '909' });
  await render(<AedScreen />);
  expect(screen.getByRole('tab', { name: 'Medical' }).props.accessibilityState).toEqual({ selected: true });
  expect(screen.getByText('Outside the elevators')).toBeTruthy();
});

it('scrolls to the expanded map destination after building data loads, without repeatedly jumping', async () => {
  const scroll = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
  try {
    jest.mocked(useLocalSearchParams).mockReturnValue({ building: '909' });
    jest.mocked(useAedBuildings).mockReturnValue({ ...ready(buildings), data: undefined, loading: true });
    const view = await render(<AedScreen />);
    expect(scroll).not.toHaveBeenCalled();
    jest.mocked(useAedBuildings).mockReturnValue(ready(buildings));
    await view.rerender(<AedScreen />);
    expect(screen.getByText('Outside the elevators')).toBeTruthy();
    await fireEvent(screen.getByTestId('aed-building-909'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 900, width: 350, height: 180 } },
    });
    await waitFor(() => expect(scroll).toHaveBeenCalledWith({ y: 888, animated: false }));
    await fireEvent(screen.getByTestId('aed-building-909'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 910, width: 350, height: 180 } },
    });
    expect(scroll).toHaveBeenCalledTimes(1);
  } finally {
    scroll.mockRestore();
  }
});

it('clears old filters and expands the new building when the map destination changes', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ building: '501' });
  const view = await render(<AedScreen />);
  await fireEvent.changeText(screen.getByLabelText('Search buildings'), 'fitness');
  jest.mocked(useLocalSearchParams).mockReturnValue({ building: ['909'] });
  await view.rerender(<AedScreen />);
  expect(screen.getByLabelText('Search buildings').props.value).toBe('');
  expect(screen.getByRole('tab', { name: 'Medical' }).props.accessibilityState).toEqual({ selected: true });
  expect(screen.getByText('Outside the elevators')).toBeTruthy();
});

it('only offers the three BU campuses', async () => {
  await render(<AedScreen />);
  expect(screen.getByRole('tab', { name: 'Charles River' })).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Fenway' })).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Medical' })).toBeTruthy();
  expect(screen.getAllByRole('tab')).toHaveLength(3);
});

it('keeps MET searchable without coordinates and distinguishes missing AED data from no AEDs', async () => {
  jest.mocked(useAedBuildings).mockReturnValue(
    ready([
      ...buildings,
      {
        id: 'met-1010-commonwealth',
        name: 'Metropolitan College (MET)',
        address: '1010 Commonwealth Avenue',
        campus: 'CRC',
        latitude: null,
        longitude: null,
        aeds: [],
      },
    ])
  );
  jest.mocked(useCurrentLocation).mockReturnValue(located('CRC', 42.3505, -71.1157));
  await render(<AedScreen />);
  await fireEvent.changeText(screen.getByLabelText('Search buildings'), 'MET');
  expect(screen.getByText('Metropolitan College (MET)')).toBeTruthy();
  expect(screen.getByText('AED info pending')).toBeTruthy();
  expect(screen.queryByText('0 AEDs')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /Metropolitan College/ }));
  expect(screen.getByText(/No verified AED locations are currently listed/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Directions to 1010 Commonwealth Avenue' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Search buildings'), '1010');
  expect(screen.getByText('Metropolitan College (MET)')).toBeTruthy();
});
