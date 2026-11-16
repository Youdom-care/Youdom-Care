import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

// Le site est statique : pas de nonce CSP possible (il imposerait un rendu dynamique, voir D-013).
// Les scripts et styles en ligne générés par Next restent donc autorisés, tout le reste est fermé.
//
// D-102 (03/11/2026) : Google Tag Manager, Google Analytics 4 et Google Ads sont ouverts, d'après la
// liste de Google (« Use a Content Security Policy » de Tag Manager), plus ce que demande le mode
// Prévisualiser de Tag Manager (tagmanager.google.com, tagassistant.google.com, gstatic, polices
// Google). Le 03/11/2026, Arcel a complété la liste avec celle que Google recommande pour le suivi
// des appels de Google Ads : `www.gstatic.com/wcm/loader.js`, bloqué jusque-là, remplace le numéro
// affiché par un numéro de suivi. Rien ne se charge avant l'accord du visiteur : c'est le bandeau
// qui le décide, pas la CSP.
const google = {
  script: [
    "https://*.googletagmanager.com",
    "https://tagmanager.google.com",
    "https://tagassistant.google.com",
    "https://www.googleadservices.com",
    "https://googleads.g.doubleclick.net",
    "https://www.google.com",
    "https://www.gstatic.com",
    "https://ssl.gstatic.com",
  ],
  connect: [
    "https://*.googletagmanager.com",
    "https://tagassistant.google.com",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://*.doubleclick.net",
    "https://www.googleadservices.com",
    "https://www.google.com",
    "https://google.com",
    "https://www.google.fr",
    "https://pagead2.googlesyndication.com",
  ],
  img: [
    "https://*.googletagmanager.com",
    "https://*.google-analytics.com",
    "https://*.doubleclick.net",
    "https://www.googleadservices.com",
    "https://www.google.com",
    "https://www.google.fr",
    "https://*.gstatic.com",
  ],
  frame: [
    "https://*.googletagmanager.com",
    "https://tagassistant.google.com",
    "https://td.doubleclick.net",
    "https://bid.g.doubleclick.net",
  ],
  style: [
    "https://www.googletagmanager.com",
    "https://tagmanager.google.com",
    "https://fonts.googleapis.com",
  ],
  font: ["https://fonts.gstatic.com"],
};

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${google.script.join(" ")}`,
  `style-src 'self' 'unsafe-inline' ${google.style.join(" ")}`,
  `img-src 'self' data: blob: ${google.img.join(" ")}`,
  `font-src 'self' data: ${google.font.join(" ")}`,
  `connect-src 'self' ${google.connect.join(" ")}`,
  `frame-src ${google.frame.join(" ")}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Permissions-Policy minimale (docs/07 §6). `browsing-topics` remplace `interest-cohort`
  // (FLoC, retiré des navigateurs) : Chrome signalait l'ancienne directive comme inconnue (D-029).
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  // Le site n'ouvre aucune fenêtre secondaire : isoler son contexte de navigation ne coûte rien (D-029).
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// Tant que la phase 9 n'est pas validée, tout est en noindex : c'est Arcel qui passe SITE_INDEXABLE à "true".
// D-035 : indexation ouverte par défaut ; `SITE_INDEXABLE="false"` la referme (prévisualisations).
const indexable = process.env.SITE_INDEXABLE !== "false";
const robotsHeaders = indexable ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

/*
 * Redirections permanentes des adresses de l'ancien site (D-069).
 *
 * L'audit du 12/10/2026 a trouvé ces adresses en 404 : les liens entrants qui les visaient — un
 * annuaire, un article, un partage — n'arrivent nulle part, et leur valeur de référencement est
 * perdue. Une 301 la transfère à la page équivalente.
 *
 * **La liste des anciennes adresses vient de l'audit, pas d'une vérification de notre part** :
 * l'ancien site n'est plus en ligne et l'environnement d'exécution n'a pas d'accès sortant. Si une
 * adresse n'a jamais existé, sa redirection ne coûte rien — elle répondait 404 de toute façon.
 * Les correspondances, elles, sont un choix : chacune mène à la page qui traite le même sujet.
 *
 * `/services` n'y figure pas : cette adresse existe désormais pour de bon (D-064).
 */
const legacyRedirects: { source: string; destination: string }[] = [
  { source: "/functioning", destination: "/comment-ca-marche/" },
  { source: "/about", destination: "/a-propos/" },
  { source: "/quality", destination: "/a-propos/nos-engagements/" },
  { source: "/devis/create", destination: "/demande/" },
  { source: "/devis", destination: "/demande/" },
  { source: "/contact/create", destination: "/contact/" },
  { source: "/cgu", destination: "/conditions-generales/" },
  { source: "/cgv", destination: "/conditions-generales/" },
  { source: "/confidentialite", destination: "/politique-de-confidentialite/" },
  { source: "/mentions", destination: "/mentions-legales/" },
  { source: "/metiers", destination: "/recrutement/" },
  /*
   * Relevées dans la Search Console du 08/10 au 14/11/2026 : encore indexées, toutes en 404.
   * `/metiers` ne couvre pas ses sous-chemins — une règle par adresse, pas de joker : un joker
   * masquerait une vraie page portant ce préfixe si elle était créée un jour.
   */
  { source: "/metiers/garde-nuit", destination: "/services/garde-de-nuit/" },
  { source: "/clients/join-us-content", destination: "/recrutement/" },
  { source: "/commitment", destination: "/a-propos/nos-engagements/" },
  /* Espace client de l'ancien site : il n'a pas d'équivalent, l'accueil est la page la plus utile. */
  { source: "/login", destination: "/" },
  { source: "/recrutement/offres", destination: "/recrutement/" },
  { source: "/services-pour-personnes-agees", destination: "/personnes-agees/" },
  {
    source: "/services-pour-personnes-handicapees",
    destination: "/adultes-en-situation-de-handicap/",
  },
  { source: "/tarifs", destination: "/tarifs-et-aides/" },
  { source: "/blog", destination: "/magazine/" },
  { source: "/actualites", destination: "/magazine/" },
];

/*
 * « Aide à domicile + sujet » (02/11/2026) : /aide-a-domicile/ est le préfixe des pages
 * départementales, et une adresse comme /aide-a-domicile/alzheimer/ — celle qu'on tape en
 * cherchant « aide à domicile Alzheimer » — tombait sur la page introuvable. Chaque pilier et
 * chaque page service ou pathologie y reçoit une redirection vers sa vraie adresse. Lue dans
 * content/services/ au démarrage : une page ajoutée est couverte sans une ligne de plus. Aucun
 * nom ne recoupe un département (essonne, paris, yvelines…), vérifié le même jour.
 */
const servicesDir = path.join(process.cwd(), "content", "services");
const serviceAliases: { source: string; destination: string }[] = fs
  .readdirSync(servicesDir, { withFileTypes: true })
  .flatMap((entry): { slug: string; pillar: string | null }[] =>
    entry.isDirectory()
      ? fs
          .readdirSync(path.join(servicesDir, entry.name))
          .filter((file) => file.endsWith(".mdx"))
          .map((file) => ({ slug: file.replace(/\.mdx$/, ""), pillar: entry.name }))
      : entry.name.endsWith(".mdx") && entry.name !== "services.mdx"
        ? [{ slug: entry.name.replace(/\.mdx$/, ""), pillar: null }]
        : [],
  )
  .map(({ slug, pillar }) => ({
    source: `/aide-a-domicile/${slug}`,
    destination: pillar ? `/${pillar}/${slug}/` : `/${slug}/`,
  }));

const nextConfig: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  // Photos (docs/design/PHOTOS.md, D-024) : AVIF d'abord, WebP en repli ; qualités 60 (hero) et 75
  // (sections) par PhotoFigure. Le hero est l'élément du LCP : chaque kilo-octet compte.
  images: { formats: ["image/avif", "image/webp"], qualities: [60, 75] },
  async headers() {
    return [{ source: "/(.*)", headers: [...securityHeaders, ...robotsHeaders] }];
  },
  /*
   * Une seule forme déclarée, avec la barre finale, et c'est une contrainte et non un choix :
   * `trailingSlash: true` normalise AVANT d'appliquer ces règles. `/about` reçoit donc d'abord un
   * 308 vers `/about/`, puis le 308 vers `/a-propos/` — deux sauts, mesurés sur le build. Déclarer
   * aussi la forme sans barre ne supprime pas le premier saut : la règle n'est jamais atteinte, et
   * c'était du code mort (vérifié : `/about` partait vers `/about/`, pas vers `/a-propos/`).
   *
   * Next répond 308 et non 301 pour `permanent: true`. Les deux sont permanents et Google les
   * traite de même ; le 308 conserve en plus la méthode HTTP.
   */
  async redirects() {
    return [...legacyRedirects, ...serviceAliases].map(({ source, destination }) => ({
      source: `${source}/`,
      destination,
      permanent: true,
    }));
  },
};

export default nextConfig;
