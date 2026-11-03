/**
 * Environnement de production (docs/07 §7) : sur Vercel, `VERCEL_ENV=production`.
 * En prévisualisation et en local, les contenus non validés restent visibles.
 */
export function isProduction(): boolean {
  return process.env.VERCEL_ENV === "production";
}

/**
 * Google Tag Manager et le bandeau de consentement (D-102) : en production seulement, pour que
 * les prévisualisations, le développement et les parcours de test n'envoient rien à Google.
 * `TAG_MANAGER=on` les force sur un build local, pour les vérifier.
 */
export function isTagManagerEnabled(): boolean {
  return isProduction() || process.env.TAG_MANAGER === "on";
}
