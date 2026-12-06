import { ReactNode, useState } from 'react';
import { View } from 'react-native';

/** Misst die verfügbare Breite und gibt sie an Diagramme weiter (für responsive SVGs). */
export function MessBox({ children }: { children: (breite: number) => ReactNode }) {
  const [breite, setBreite] = useState(0);
  return (
    <View onLayout={(e) => setBreite(Math.floor(e.nativeEvent.layout.width))}>
      {breite > 0 ? children(breite) : null}
    </View>
  );
}
