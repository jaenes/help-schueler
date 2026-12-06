import { ScrollView } from 'react-native';
import { Coaching } from '../../components/Coaching';
import { Karte } from '../../components/Karte';
import { Fehler, Laden } from '../../components/Zustand';
import { useDaten } from '../../lib/daten';
import { letzterCheckIn } from '../../lib/lerntyp';

export default function CoachingSeite() {
  const { daten, fehler, neuLaden } = useDaten();
  if (fehler) return <Fehler text={fehler} nochmal={neuLaden} />;
  if (!daten) return <Laden />;
  return (
    <ScrollView contentContainerStyle={{ padding: 8 }}>
      <Karte titel="Mein letzter CheckIn" hervorheben>
        <Coaching checkIn={letzterCheckIn(daten.checkIns)} />
      </Karte>
    </ScrollView>
  );
}
