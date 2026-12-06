import { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

/** Fortschrittsring (0 … max) mit beliebigem Inhalt in der Mitte. */
export function Ring({ wert, max = 5, groesse, dicke, farbe, spur = '#EEEEF3', children }: {
  wert: number | null | undefined;
  max?: number;
  groesse: number;
  dicke: number;
  farbe: string;
  spur?: string;
  children?: ReactNode;
}) {
  const r = (groesse - dicke) / 2;
  const umfang = 2 * Math.PI * r;
  const anteil = Math.max(0, Math.min((wert ?? 0) / max, 1));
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
          transform={`rotate(-90 ${groesse / 2} ${groesse / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}
