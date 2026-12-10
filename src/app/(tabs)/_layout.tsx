import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, Tabs } from 'expo-router';
import { BottomTabBar } from 'expo-router/tabs';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { useAuth } from '../../lib/auth';
import { seitenleisteBreite, useGeraet } from '../../lib/layout';
import { MODULE } from '../../lib/module';
import { farben } from '../../lib/theme';

export default function TabLayout() {
  const { status, abmelden } = useAuth();
  const { geraet } = useGeraet();
  // Erst warten, bis die Anmeldung geklärt ist – sonst springt ein Neuladen auf die Anmeldeseite.
  // Die Anmeldeseite hat eine eigene Adresse; „/“ ist das Dashboard dieser Gruppe (sonst Endlosschleife).
  if (status === 'laedt') return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: farben.hintergrund }}><ActivityIndicator color={farben.primary} /></View>;
  if (status !== 'angemeldet' && status !== 'demo' && status !== 'teams') return <Redirect href="/anmelden" />;

  const breit = geraet !== 'handy';
  return (
    <Tabs
      // Tablet/PC: HeLP-Logo oben in der Seitenleiste, Navigation darunter
      tabBar={(props) =>
        breit ? (
          <View style={{ width: seitenleisteBreite(geraet), backgroundColor: '#fff', borderRightWidth: 1, borderRightColor: farben.rahmen }}>
            <Image
              source={require('../../../assets/help-logo-quer.png')}
              style={{ width: seitenleisteBreite(geraet) - 48, height: (seitenleisteBreite(geraet) - 48) * 160 / 704, marginTop: 28, marginBottom: 12, marginHorizontal: 24 }}
              resizeMode="contain"
              accessibilityLabel="HeLP – Empower Students"
            />
            <View style={{ flex: 1 }}>
              <BottomTabBar {...props} />
            </View>
          </View>
        ) : (
          <BottomTabBar {...props} />
        )
      }
      screenOptions={{
        tabBarActiveTintColor: farben.primary,
        tabBarInactiveTintColor: farben.textLeise,
        // Handy: Leiste unten. Tablet/PC: Seitenleiste links wie in der Power App.
        tabBarPosition: breit ? 'left' : 'bottom',
        tabBarVariant: breit ? 'material' : 'uikit',
        tabBarLabelPosition: breit ? 'beside-icon' : 'below-icon',
        tabBarStyle: breit
          ? { width: seitenleisteBreite(geraet), minWidth: seitenleisteBreite(geraet), maxWidth: seitenleisteBreite(geraet), paddingTop: 8, borderRightWidth: 0 }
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
