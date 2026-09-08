import type { Loader, LoaderContext } from 'astro/loaders';

interface DirectusLoaderOptions {
  /** Nom de la collection Directus (ex: "articles") */
  collection: string;
  /** Champs à récupérer (par défaut: tous) */
  fields?: string[];
  /** Filtre au format Directus (ex: { status: { _eq: 'published' } }) */
  filter?: Record<string, unknown>;
  /** Tri au format Directus (ex: ['-published_at']) */
  sort?: string[];
}

/**
 * Loader générique pour la Content Layer API d'Astro : récupère les items
 * d'une collection Directus via l'API REST et les expose comme collection
 * Astro typée (getCollection/getEntry). Réexécuté à chaque build.
 */
export function directusLoader({
  collection,
  fields = ['*'],
  filter,
  sort,
}: DirectusLoaderOptions): Loader {
  return {
    name: `directus-${collection}`,
    load: async ({ store, logger, parseData }: LoaderContext) => {
      const url = import.meta.env.DIRECTUS_URL;
      if (!url) {
        throw new Error('DIRECTUS_URL manquant : copiez .env.example vers .env et configurez-le.');
      }

      const token = import.meta.env.DIRECTUS_TOKEN;
      const params = new URLSearchParams();
      params.set('fields', fields.join(','));
      params.set('limit', '-1');
      if (filter) params.set('filter', JSON.stringify(filter));
      if (sort) params.set('sort', sort.join(','));

      const response = await fetch(`${url.replace(/\/$/, '')}/items/${collection}?${params}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!response.ok) {
        throw new Error(
          `Directus [${collection}] a répondu ${response.status} ${response.statusText}. ` +
            'Vérifiez DIRECTUS_URL/DIRECTUS_TOKEN et les permissions du rôle utilisé.',
        );
      }

      const { data } = (await response.json()) as { data: Record<string, unknown>[] };

      store.clear();

      for (const item of data) {
        const id = String(item.id);
        const parsed = await parseData({ id, data: item });
        store.set({ id, data: parsed });
      }

      logger.info(`${data.length} élément(s) chargé(s) depuis Directus (${collection})`);
    },
  };
}
