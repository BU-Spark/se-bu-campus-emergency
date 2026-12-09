import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCurrentLocation, type CurrentLocation } from '@/hooks/use-current-location';
import { useAedBuildings } from '@/hooks/use-emergency-data';
import { campuses } from '@/lib/campus';
import { useOffline } from '@/lib/offline';
import { byDistance } from '@/lib/nearby';
import { EmergencyIcon } from './icon';

/**
 * Screen frame. The home screen (no `title`) gets the full header: app name and the user's location. Other
 * screens get a compact header with Back and their title, colored with `accent` when given (an
 * emergency's color on its guidance screen).
 */
export function EmergencyScreen({
  children,
  title,
  accent,
  help = true,
  emergency,
  scrollRef,
}: {
  children: ReactNode;
  /** Title of a screen opened from home; shows the compact header with a Back button. */
  title?: string;
  /** Background color of the compact header (white text). */
  accent?: string;
  help?: boolean;
  /** Emergency type whose contacts "Call for Help" should show; all contacts when omitted. */
  emergency?: string;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  return (
    <SafeAreaView style={[ui.safe, accent ? { backgroundColor: accent } : null]}>
      {accent && <StatusBar style="light" />}
      <View style={ui.frame}>
        {title ? (
          <View style={[ui.subHeader, accent ? { backgroundColor: accent, borderBottomWidth: 0 } : null]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={({ pressed }) => [ui.back, pressed && ui.pressed]}
            >
              <Text style={[ui.backText, accent ? ui.onAccent : null]}>‹</Text>
            </Pressable>
            <Text accessibilityRole="header" numberOfLines={2} style={[ui.subTitle, accent ? ui.onAccent : null]}>
              {title}
            </Text>
          </View>
        ) : (
          <View style={ui.header}>
            <View style={ui.headerTop}>
              <View>
                <Text style={ui.appKicker}>BU Campus</Text>
                <Text style={ui.appName}>Emergency Guidance</Text>
              </View>
              <View style={ui.brand}>
                <Text style={ui.brandText}>BOSTON{'\n'}UNIVERSITY</Text>
              </View>
            </View>
            <LocationSummary />
          </View>
        )}
        <OfflineBanner />
        <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
          {children}
        </ScrollView>
        {help && (
          <View style={ui.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Call for help — view contacts"
              onPress={() => router.push(emergency ? { pathname: '/contacts', params: { emergency } } : '/contacts')}
              style={({ pressed }) => [ui.help, pressed && ui.pressed]}
            >
              <EmergencyIcon name="phone" size={22} />
              <Text style={ui.helpText}>Call for help</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
/** Shown while the server can't be reached and the screens are using the offline copy of the data. */
function OfflineBanner() {
  if (!useOffline()) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={ui.offline}>
      <Text style={ui.offlineTitle}>You&apos;re offline</Text>
      <Text style={ui.offlineText}>Showing saved information. Phone calls still work.</Text>
    </View>
  );
}
/** Header block showing the user's location; tapping it retries or opens Settings when access is off. */
function LocationSummary() {
  const location = useCurrentLocation();
  const buildings = useAedBuildings();
  // Without a street address (web browsers can't look one up), name the nearest BU building instead.
  const [nearest] = location.status === 'ready' && buildings.data ? byDistance(location.coords, buildings.data) : [];
  const nearBuilding = nearest && nearest.meters <= NEAR_BUILDING_METERS ? nearest.item.name : undefined;
  const [line1, line2, action] = describeLocation(location, nearBuilding);
  const onPress =
    location.status === 'denied' && !location.canAskAgain
      ? () => void Linking.openSettings()
      : location.status === 'denied' || location.status === 'unavailable' || location.status === 'ready'
        ? location.refresh
        : undefined;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={['Your current location', line1, line2, action].filter(Boolean).join('. ')}
      accessibilityLiveRegion="polite"
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [ui.location, pressed && ui.pressed]}
    >
      <View style={ui.locationIcon}>
        <EmergencyIcon name="location" size={16} />
      </View>
      <View style={ui.headerCopy}>
        <Text style={ui.locationMain}>{line1}</Text>
        <Text style={ui.locationDetail}>{line2}</Text>
        {action && <Text style={ui.headerAction}>{action}</Text>}
      </View>
    </Pressable>
  );
}
/** Close enough to a building to say the user is "near" it. */
const NEAR_BUILDING_METERS = 500;

function describeLocation(location: CurrentLocation, nearBuilding?: string): [string, string, string?] {
  switch (location.status) {
    case 'idle':
      return ['Location not set', 'Boston University'];
    case 'loading':
      return ['Finding your location…', 'Boston University'];
    case 'denied':
      return [
        'Location access is off',
        'Boston University',
        location.canAskAgain ? 'Tap to allow location' : 'Tap to turn on in Settings',
      ];
    case 'unavailable':
      return ['Location unavailable', 'Boston University', 'Tap to try again'];
    case 'ready':
      return [
        location.address ?? (nearBuilding ? `Near ${nearBuilding}` : 'Location found'),
        location.campus ? campuses[location.campus].name : 'Not on a BU campus',
      ];
  }
}
export function DataState({
  loading,
  error,
  reload,
  empty,
  emptyMessage,
}: {
  loading: boolean;
  error?: Error;
  reload: () => void;
  empty: boolean;
  emptyMessage: string;
}) {
  if (loading)
    return (
      <View style={ui.state} accessibilityLiveRegion="polite">
        <ActivityIndicator color="#cc0000" />
        <Text style={ui.body}>Loading…</Text>
      </View>
    );
  if (error)
    return (
      <View style={ui.state}>
        <Text accessibilityRole="alert" style={ui.body}>
          Unable to load information. Check your connection and try again.
        </Text>
        <Pressable accessibilityRole="button" onPress={reload} style={ui.darkButton}>
          <Text style={ui.helpText}>Try again</Text>
        </Pressable>
      </View>
    );
  if (empty)
    return (
      <View style={ui.state}>
        <Text style={ui.body}>{emptyMessage}</Text>
      </View>
    );
  return null;
}
const cardShadow = '0px 1px 2px rgba(17, 24, 39, 0.06), 0px 4px 14px rgba(17, 24, 39, 0.05)';

export const ui = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  frame: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: '#f6f7f9' },
  header: {
    backgroundColor: '#fff',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  appKicker: { color: '#6b7280', fontSize: 13, fontWeight: '600' },
  appName: { color: '#111827', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
  },
  locationIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#cc0000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: { flex: 1 },
  locationMain: { color: '#111827', fontSize: 14, fontWeight: '700' },
  locationDetail: { color: '#6b7280', fontSize: 13, lineHeight: 18 },
  headerAction: { color: '#b91c1c', fontSize: 13, lineHeight: 18, fontWeight: '700', textDecorationLine: 'underline' },
  brand: { backgroundColor: '#cc0000', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 5 },
  brandText: { color: '#fff', fontFamily: 'serif', fontSize: 9, lineHeight: 11, textAlign: 'center' },
  content: { padding: 20, paddingBottom: 28, flexGrow: 1 },
  title: { color: '#111827', fontSize: 26, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { fontSize: 15, color: '#6b7280', textAlign: 'center', marginTop: 6, lineHeight: 22 },
  body: { color: '#374151', fontSize: 16, lineHeight: 24 },
  card: { backgroundColor: '#fff', borderRadius: 16, boxShadow: cardShadow },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  backText: { color: '#111827', fontSize: 34, lineHeight: 36, fontWeight: '400', marginTop: -4 },
  subTitle: { flex: 1, color: '#111827', fontSize: 20, fontWeight: '800', letterSpacing: -0.2, paddingRight: 12 },
  onAccent: { color: '#fff' },
  offline: {
    backgroundColor: '#fef3c7',
    borderBottomWidth: 1,
    borderBottomColor: '#fcd34d',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  offlineTitle: { color: '#78350f', fontSize: 14, fontWeight: '800' },
  offlineText: { color: '#78350f', fontSize: 13, lineHeight: 18 },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
  help: {
    minHeight: 56,
    backgroundColor: '#cc0000',
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 14,
    boxShadow: '0px 6px 18px rgba(204, 0, 0, 0.3)',
  },
  helpText: { color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.65 },
  state: { paddingVertical: 40, alignItems: 'center', gap: 18 },
  darkButton: {
    backgroundColor: '#111827',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minHeight: 48,
  },
});
