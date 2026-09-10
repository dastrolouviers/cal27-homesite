/**
 * Source unique de vérité pour l'agenda du club : le calendrier Google
 * "Agenda club", géré par le bureau. Le site le lit de deux façons :
 *  - l'iframe d'intégration sur la page d'accueil (vue mois interactive) ;
 *  - le flux iCal public, lu au build pour générer les pages d'événements.
 *
 * Le deuxième calendrier de l'iframe ("Phases of the Moon", fourni par
 * Google) est purement décoratif : il n'alimente pas les pages d'événements.
 *
 * Les URLs ci-dessous sont celles générées par Google (base64 sans padding) :
 * on les garde telles quelles plutôt que de les reconstruire.
 */
export const CLUB_CALENDAR_ID =
  'c_28b5b6fbef956e5b5037dbd7da0ecca0e8b27eec73e579406c65082c2deda39c@group.calendar.google.com';

/** Flux iCal public — nécessite un calendrier public, pas de clé API. */
export const CLUB_CALENDAR_ICS_URL = `https://calendar.google.com/calendar/ical/${encodeURIComponent(
  CLUB_CALENDAR_ID,
)}/public/basic.ics`;

/** Lien "ouvrir dans Google Agenda". */
export const CLUB_CALENDAR_PUBLIC_URL =
  'https://calendar.google.com/calendar/u/0?cid=Y18yOGI1YjZmYmVmOTU2ZTViNTAzN2RiZDdkYTBlY2NhMGU4YjI3ZWVjNzNlNTc5NDA2YzY1MDgyYzJkZWRhMzljQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20';

/** Iframe d'intégration : agenda du club + phases de la Lune. */
export const CLUB_CALENDAR_EMBED_URL =
  'https://calendar.google.com/calendar/embed?height=600&wkst=1&ctz=Europe%2FParis&showPrint=0&src=Y18yOGI1YjZmYmVmOTU2ZTViNTAzN2RiZDdkYTBlY2NhMGU4YjI3ZWVjNzNlNTc5NDA2YzY1MDgyYzJkZWRhMzljQGdyb3VwLmNhbGVuZGFyLmdvb2dsZS5jb20&src=aHQzamxmYWFjNWxmZDYyNjN1bGZoNHRxbDhAZ3JvdXAuY2FsZW5kYXIuZ29vZ2xlLmNvbQ&color=%239e69af&color=%23b39ddb';
