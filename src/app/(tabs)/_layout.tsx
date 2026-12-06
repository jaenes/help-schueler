import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, Tabs } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useAuth } from '../../lib/auth';
import { seitenleisteBreite, useGeraet } from '../../lib/layout';
import { MODULE } from '../../lib/module';
import { farben } from '../../lib/theme';

export default function TabLayout() {
  const { status, abmelden } = useAuth();
  const { geraet } = useGeraet();
  if (status !== 'angemeldet' && status !== 'demo' && status !== 'teams') return <Redirect href="/" />;

  const breit = geraet !== 'handy';
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: farben.primary,
        tabBarInactiveTintColor: farben.textLeise,
        // Handy: Leiste unten. Tablet/PC: Seitenleiste links wie in der Power App.
        tabBarPosition: breit ? 'left' : 'bottom',
        tabBarVariant: breit ? 'material' : 'uikit',
        tabBarLabelPosition: breit ? 'beside-icon' : 'below-icon',
        tabBarStyle: breit
          ? { width: seitenleisteBreite(geraet), minWidth: seitenleisteBreite(geraet), maxWidth: seitenleisteBreite(geraet), paddingTop: 24, borderRightColor: farben.rahmen }
          : { height: 64, paddingTop: 6, borderTopColor: farben.rahmen },
        tabBarActiveBackgroundColor: breit ? farben.primaryZart : undefined,
        tabBarItemStyle: breit ? { borderRadius: 14, marginHorizontal: 10, marginVertical: 2 } : undefined,
        tabBarLabelStyle: { fontWeight: '600', fontSize: breit ? 14 : 11 },
        sceneStyle: { backgroundColor: farben.hintergrund },
        headerTintColor: farben.text,
        headerRight: () => status === 'teams' ? null : (
          <Pressable accessibilityRole="button" onPress={abmelden} style={{ paddingHorizontal: 16 }}>
            <Text style={{ color: farben.primary }}>{status === 'demo' ? 'Demo beenden' : 'Abmelden'}</Text>
          </Pressable>
        ),
      }}
    >
      {MODULE.map((m) => (
        <Tabs.Screen
          key={m.route}
          name={m.route}
          options={{
            title: m.titel,
            tabBarLabel: breit ? m.titel : (m.kurz ?? m.titel),
            headerShown: m.route !== 'index',
            href: m.nurHandy && breit ? null : undefined,
            tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name={m.icon} size={size} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
