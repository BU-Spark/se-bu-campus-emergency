import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { EmergencyIcon, emergencyPresentation } from '@/components/emergency/icon';
import { NearbyBuildings } from '@/components/emergency/nearby-buildings';
import { DataState, EmergencyScreen, ui } from '@/components/emergency/screen';
import { useEmergencyTypes } from '@/hooks/use-emergency-data';
import { useWelcome } from '@/hooks/use-welcome';

export default function HomeScreen() {
  const query = useEmergencyTypes();
  const welcome = useWelcome();
  // Already in sort_order: getEmergencyTypes orders by it, so the database decides the home screen order.
  const types = query.data ?? [];
  // First launch: the welcome screen comes first. While storage is still being read, show nothing rather
  // than flashing the home screen.
  if (welcome.state === 'show') return <Redirect href="/welcome" />;
  if (welcome.state === 'checking') return null;
  return (
    <EmergencyScreen>
      <NearbyBuildings />
      <Text accessibilityRole="header" style={[ui.title, styles.heading]}>
        Select an Emergency
      </Text>
      <DataState {...query} empty={!types.length} emptyMessage="No emergency categories are available." />
      {!query.loading && !query.error && (
        <View style={styles.grid}>
          {types.map((type) => {
            const { label, color, tint } = emergencyPresentation(type.id);
            return (
              <Pressable
                key={type.id}
                accessibilityRole="button"
                accessibilityLabel={`View ${type.name} guidance`}
                onPress={() => router.push({ pathname: '/emergency/[id]', params: { id: type.id } })}
                style={({ pressed }) => [styles.tile, { backgroundColor: tint }, pressed && ui.pressed]}
              >
                <View style={[styles.chip, { backgroundColor: color }]}>
                  <EmergencyIcon name={type.id} size={26} />
                </View>
                <Text style={styles.label}>{label ?? type.name}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </EmergencyScreen>
  );
}
const styles = StyleSheet.create({
  heading: { marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 18 },
  tile: {
    // Two per row: half the width, less half the gap.
    width: '48%',
    flexGrow: 1,
    minHeight: 116,
    padding: 14,
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 16,
    boxShadow: '0px 1px 2px rgba(17, 24, 39, 0.05)',
  },
  chip: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { color: '#111827', fontSize: 16, fontWeight: '700' },
});
