import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking } from 'react-native';

import HomeScreen from '@/app/index';
import GuidanceScreen from '@/app/emergency/[id]';
import ContactsScreen from '@/app/contacts';
import { useContacts, useEmergencyTypes, useGuidanceSteps } from '@/hooks/use-emergency-data';

// React Native's first render can exceed Jest's default timeout on Windows.
jest.setTimeout(15000);

jest.mock('@/hooks/use-emergency-data', () => ({
  // The home screen's nearby-buildings card stays hidden while buildings load (covered in nearby.test.tsx).
  useAedBuildings: () => ({ data: undefined, loading: true, error: undefined, reload: jest.fn() }),
  useContacts: jest.fn(),
  useEmergencyTypes: jest.fn(),
  useGuidanceSteps: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: () => ({ id: 'fire' }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});
jest.mock('expo-image', () => ({ Image: () => null }));

const types = [
  { id: 'fire', name: 'Fire', sort_order: 1 },
  { id: 'medical', name: 'Medical Emergencies', sort_order: 2 },
  { id: 'hazardous-spill', name: 'Hazardous Materials / Spill', sort_order: 3 },
  { id: 'violence', name: 'Violence', sort_order: 4 },
  { id: 'suspicious-package', name: 'Suspicious Package / Bomb Threat', sort_order: 5 },
  { id: 'utilities', name: 'Utilities Failure', sort_order: 6 },
  { id: 'weather', name: 'Extreme Weather', sort_order: 7 },
];
const contacts = [
  {
    id: 'shared',
    name: 'Shared contact',
    phone: '2025550100',
    campus: 'ALL',
    description: 'Test fixture',
    address: null,
    sort_order: 1,
    emergencies: [],
  },
  {
    id: 'crc',
    name: 'CRC contact',
    phone: '+12025550101',
    campus: 'CRC',
    description: 'Test fixture',
    address: null,
    sort_order: 2,
    emergencies: [],
  },
  {
    id: 'med',
    name: 'MED contact',
    phone: '+12025550102',
    campus: 'MED',
    description: 'Test fixture',
    address: null,
    sort_order: 3,
    emergencies: [],
  },
];
const ready = <T,>(data: T) => ({ data, loading: false, error: undefined, reload: jest.fn() });
const mockTypes = jest.mocked(useEmergencyTypes);
const mockSteps = jest.mocked(useGuidanceSteps);
const mockContacts = jest.mocked(useContacts);

beforeEach(() => {
  jest.clearAllMocks();
  mockTypes.mockReturnValue(ready(types));
  mockSteps.mockReturnValue(
    ready([
      {
        id: 1,
        section: 'Example section',
        step_order: 1,
        title: 'First step',
        body: 'First body',
        link: null,
        contacts: [],
      },
      {
        id: 2,
        section: 'Example section',
        step_order: 2,
        title: 'Second step',
        body: 'Second body',
        link: null,
        contacts: [],
      },
    ])
  );
  mockContacts.mockReturnValue(ready(contacts));
});
afterEach(() => jest.restoreAllMocks());

it('shows all seven categories and navigates using the backend ID', async () => {
  await render(<HomeScreen />);
  expect(screen.getAllByRole('button', { name: /^View .* guidance$/ })).toHaveLength(7);
  await fireEvent.press(screen.getByRole('button', { name: 'View Hazardous Materials / Spill guidance' }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/emergency/[id]', params: { id: 'hazardous-spill' } });
  await fireEvent.press(screen.getByRole('button', { name: 'Call for help — view contacts' }));
  expect(router.push).toHaveBeenCalledWith('/contacts');
});

it.each([
  ['home', HomeScreen, mockTypes],
  ['guidance', GuidanceScreen, mockSteps],
  ['contacts', ContactsScreen, mockContacts],
] as const)('%s shows loading and a retry action on failure', async (_name, Component, hook) => {
  const reload = jest.fn();
  hook.mockReturnValue({ data: undefined, loading: true, error: undefined, reload });
  const view = await render(<Component />);
  expect(screen.getByText('Loading…')).toBeTruthy();
  hook.mockReturnValue({ data: undefined, loading: false, error: new Error('offline'), reload });
  await view.rerender(<Component />);
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(reload).toHaveBeenCalledTimes(1);
});

it('loads the routed scenario, groups its instructions by section, and always shows each step', async () => {
  await render(<GuidanceScreen />);
  expect(mockSteps).toHaveBeenCalledWith('fire');
  expect(screen.getByRole('header', { name: 'Example section' })).toBeTruthy();
  expect(screen.getByText('2 steps')).toBeTruthy();
  const titles = screen.getAllByText(/ step$/).map((title) => title.props.children);
  expect(titles).toEqual(['First step', 'Second step']);
  expect(screen.getByText('First body')).toBeTruthy();
  expect(screen.getByText('Second body')).toBeTruthy();
  // One section: nothing to jump between.
  expect(screen.queryByText('In this guide')).toBeNull();
});

it('shows an empty state for a scenario without instructions', async () => {
  mockSteps.mockReturnValue(ready([]));
  await render(<GuidanceScreen />);
  expect(screen.getByText('No guidance is available for this category.')).toBeTruthy();
});

it('renders guidance without requesting the emergency category list', async () => {
  mockTypes.mockImplementation(() => {
    throw new Error('Guidance must not fetch the category list');
  });
  await render(<GuidanceScreen />);
  expect(screen.getByRole('header', { name: 'Fire' })).toBeTruthy();
  expect(screen.getByText('First body')).toBeTruthy();
  expect(mockTypes).not.toHaveBeenCalled();
});

it('filters contacts by campus while keeping shared contacts', async () => {
  await render(<ContactsScreen />);
  expect(screen.getByText('CRC contact')).toBeTruthy();
  expect(screen.queryByText('MED contact')).toBeNull();
  await fireEvent.press(screen.getByRole('tab', { name: 'Medical Campus' }));
  expect(screen.getByText('MED contact')).toBeTruthy();
  expect(screen.getByText('Shared contact')).toBeTruthy();
  expect(screen.queryByText('CRC contact')).toBeNull();
});

it('never dials on selection or cancel, and only dials after confirmation', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<ContactsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Call CRC contact, (202) 555-0101' }));
  expect(screen.getByText('CONFIRM CALL')).toBeTruthy();
  expect(openURL).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(openURL).not.toHaveBeenCalled();
  expect(screen.queryByText('CONFIRM CALL')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Call CRC contact, (202) 555-0101' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Call Now' }));
  await waitFor(() => expect(openURL).toHaveBeenCalledWith('tel:+12025550101'));
  expect(openURL).toHaveBeenCalledTimes(1);
});

it('shows a useful message when the phone app cannot open', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('unavailable'));
  await render(<ContactsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Call CRC contact, (202) 555-0101' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Call Now' }));
  await waitFor(() => expect(screen.getByText(/Unable to open the phone app/)).toBeTruthy());
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
});

it('restarts step numbers at each section', async () => {
  mockSteps.mockReturnValue(
    ready([
      {
        id: 1,
        section: 'Workplace Violence',
        step_order: 1,
        title: 'Secure',
        body: 'Secure your area.',
        link: null,
        contacts: [],
      },
      {
        id: 2,
        section: 'Workplace Violence',
        step_order: 2,
        title: 'Alert',
        body: 'Call BUPD.',
        link: null,
        contacts: [],
      },
      {
        id: 3,
        section: 'Active Shooter',
        step_order: 3,
        title: 'Run',
        body: 'Escape if possible.',
        link: null,
        contacts: [],
      },
      {
        id: 4,
        section: 'Active Shooter',
        step_order: 4,
        title: 'Hide',
        body: 'Find a place out of sight.',
        link: null,
        contacts: [],
      },
    ])
  );
  await render(<GuidanceScreen />);
  expect(screen.getAllByText(/^[0-9]+$/).map((number) => number.props.children)).toEqual([1, 2, 1, 2]);
  expect(screen.getByRole('header', { name: 'Workplace Violence' })).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Active Shooter' })).toBeTruthy();
});

it('offers a button for each section that scrolls to it', async () => {
  mockSteps.mockReturnValue(
    ready([
      {
        id: 1,
        section: 'Suspicious Package',
        step_order: 1,
        title: 'Do not touch',
        body: 'Leave it.',
        link: null,
        contacts: [],
      },
      {
        id: 2,
        section: 'Telephoned Bomb Threat',
        step_order: 2,
        title: 'Do not hang up',
        body: 'Stay calm.',
        link: null,
        contacts: [],
      },
    ])
  );
  await render(<GuidanceScreen />);
  expect(screen.getByText('In this guide')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Jump to Suspicious Package' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Jump to Telephoned Bomb Threat' }));
});

it('lists emergencies in the order the database returns them (sort_order)', async () => {
  mockTypes.mockReturnValue(
    ready([
      { id: 'weather', name: 'Extreme Weather', sort_order: 1 },
      { id: 'fire', name: 'Fire', sort_order: 2 },
    ])
  );
  await render(<HomeScreen />);
  expect(screen.getAllByRole('button', { name: /guidance$/ }).map((b) => b.props.accessibilityLabel)).toEqual([
    'View Extreme Weather guidance',
    'View Fire guidance',
  ]);
});
