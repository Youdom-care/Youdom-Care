import type { LeadForm } from "@/lib/lead/forms";
import { normalizeFrenchPhone } from "@/lib/lead/schema";
import type { LeadPayload } from "@/lib/lead/schema";

/*
 * Conversions Google Ads (D-102) : un événement `dataLayer` quand — et seulement quand — le
 * serveur a accepté la demande (`sendLead`, après une réponse 2xx). GTM lit l'événement ; ce
 * sont ses balises, soumises au consentement (Consent Mode v2), qui décident de ce qui part chez
 * Google. Sans GTM (prévisualisation, tests), la file reste sur la page.
 *
 * `form_type` est **neutre** (D-102) : le cahier des charges d'Arcel nommait la situation
 * (`maladie-neurodegenerative`, `adulte-handicap`…), ce qui ferait partir une donnée de santé
 * (RGPD, art. 9) chez un annonceur avec l'e-mail et le téléphone — ce que le bandeau ne couvre
 * pas et que la politique de confidentialité exclut. Arcel n'a pas tranché, la mise en ligne a été
 * demandée : l'option prudente est prise, réversible en changeant cette table. Les formulaires
 * professionnel et candidature n'envoient rien — ce ne sont pas des clients particuliers.
 */

const formTypes: Partial<Record<LeadForm, string>> = {
  "personne-agee": "demande-particulier",
  neuro: "demande-particulier",
  "adulte-handicap": "demande-particulier",
  "enfant-handicap": "demande-particulier",
  aidant: "demande-particulier",
  "nuit-24h": "demande-particulier",
  "sortie-hospitalisation": "demande-particulier",
  contact: "contact",
};

/** L'événement à pousser pour une demande acceptée, ou null si ce formulaire n'en envoie pas. */
export function conversionEvent(lead: LeadPayload): Record<string, string> | null {
  const email = lead.contact.email?.trim() || null;
  const phone = normalizeFrenchPhone(lead.contact.telephone);
  const identifiers = { ...(email ? { email } : {}), ...(phone ? { phone } : {}) };
  if (lead.form === "rappel") return { event: "rappel_demande", ...identifiers };
  const formType = formTypes[lead.form];
  if (!formType) return null;
  return { event: "demande_envoyee", form_type: formType, ...identifiers };
}

/** Pousse l'événement de conversion dans `dataLayer` (aucun effet côté serveur). */
export function pushConversion(lead: LeadPayload): void {
  if (typeof window === "undefined") return;
  const event = conversionEvent(lead);
  if (!event) return;
  const w = window as Window & { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer ?? [];
  w.dataLayer.push(event);
}
