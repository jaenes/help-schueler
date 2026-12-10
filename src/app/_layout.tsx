import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../lib/auth';
import { DatenProvider } from '../lib/daten';
import { farben } from '../lib/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <DatenProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerTintColor: farben.primary, contentStyle: { backgroundColor: farben.hintergrund } }}>
          <Stack.Screen name="anmelden" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="kompetenz/[key]" options={{ presentation: 'modal', title: '' }} />
        </Stack>
      </DatenProvider>
    </AuthProvider>
  );
}
