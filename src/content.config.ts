import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { icalLoader } from './lib/ical-loader';
import { CLUB_CALENDAR_ICS_URL } from './lib/calendar';

// Le contenu vit dans src/content/<collection>/*.md (Markdown + frontmatter),
// édité soit directement en Git, soit via l'admin Sveltia CMS (/admin) qui
// committe sur GitHub. Voir docs/content-model.md.

const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/articles' }),
  schema: z.object({
    status: z.enum(['draft', 'published']).default('draft'),
    title: z.string(),
    excerpt: z.string().nullable().optional(),
    cover_image: z.string().nullable().optional(),
    author: z.string().nullable().optional(),
    published_at: z.coerce.date().nullable().optional(),
    categorie: z.string().nullable().optional(),
    seo_title: z.string().nullable().optional(),
    seo_description: z.string().nullable().optional(),
  }),
});

// Les événements ne sont pas éditables sur le site : ils viennent du
// calendrier Google du club, lu au build via son flux iCal public. Le bureau
// gère l'agenda dans Google Agenda, point final (voir docs/content-model.md).
const evenements = defineCollection({
  loader: icalLoader({ url: CLUB_CALENDAR_ICS_URL }),
  schema: z.object({
    title: z.string(),
    date_debut: z.coerce.date(),
    date_fin: z.coerce.date().nullable().optional(),
    lieu: z.string(),
    description: z.string().default(''),
    statut_evenement: z.enum(['prevu', 'confirme', 'annule']).default('prevu'),
    journee_entiere: z.boolean().default(false),
    uid: z.string(),
  }),
});

const membresBureau = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/membres_bureau' }),
  schema: z.object({
    status: z.enum(['draft', 'published']).default('draft'),
    nom: z.string(),
    prenom: z.string(),
    fonction: z.string(),
    photo: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    ordre_affichage: z.number().nullable().optional(),
  }),
});

const pagesStatiques = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages_statiques' }),
  schema: z.object({
    status: z.enum(['draft', 'published']).default('draft'),
    title: z.string(),
    seo_title: z.string().nullable().optional(),
    seo_description: z.string().nullable().optional(),
  }),
});

const materiel = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/materiel' }),
  schema: z.object({
    status: z.enum(['draft', 'published']).default('draft'),
    nom: z.string(),
    categorie: z.string().nullable().optional(),
    photo: z.string().nullable().optional(),
    disponible: z.boolean().nullable().optional(),
    quantite: z.number().nullable().optional(),
  }),
});

const liens = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/liens' }),
  schema: z.object({
    status: z.enum(['draft', 'published']).default('draft'),
    nom: z.string(),
    url: z.url(),
    categorie: z.string().default('Autres'),
    ordre: z.number().nullable().optional(),
  }),
});

const galerie = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/galerie' }),
  schema: z.object({
    status: z.enum(['draft', 'published']).default('draft'),
    titre: z.string(),
    date: z.coerce.date().nullable().optional(),
    evenement: z.string().nullable().optional(),
    cover_image: z.string().nullable().optional(),
    photos: z
      .array(
        z.object({
          image: z.string(),
          legende: z.string().nullable().optional(),
        }),
      )
      .default([]),
  }),
});

export const collections = {
  articles,
  evenements,
  membres_bureau: membresBureau,
  pages_statiques: pagesStatiques,
  materiel,
  galerie,
  liens,
};
