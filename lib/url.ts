/**
 * URL d'une liste filtrée : applique `patch` aux paramètres actuels.
 * Changer un filtre ramène à la page 1 (sauf si `page` fait partie du patch).
 */
export function urlAvec(
  base: string,
  actuels: URLSearchParams,
  patch: Record<string, string | number | null | undefined>,
) {
  const search = new URLSearchParams(actuels.toString());
  if (!("page" in patch)) search.delete("page");
  for (const [cle, valeur] of Object.entries(patch)) {
    if (valeur === undefined || valeur === null || valeur === "" || (cle === "page" && Number(valeur) <= 1)) search.delete(cle);
    else search.set(cle, String(valeur));
  }
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}
