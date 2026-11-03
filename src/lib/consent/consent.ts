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
  w.dataLayer.push({ event: "consentement_mis_a_jour" });
}

/**
 * Script en ligne posé dans `<head>` **avant** GTM : état par défaut tout refusé, puis le choix
 * déjà enregistré s'il est valable. Écrit à la main (aucun import) : il s'exécute avant React.
 */
export function consentDefaultScript(): string {
  const denied = JSON.stringify({
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    wait_for_update: 500,
  });
  return [
    "window.dataLayer=window.dataLayer||[];",
    "function gtag(){dataLayer.push(arguments);}",
    `gtag('consent','default',${denied});`,
    "gtag('set','ads_data_redaction',true);",
    "try{",
    `var c=JSON.parse(localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)})||'null');`,
    `if(c&&c.v===${CONSENT_VERSION}&&typeof c.expire==='number'&&c.expire>Date.now()){`,
    "var a=c.publicite===true?'granted':'denied';",
    "gtag('consent','update',{analytics_storage:c.mesure===true?'granted':'denied',ad_storage:a,ad_user_data:a,ad_personalization:a});",
    "}}catch(e){}",
  ].join("");
}

/** Code officiel de Google Tag Manager (balise `<head>`), identifiant compris. */
export function gtmScript(id: string = GTM_ID): string {
  return (
    "(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});" +
    "var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';" +
    "j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);" +
    `})(window,document,'script','dataLayer',${JSON.stringify(id)});`
  );
}
