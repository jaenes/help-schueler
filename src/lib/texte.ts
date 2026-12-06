import type { Kompetenz, StrikeStatus } from './types';

export const KOMPETENZ_INFO: Record<Kompetenz | 'HeLP', { titel: string; text: string }> = {
  Methoden: {
    titel: 'Methodenkompetenz',
    text: 'Methodenkompetenz bedeutet, dass du verschiedene Methoden und Werkzeuge kennst und gezielt einsetzen kannst, um Aufgaben zu bearbeiten. Du wählst passende Methoden aus, anstatt einfach drauflos zu arbeiten. Dabei setzt du die Methoden korrekt und strukturiert ein, sodass deine Arbeit nachvollziehbar und sinnvoll aufgebaut ist. Du nutzt geeignete Strategien, um Informationen zu finden, zu verarbeiten und Ergebnisse darzustellen. Außerdem überprüfst du, ob deine Vorgehensweise funktioniert, und passt sie bei Bedarf an. Methodenkompetenz zeigt sich also darin, wie bewusst, planvoll und effektiv du arbeitest – unabhängig vom eigentlichen Ergebnis.',
  },
  Personal: {
    titel: 'Personalkompetenz',
    text: 'Personalkompetenz bedeutet, dass du dich selbst gut einschätzen und dein eigenes Lernen bewusst steuern kannst. Du setzt dir realistische Ziele, planst deine Lernprozesse sinnvoll und arbeitest zuverlässig an deren Umsetzung. Dabei gehst du auch mit Veränderungen, Druck oder Störungen konstruktiv um und passt dein Handeln an neue Situationen an. Personalkompetenz zeigt sich außerdem darin, dass du Verantwortung für dein eigenes Lernen übernimmst, Entscheidungen triffst und die Folgen deines Handelns mitbedenkst. Du hinterfragst eigene Ziele, nimmst Kritik als Chance zur Weiterentwicklung an und bist bereit, neue Wege auszuprobieren. Personalkompetenz zeigt sich also darin, wie selbstständig, reflektiert, verlässlich und engagiert du mit dir selbst und deinen Aufgaben umgehst.',
  },
  Sozial: {
    titel: 'Sozialkompetenz',
    text: 'Sozialkompetenz bedeutet, dass du mit anderen Menschen respektvoll, fair und zielgerichtet zusammenarbeiten kannst. Du gehst offen mit unterschiedlichen Sichtweisen, Bedürfnissen und Hintergründen um und erkennst Verschiedenheit als Chance. Du kannst Gespräche anstoßen, dich situationsangemessen ausdrücken und Kritik konstruktiv geben und annehmen. Sozialkompetenz zeigt sich auch darin, dass du Regeln und Absprachen einhältst, Verantwortung im Team übernimmst und dich für gemeinsame Ziele einsetzt. Dazu gehört außerdem, Unterstützung anzubieten, Hilfe anzunehmen und in Konflikten oder schwierigen Situationen lösungsorientiert zu handeln. Sozialkompetenz zeigt sich also darin, wie wertschätzend, verlässlich und kooperativ du mit anderen umgehst.',
  },
  Fach: {
    titel: 'Fachkompetenz',
    text: 'Fachkompetenz bedeutet, dass du fachliche Inhalte verstehst und sicher mit ihnen arbeiten kannst. Du kennst wichtige Fachbegriffe, Methoden und Themen und kannst diese korrekt anwenden. Dabei bist du in der Lage, Zusammenhänge zu erkennen, Wissen zu verknüpfen und auf neue Situationen zu übertragen. Fachkompetenz zeigt sich auch darin, dass du fachliche Aufgaben zielgerichtet und strukturiert lösen kannst. Du prüfst Inhalte kritisch, vertiefst dein Wissen und kannst deine Ergebnisse nachvollziehbar erklären. Fachkompetenz zeigt sich also darin, wie sicher, korrekt und durchdacht du mit fachlichem Wissen umgehst.',
  },
  HeLP: {
    titel: 'Was zeigt dir HeLP?',
    text: 'HeLP zeigt dir deine Entwicklung in der App als Netzdiagramm, in dem deine verschiedenen Kompetenzen miteinander vernetzt sind. Jede Achse steht für eine Kompetenz – Fach, Methoden, Sozial und Personal – und gemeinsam ergeben sie dein persönliches Profil. Je weiter dein Netz nach außen reicht, desto stärker sind deine Fähigkeiten in diesem Bereich ausgeprägt. Entscheidend ist aber nicht nur die Größe, sondern auch die Balance: Ein gleichmäßiges Netz zeigt, dass deine Kompetenzen gut miteinander vernetzt sind und zusammenwirken. HeLP hilft dir dabei zu erkennen, wo deine Stärken liegen und in welchen Bereichen du dich noch weiterentwickeln kannst. Denn deine Kompetenzen wirken nicht isoliert, sondern beeinflussen sich gegenseitig – gute Methoden helfen dir zum Beispiel, fachlich besser zu werden. HeLP zeigt dir also nicht nur, wie gut du bist, sondern vor allem, wie du besser werden kannst. HeLP unterstützt dich dabei, deine Entwicklung bewusst zu steuern und dein Lernen gezielt zu verbessern.',
  },
};

export const STRIKE_TEXT: Record<StrikeStatus, string> = {
  'Strike 1': 'Gelb: Erste Auffälligkeit',
  'Strike 2': 'Orange: Wiederholte Auffälligkeit',
  'Ausweis eingezogen': 'Rot: Sanktion aktiv',
  Probezeit: 'Blau: Beobachtungsphase',
};

/** Felder von "Mein letzter CheckIn" in der Reihenfolge der Power App. */
export const COACHING_FELDER = [
  { key: 'goodLearning', titel: 'Das lief gut!' },
  { key: 'keepDoing', titel: 'Das behalte ich bei:' },
  { key: 'challenges', titel: 'Was lief weniger gut?' },
  { key: 'changePlan', titel: 'Was will/kann ich ändern?' },
  { key: 'actionSteps', titel: 'Wie mache ich das konkret?' },
  { key: 'developmentGoal', titel: 'Mein persönliches Entwicklungsziel:' },
] as const;

/** Die 16 Aussagen aus dem CheckIn der Power App, für Schüler in Du-Form umformuliert. */
export const AUSSAGEN: Record<string, string> = {
  PK_1: 'Du planst deine Lernphasen selbstständig und realistisch.',
  PK_2: 'Du setzt dir eigene Lernziele und verfolgst sie.',
  PK_3: 'Du suchst bei Schwierigkeiten selbstständig nach Lösungen.',
  PK_4: 'Du reflektierst regelmäßig dein Lernen und ziehst Konsequenzen.',
  MK_1: 'Du wählst passende Methoden oder Strategien für Aufgaben aus.',
  MK_2: 'Du nutzt geeignete Werkzeuge und Materialien sinnvoll.',
  MK_3: 'Du kannst Informationen recherchieren, auswählen und strukturieren.',
  MK_4: 'Du passt deine Arbeitsstrategie an, wenn etwas nicht funktioniert.',
  SK_1: 'Du arbeitest konstruktiv und zuverlässig im Team.',
  SK_2: 'Du hältst Absprachen und Vereinbarungen ein.',
  SK_3: 'Du bringst eigene Beiträge und Ideen in die Gruppenarbeit ein.',
  SK_4: 'Du unterstützt andere oder übernimmst Verantwortung im Team.',
  FK_1: 'Du zeigst Verständnis für zentrale Fachinhalte.',
  FK_2: 'Du verwendest Fachbegriffe korrekt.',
  FK_3: 'Du kannst Wissen auf neue Aufgaben übertragen.',
  FK_4: 'Du bearbeitest fachliche Aufgaben strukturiert und nachvollziehbar.',
};

/** Skala aus dem CheckIn (colScale der Power App). */
export const SKALA: Record<number, string> = {
  0: 'nicht erkennbar',
  1: 'kaum erkennbar',
  2: 'ansatzweise erkennbar',
  3: 'überwiegend erkennbar',
  4: 'klar und sicher erkennbar',
  5: 'besonders stark ausgeprägt',
};
