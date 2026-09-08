import { defineCollection, z } from 'astro:content';
import { directusLoader } from './lib/directus-loader';

// Les filtres `status: published` limitent le contenu chargé au build à ce
// qui est réellement publié dans Directus (voir docs/directus-schema.md).

const articles = defineCollection({
  loader: directusLoader({
    collection: 'articles',
    filter: { status: { _eq: 'published' } },
    sort: ['-published_at'],
  }),
  schema: z.object({
    status: z.string(),
    title: z.string(),
    slug: z.string(),
    excerpt: z.string().nullable().optional(),
    content: z.string(),
    cover_image: z.string().nullable().optional(),
    author: z.string().nullable().optional(),
    published_at: z.string().nullable().optional(),
    seo_title: z.string().nullable().optional(),
    seo_description: z.string().nullable().optional(),
  }),
});

const evenements = defineCollection({
  loader: directusLoader({
    collection: 'evenements',
    filter: { status: { _eq: 'published' } },
    sort: ['date_debut'],
  }),
  schema: z.object({
    status: z.string(),
    title: z.string(),
    slug: z.string(),
    date_debut: z.string(),
    date_fin: z.string().nullable().optional(),
    lieu: z.string(),
    lieu_latitude: z.number().nullable().optional(),
    lieu_longitude: z.number().nullable().optional(),
    description: z.string().nullable().optional(),
    meteo_prevue: z.string().nullable().optional(),
    statut_evenement: z.enum(['prevu', 'confirme', 'annule', 'complet']),
    places_max: z.number().nullable().optional(),
    inscription_requise: z.boolean().nullable().optional(),
    image: z.string().nullable().optional(),
  }),
});

const membresBureau = defineCollection({
  loader: directusLoader({
    collection: 'membres_bureau',
    filter: { status: { _eq: 'published' } },
    sort: ['ordre_affichage'],
  }),
  schema: z.object({
    status: z.string(),
    nom: z.string(),
    prenom: z.string(),
    fonction: z.string(),
    photo: z.string().nullable().optional(),
    bio: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    ordre_affichage: z.number().nullable().optional(),
  }),
});

const pagesStatiques = defineCollection({
  loader: directusLoader({
    collection: 'pages_statiques',
    filter: { status: { _eq: 'published' } },
  }),
  schema: z.object({
    status: z.string(),
    slug: z.string(),
    title: z.string(),
    content: z.string(),
    seo_title: z.string().nullable().optional(),
    seo_description: z.string().nullable().optional(),
  }),
});

const galerieAlbums = defineCollection({
  loader: directusLoader({
    collection: 'galerie_albums',
    filter: { status: { _eq: 'published' } },
    sort: ['-date'],
  }),
  schema: z.object({
    status: z.string(),
    titre: z.string(),
    date: z.string().nullable().optional(),
    evenement: z.string().nullable().optional(),
    cover_image: z.string().nullable().optional(),
  }),
});

const galeriePhotos = defineCollection({
  loader: directusLoader({
    collection: 'galerie_photos',
    fields: ['id', 'album', 'image', 'legende', 'ordre'],
    sort: ['album', 'ordre'],
  }),
  schema: z.object({
    album: z.string(),
    image: z.string(),
    legende: z.string().nullable().optional(),
    ordre: z.number().nullable().optional(),
  }),
});

const materiel = defineCollection({
  loader: directusLoader({
    collection: 'materiel',
    filter: { status: { _eq: 'published' } },
    sort: ['nom'],
  }),
  schema: z.object({
    status: z.string(),
    nom: z.string(),
    description: z.string().nullable().optional(),
    categorie: z.string().nullable().optional(),
    photo: z.string().nullable().optional(),
    disponible: z.boolean().nullable().optional(),
    quantite: z.number().nullable().optional(),
  }),
});

export const collections = {
  articles,
  evenements,
  membres_bureau: membresBureau,
  pages_statiques: pagesStatiques,
  galerie_albums: galerieAlbums,
  galerie_photos: galeriePhotos,
  materiel,
};
