import { MobileActionBar } from "@/components/layout/MobileActionBar/MobileActionBar";
import { getInterfaceTexts, getNavigation, getSiteConfig } from "@/content/loader";
import { formatFrenchPhone, toTelHref } from "@/lib/phone";

/** Barre d'action mobile branchée sur le contenu. */
export function SiteMobileActionBar() {
  const { contact } = getSiteConfig();
  const navigation = getNavigation();
  const { barre_mobile } = getInterfaceTexts();

  const telHref = contact.telephone_principal ? toTelHref(contact.telephone_principal) : null;
  const phone =
    contact.telephone_principal && telHref
      ? { display: formatFrenchPhone(contact.telephone_principal), href: telHref }
      : null;

  /*
   * Nom accessible du bouton d'appel : « Appeler Youdom Care au 01 84 80 17 03 ». Le libellé
   * affiché reste « Appeler » — la case fait 130 px — mais un lecteur d'écran, lui, annonce qui
   * on appelle et à quel numéro, comme le fait déjà le lien d'appel de l'en-tête. Le jeton
   * `{téléphone}` est remplacé ici, seul endroit qui connaisse le numéro mis en forme.
   */
  const texts = {
    ...barre_mobile,
    appeler: phone
      ? barre_mobile.appeler.replace("{téléphone}", phone.display)
      : barre_mobile.court.appeler,
  };

  return (
    <MobileActionBar
      phone={phone}
      callbackHref={navigation.rappel_href}
      requestHref={navigation.demande_href}
      texts={texts}
    />
  );
}
