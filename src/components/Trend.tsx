import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';
import { farben } from '../lib/theme';

export function Trend({ delta, klein }: { delta: number | null; klein?: boolean }) {
  if (delta === null) return null;
  const farbe = delta > 0 ? farben.gruen : delta < 0 ? farben.rot : farben.textLeise;
  const icon = delta > 0 ? 'arrow-up' : delta < 0 ? 'arrow-down' : 'arrow-right';
  const text = `${delta > 0 ? '+' : ''}${delta.toLocaleString('de-DE', { minimumFractionDigits: 1 })}`;
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
      accessibilityLabel={`Veränderung zum letzten CheckIn ${text}`}
    >
      <MaterialCommunityIcons name={icon} size={klein ? 13 : 16} color={farbe} />
      <Text style={{ color: farbe, fontSize: klein ? 12 : 14, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}
