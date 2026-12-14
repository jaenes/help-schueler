import { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { auslaufen, useStartAnimation } from '../lib/startAnimation';

/**
 * Fortschrittsring (0 … max) mit beliebigem Inhalt in der Mitte.
 * Mit `animation` (Verzögerung in ms) dreht sich der Ring beim App-Start auf seinen Wert;
 * children als Funktion bekommen den Fortschritt 0 … 1 (z. B. zum Hochzählen der Zahl).
 */
export function Ring({ wert, max = 5, groesse, dicke, farbe, spur = '#EEEEF3', animation, dauer = 1300, children }: {
  wert: number | null | undefined;
  max?: number;
  groesse: number;
  dicke: number;
  farbe: string;
  spur?: string;
  animation?: number;
  dauer?: number;
  children?: ReactNode | ((fortschritt: number) => ReactNode);
}) {
  const e = auslaufen(useStartAnimation(animation ?? 0, dauer, animation !== undefined));
  const r = (groesse - dicke) / 2;
  const umfang = 2 * Math.PI * r;
  const anteil = Math.max(0, Math.min((wert ?? 0) / max, 1)) * e;
  const drehung = -90 - 360 * (1 - e);
  return (
    <View style={{ width: groesse, height: groesse, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={groesse} height={groesse} style={{ position: 'absolute' }}>
        <Circle cx={groesse / 2} cy={groesse / 2} r={r} stroke={spur} strokeWidth={dicke} fill="none" />
        <Circle
          cx={groesse / 2}
          cy={groesse / 2}
          r={r}
          stroke={farbe}
          strokeWidth={dicke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${umfang * anteil} ${umfang}`}
          transform={`rotate(${drehung} ${groesse / 2} ${groesse / 2})`}
        />
      </Svg>
      {typeof children === 'function' ? children(e) : children}
    </View>
  );
}
