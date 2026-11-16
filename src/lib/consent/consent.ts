/*
 * Consentement aux traceurs Google (Consent Mode v2, demande d'Arcel du 03/11/2026, D-102).
 *
 * Google Tag Manager ne se charge qu'en production. Avant lui, un script en ligne pose l'état par
 * défaut — tout refusé — puis, si le visiteur a déjà choisi, son choix (`TagManagerScripts`). Le
 * bandeau (`CookieBanner`) enregistre le choix sur l'appareil et le transmet à Google par
 * `gtag('consent', 'update', …)`. Le choix vaut six mois ; au-delà, le bandeau revient.
 *
 * Deux finalités, chacune refusable : la mesure d'audience (Google Analytics) et la publicité
 * (Google Ads : dépôt de cookies, données envoyées à Google, personnalisation).
 */

export const GTM_ID = "GTM-N9KWNT5V";

/**
 * Second conteneur, celui de la mesure d'audience (16/11/2026, demande d'Arcel : « je veux garder
 * les deux »). Il ne porte qu'une balise Google GA4 (`G-0R7J57F4M0`) ; les conversions Google Ads
 * restent dans `GTM_ID`. Les deux partagent la même file `dataLayer` et le même état de
 * consentement : un seul bandeau les commande tous les deux.
 */
export const GTM_ANALYTICS_ID = "GTM-MWR6DXSB";

/** Conteneurs chargés sur le site, dans cet ordre. */
export const GTM_IDS = [GTM_ID, GTM_ANALYTICS_ID] as const;

/** Compte Google Ads (balise Google gtag.js, demandée par Arcel le 03/11/2026). */
export const GOOGLE_ADS_ID = "AW-17265275892";

/** Configuration de la balise Google Ads ; `gtag` et `dataLayer` sont posés par l'état par défaut. */
export function googleAdsConfigScript(id: string = GOOGLE_ADS_ID): string {
  return `gtag('js',new Date());gtag('config',${JSON.stringify(id)});`;
}

/** Clé du choix dans `localStorage` : une préférence, jamais envoyée au serveur du site. */
export const CONSENT_STORAGE_KEY = "yc-consentement";

/** Version du choix : la monter fait revenir le bandeau chez tout le monde. */
export const CONSENT_VERSION = 1;

/** Six mois, la durée que la CNIL recommande de ne pas dépasser avant de redemander. */
export const CONSENT_DURATION_MS = 182 * 24 * 60 * 60 * 1000;

/** Événement de fenêtre qui rouvre le bandeau (bouton « Gérer mes cookies »). */
export const CONSENT_OPEN_EVENT = "yc:consentement-ouvrir";

export interface ConsentChoice {
  /** Mesure d'audience (Google Analytics). */
  mesure: boolean;
  /** Publicité (Google Ads). */
  publicite: boolean;
}

interface StoredConsent extends ConsentChoice {
  v: number;
  expire: number;
}

type ConsentState = "granted" | "denied";

/** Les quatre signaux de Consent Mode v2 pour un choix donné. */
export function consentSignals(choice: ConsentChoice): Record<string, ConsentState> {
  const ads: ConsentState = choice.publicite ? "granted" : "denied";
  return {
    analytics_storage: choice.mesure ? "granted" : "denied",
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
  };
}

/** Choix enregistré et encore valable, ou null (aucun choix, version ancienne, expiré, illisible). */
export function readConsent(now = Date.now()): ConsentChoice | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<StoredConsent>;
    if (stored.v !== CONSENT_VERSION || typeof stored.expire !== "number" || stored.expire <= now) {
      return null;
    }
    return { mesure: stored.mesure === true, publicite: stored.publicite === true };
  } catch {
    return null;
  }
}

type DataLayerWindow = Window & { dataLayer?: unknown[] };

/** `gtag(...)` sans charger gtag.js : la file `dataLayer` suffit, GTM la lit. */
function gtag(..._args: unknown[]): void {
  const w = window as DataLayerWindow;
  w.dataLayer = w.dataLayer ?? [];
  // gtag pousse l'objet `arguments`, pas un tableau : GTM ne reconnaît que cette forme.
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
}

/** Enregistre le choix sur l'appareil et le transmet à Google. */
export function saveConsent(choice: ConsentChoice, now = Date.now()): void {
  const stored: StoredConsent = {
    ...choice,
    v: CONSENT_VERSION,
    expire: now + CONSENT_DURATION_MS,
  };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* stockage indisponible : le choix vaut pour cette page seulement */
  }
  gtag("consent", "update", consentSignals(choice));
  const w = window as DataLayerWindow;
  w.dataLayer = w.dataLayer ?? [];
  /*
   * `consent_update` est le nom attendu côté Tag Manager (12/11/2026) : c'est lui qui permet de
   * rejouer les balises après une acceptation, sans quoi elles ne se déclenchent qu'au chargement
   * de la page — donc toujours sous l'état par défaut, refusé. C'est ce qui expliquait un taux de
   * consentement de 0 % dans Tag Manager alors que l'acceptation fonctionnait bien côté navigateur.
   * `consentement_mis_a_jour` reste poussé pour ne casser aucun déclencheur déjà en place.
   */
  w.dataLayer.push({
    event: "consent_update",
    consentement_mesure: choice.mesure ? "granted" : "denied",
    consentement_publicite: choice.publicite ? "granted" : "denied",
  });
  w.dataLayer.push({ event: "consentement_mis_a_jour" });
}

/**
 * Pays où le refus par défaut s'impose : les 27 de l'Union, les trois autres États de l'Espace
 * économique européen (Islande, Liechtenstein, Norvège), le Royaume-Uni et la Suisse. Ailleurs,
 * l'état par défaut est l'acceptation (demande d'Arcel du 12/11/2026) : un réglage par `region`
 * de Consent Mode, le plus précis l'emportant sur le réglage général quel que soit l'ordre.
 *
 * À savoir : le site s'adresse à Paris et à l'Île-de-France. L'écrasante majorité des visites vient
 * donc d'un pays de cette liste, et y reste soumise au refus par défaut tant que le bandeau n'a pas
 * répondu. Ce réglage ne change donc presque rien au taux de consentement mesuré.
 */
export const CONSENT_DENIED_REGIONS = [
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "GB",
  "CH",
] as const;

/**
 * Script en ligne posé dans `<head>` **avant** toute balise Google : état par défaut (refusé dans
 * l'EEE, le Royaume-Uni et la Suisse ; accepté ailleurs), puis le choix déjà enregistré s'il est
 * valable, puis seulement le chargement de `gtag.js`. Écrit à la main (aucun import) : il
 * s'exécute avant React.
 *
 * Le chargeur `gtag.js` est injecté **par ce script**, et non par une balise `<script async>`
 * voisine : mesuré le 12/11/2026 sur la production, Next rendait la balise `async` **avant** cet
 * état par défaut dans le `<head>`, c'est-à-dire exactement l'ordre que Consent Mode v2 interdit.
 * Injecté ici, l'ordre ne dépend plus de personne.
 */
export function consentDefaultScript(adsId: string = GOOGLE_ADS_ID): string {
  const deniedRegions = JSON.stringify({
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    region: CONSENT_DENIED_REGIONS,
    wait_for_update: 500,
  });
  const grantedElsewhere = JSON.stringify({
    ad_storage: "granted",
    ad_user_data: "granted",
    ad_personalization: "granted",
    analytics_storage: "granted",
  });
  return [
    "window.dataLayer=window.dataLayer||[];",
    "function gtag(){dataLayer.push(arguments);}",
    `gtag('consent','default',${deniedRegions});`,
    `gtag('consent','default',${grantedElsewhere});`,
    "gtag('set','ads_data_redaction',true);",
    "gtag('set','url_passthrough',true);",
    "try{",
    `var c=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)})||'null');`,
    `if(c&&c.v===${CONSENT_VERSION}&&typeof c.expire==='number'&&c.expire>Date.now()){`,
    "var a=c.publicite===true?'granted':'denied';",
    "var m=c.mesure===true?'granted':'denied';",
    "gtag('consent','update',{analytics_storage:m,ad_storage:a,ad_user_data:a,ad_personalization:a});",
    // Même événement qu'au clic sur « Accepter » : Tag Manager peut ainsi déclencher ses balises
    // sur un état déjà accordé, dès le chargement, chez un visiteur qui a déjà répondu.
    "dataLayer.push({event:'consent_update',consentement_mesure:m,consentement_publicite:a});",
    "}}catch(e){}",
    // `gtag.js` seulement maintenant : après l'état par défaut et après la reprise du choix.
    "var g=document.createElement('script');g.async=true;",
    `g.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(${JSON.stringify(adsId)});`,
    "document.head.appendChild(g);",
  ].join("");
}

/**
 * Code officiel de Google Tag Manager, étendu aux deux conteneurs (16/11/2026). L'événement de
 * démarrage `gtm.js` n'est poussé **qu'une fois** : la file est commune, chaque conteneur la lit.
 * Les deux balises sont insérées par ce script, donc après l'état de consentement par défaut —
 * l'ordre que Consent Mode v2 exige, et que l'extrait fourni par Google ne garantit pas quand il
 * est collé tel quel (la balise `async` y précède la définition de `dataLayer`).
 */
export function gtmScript(ids: readonly string[] = GTM_IDS): string {
  return (
    "(function(w,d,s,l,ids){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});" +
    "var f=d.getElementsByTagName(s)[0],dl=l!='dataLayer'?'&l='+l:'';" +
    "for(var n=0;n<ids.length;n++){var j=d.createElement(s);j.async=true;" +
    "j.src='https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(ids[n])+dl;" +
    "f.parentNode.insertBefore(j,f);}" +
    `})(window,document,'script','dataLayer',${JSON.stringify([...ids])});`
  );
}
