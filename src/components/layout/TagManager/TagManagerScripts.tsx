import { consentDefaultScript, googleAdsConfigScript, gtmScript } from "@/lib/consent/consent";

/*
 * Google Tag Manager et la balise Google Ads (D-102), dans `<head>` et en production seulement
 * (`RootLayout`) :
 *  1. l'état de consentement par défaut — refusé dans l'EEE, au Royaume-Uni et en Suisse, accepté
 *     ailleurs — puis le choix déjà enregistré, puis le chargement de `gtag.js` ;
 *  2. la configuration du compte Google Ads ;
 *  3. le code officiel de GTM, qui pousse `gtm.start` / `gtm.js` (déclencheur « All Pages ») et
 *     charge les **deux** conteneurs : les conversions Google Ads et la mesure d'audience GA4.
 * L'ordre compte : Consent Mode v2 exige que l'état par défaut précède toute balise Google.
 *
 * Les trois sont des scripts **en ligne**, et c'est voulu (12/11/2026). Le chargeur `gtag.js` était
 * jusqu'ici une balise `<script async src>` voisine ; mesuré sur la production, Next la rendait
 * **avant** l'état par défaut dans le `<head>` — l'ordre exact que Consent Mode interdit. Le
 * chargeur est donc injecté depuis le script d'état par défaut, où rien ne peut le devancer.
 *
 * Pas de balise `<noscript>` : sans JavaScript, le visiteur ne peut ni voir le bandeau ni refuser,
 * et le cadre de GTM se chargerait sans son accord.
 */
export function TagManagerScripts() {
  return (
    <>
      <script
        id="consentement-defaut"
        dangerouslySetInnerHTML={{ __html: consentDefaultScript() }}
      />
      <script id="google-ads" dangerouslySetInnerHTML={{ __html: googleAdsConfigScript() }} />
      <script id="google-tag-manager" dangerouslySetInnerHTML={{ __html: gtmScript() }} />
    </>
  );
}
