/**
 * Formatage des dates d'événements.
 *
 * Le fuseau est forcé à Europe/Paris : les dates du calendrier Google sont en
 * UTC et le build tourne lui aussi en UTC (conteneur, runner GitHub Actions).
 * Sans ça, une soirée à 20h30 s'afficherait à 19h30 en hiver.
 */
const TIME_ZONE = 'Europe/Paris';

export function formatEventDate(date: Date, allDay = false): string {
  return date.toLocaleDateString('fr-FR', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(allDay ? {} : { hour: '2-digit', minute: '2-digit' }),
  });
}

/** Heure seule (ex. pour l'heure de fin d'un événement le même jour). */
export function formatEventTime(date: Date): string {
  return date.toLocaleTimeString('fr-FR', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Vrai si les deux dates tombent le même jour à Paris. */
export function isSameParisDay(a: Date, b: Date): boolean {
  const key = (date: Date) => date.toLocaleDateString('fr-CA', { timeZone: TIME_ZONE });
  return key(a) === key(b);
}
