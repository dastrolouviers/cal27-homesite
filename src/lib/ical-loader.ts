import type { Loader, LoaderContext } from 'astro/loaders';

interface IcalLoaderOptions {
  /** URL du flux iCal public (.ics). */
  url: string;
}

interface RawEvent {
  uid: string;
  summary: string;
  description: string;
  location: string;
  status: string;
  start: Date;
  end: Date | null;
  allDay: boolean;
}

/** Déplie les lignes iCal : une ligne commençant par une espace/tab continue la précédente. */
function unfold(ics: string): string[] {
  const lines: string[] = [];
  for (const raw of ics.replace(/\r\n/g, '\n').split('\n')) {
    if ((raw.startsWith(' ') || raw.startsWith('\t')) && lines.length > 0) {
      lines[lines.length - 1] += raw.slice(1);
    } else {
      lines.push(raw);
    }
  }
  return lines;
}

/** Décode les échappements iCal dans une valeur texte (RFC 5545 §3.3.11). */
function unescapeText(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

/**
 * Formats acceptés :
 *  - 20251121T193000Z  (UTC)
 *  - 20251121T193000   (heure locale/TZID — interprétée comme Europe/Paris)
 *  - 20251121          (journée entière, VALUE=DATE)
 */
function parseIcalDate(value: string): { date: Date; allDay: boolean } | null {
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    return { date: new Date(`${y}-${m}-${d}T00:00:00Z`), allDay: true };
  }

  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(value);
  if (!dateTime) return null;
  const [, y, m, d, hh, mm, ss, zulu] = dateTime;

  if (zulu) {
    return { date: new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}Z`), allDay: false };
  }

  // Sans "Z" : heure locale du calendrier. Les événements du club sont saisis
  // en Europe/Paris ; on applique le décalage correspondant à cette date.
  const naive = new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}Z`);
  const offsetMinutes = parisOffsetMinutes(naive);
  return { date: new Date(naive.getTime() - offsetMinutes * 60_000), allDay: false };
}

/** Décalage Europe/Paris (en minutes) à une date donnée, heure d'été comprise. */
function parisOffsetMinutes(date: Date): number {
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris',
    timeZoneName: 'longOffset',
  }).format(date);
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(formatted);
  if (!match) return 0;
  const [, sign, hours, minutes] = match;
  const total = Number(hours) * 60 + Number(minutes);
  return sign === '-' ? -total : total;
}

function parseEvents(ics: string, logger: LoaderContext['logger']): RawEvent[] {
  const lines = unfold(ics);
  const events: RawEvent[] = [];
  let current: Partial<RawEvent> | null = null;
  let hasRecurrence = false;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (current?.uid && current.summary && current.start) {
        events.push({
          uid: current.uid,
          summary: current.summary,
          description: current.description ?? '',
          location: current.location ?? '',
          status: current.status ?? 'CONFIRMED',
          start: current.start,
          end: current.end ?? null,
          allDay: current.allDay ?? false,
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const separator = line.indexOf(':');
    if (separator === -1) continue;
    const rawName = line.slice(0, separator);
    const value = line.slice(separator + 1);
    const [name] = rawName.split(';');

    switch (name) {
      case 'UID':
        current.uid = value;
        break;
      case 'SUMMARY':
        current.summary = unescapeText(value);
        break;
      case 'DESCRIPTION':
        current.description = unescapeText(value);
        break;
      case 'LOCATION':
        current.location = unescapeText(value);
        break;
      case 'STATUS':
        current.status = value;
        break;
      case 'RRULE':
        hasRecurrence = true;
        break;
      case 'DTSTART': {
        const parsed = parseIcalDate(value);
        if (parsed) {
          current.start = parsed.date;
          current.allDay = parsed.allDay;
        }
        break;
      }
      case 'DTEND': {
        const parsed = parseIcalDate(value);
        if (parsed) current.end = parsed.date;
        break;
      }
    }
  }

  if (hasRecurrence) {
    logger.warn(
      'Le calendrier contient des événements récurrents (RRULE) : seule leur première ' +
        'occurrence est affichée. Créez des événements individuels, ou passez le loader ' +
        'sur une vraie bibliothèque iCal (ical.js) pour développer les récurrences.',
    );
  }

  return events;
}

/**
 * Google ajoute au corps de la description tout le bloc de connexion Google
 * Meet (lien, numéro de téléphone, code PIN). On le retire : ces informations
 * n'ont pas à être publiées sur un site public.
 */
function stripMeetBoilerplate(description: string): string {
  const markers = [
    'Participer via Google Meet',
    'Rejoindre avec Google Meet',
    'Join with Google Meet',
    'Ou composez le',
    '-::~:~::~:~',
  ];
  // Google insère des espaces insécables (U+00A0) dans ce bloc : on cherche sur
  // une version normalisée, mais on découpe la chaîne d'origine (même longueur,
  // donc mêmes index).
  const haystack = description.replace(/\u00a0/g, ' ');
  let cut = description.length;
  for (const marker of markers) {
    const index = haystack.indexOf(marker);
    if (index !== -1 && index < cut) cut = index;
  }
  return description.slice(0, cut).trim();
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

const STATUS_MAP: Record<string, string> = {
  CONFIRMED: 'confirme',
  TENTATIVE: 'prevu',
  CANCELLED: 'annule',
};

/**
 * Loader Astro : lit le flux iCal public du calendrier Google au moment du
 * build et expose chaque événement comme une entrée de collection.
 */
export function icalLoader({ url }: IcalLoaderOptions): Loader {
  return {
    name: 'google-calendar-ical',
    load: async ({ store, logger, parseData, generateDigest }: LoaderContext) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(
          `Calendrier Google : réponse ${response.status} ${response.statusText}. ` +
            'Vérifiez que le calendrier est bien public (Paramètres > Autorisations).',
        );
      }

      const events = parseEvents(await response.text(), logger);
      store.clear();

      for (const event of events) {
        const datePrefix = event.start.toISOString().slice(0, 10);
        const id = `${datePrefix}-${slugify(event.summary)}`;
        const data = {
          title: event.summary,
          date_debut: event.start.toISOString(),
          date_fin: event.end ? event.end.toISOString() : null,
          lieu: event.location,
          description: stripMeetBoilerplate(event.description),
          statut_evenement: STATUS_MAP[event.status] ?? 'prevu',
          journee_entiere: event.allDay,
          uid: event.uid,
        };
        const parsed = await parseData({ id, data });
        store.set({ id, data: parsed, digest: generateDigest(parsed) });
      }

      logger.info(`${events.length} événement(s) chargé(s) depuis le calendrier Google`);
    },
  };
}
