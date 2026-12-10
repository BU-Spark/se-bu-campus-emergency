import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ui } from '@/components/emergency/screen';
import { useWelcome } from '@/hooks/use-welcome';

/** First-launch welcome. "Get started" goes to the home screen, which then asks for location. */
export default function WelcomeScreen() {
  const { finish } = useWelcome();
  async function start() {
    await finish();
    router.replace('/');
  }
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.frame}>
        <View style={styles.brand}>
          <Text style={styles.brandText}>BOSTON{'\n'}UNIVERSITY</Text>
        </View>
        <View style={styles.copy}>
          <Text accessibilityRole="header" style={styles.title}>
            Welcome to the BU Emergency Guidance App
          </Text>
          <Text style={styles.subtitle}>
            Step-by-step instructions, the right numbers to call, and the nearest AED on every BU campus.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={start}
          style={({ pressed }) => [styles.start, pressed && ui.pressed]}
        >
          <Text style={styles.startText}>Get started</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#cc0000' },
  frame: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', padding: 28, justifyContent: 'space-between' },
  brand: { alignSelf: 'flex-start', borderWidth: 1, borderColor: '#ffffff', padding: 6, marginTop: 12 },
  brandText: { color: '#ffffff', fontFamily: 'serif', fontSize: 11, textAlign: 'center' },
  copy: { gap: 16 },
  title: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  subtitle: { color: '#ffffff', fontSize: 17, lineHeight: 25, opacity: 0.92 },
  start: {
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  startText: { color: '#111111', fontSize: 17, fontWeight: '700' },
});
