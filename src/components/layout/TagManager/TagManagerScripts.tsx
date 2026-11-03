import {
  GOOGLE_ADS_ID,
  consentDefaultScript,
  googleAdsConfigScript,
  gtmScript,
} from "@/lib/consent/consent";

/*
 * Google Tag Manager et la balise Google Ads (D-102), dans `<head>` et en production seulement
 * (`RootLayout`) :
 *  1. l'état de consentement par défaut, tout refusé, puis le choix déjà enregistré ;
 *  2. la balise Google (gtag.js) du compte Google Ads, demandée par Arcel le 03/11/2026 ;
 *  3. le code officiel de GTM, qui pousse `gtm.start` / `gtm.js` (déclencheur « All Pages »).
 * L'ordre compte : Consent Mode v2 exige que l'état par défaut précède toute balise Google.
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
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`} />
      <script id="google-ads" dangerouslySetInnerHTML={{ __html: googleAdsConfigScript() }} />
      <script id="google-tag-manager" dangerouslySetInnerHTML={{ __html: gtmScript() }} />
    </>
  );
}
