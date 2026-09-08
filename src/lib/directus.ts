/**
 * Construit l'URL publique d'un fichier stocké dans Directus.
 * `params` accepte les paramètres de transformation d'image de Directus
 * (ex: "width=600&height=400&fit=cover").
 */
export function directusAssetUrl(
  fileId: string | null | undefined,
  params?: string,
): string | null {
  if (!fileId) return null;
  const base = import.meta.env.DIRECTUS_URL.replace(/\/$/, '');
  return params ? `${base}/assets/${fileId}?${params}` : `${base}/assets/${fileId}`;
}
