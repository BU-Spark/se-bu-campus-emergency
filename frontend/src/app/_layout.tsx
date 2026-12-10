import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';

import { LocationProvider } from '@/hooks/use-current-location';
import { useWelcome, WelcomeProvider } from '@/hooks/use-welcome';

export default function RootLayout() {
  return (
    <WelcomeProvider>
      <AfterWelcome>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#f6f7f9' } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
          <Stack.Screen name="emergency/[id]" />
          <Stack.Screen name="contacts" />
          <Stack.Screen name="aeds" />
        </Stack>
      </AfterWelcome>
    </WelcomeProvider>
  );
}

/** Location is looked up only once the welcome screen is done, so its permission prompt follows it. */
function AfterWelcome({ children }: { children: ReactNode }) {
  const { state } = useWelcome();
  return <LocationProvider enabled={state === 'seen'}>{children}</LocationProvider>;
}
