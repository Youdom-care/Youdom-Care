import type { LeadForm } from "@/lib/lead/forms";
import { normalizeFrenchPhone } from "@/lib/lead/schema";
import type { LeadPayload } from "@/lib/lead/schema";

/*
 * Conversions Google Ads (D-102) : un événement `dataLayer` quand — et seulement quand — le
 * serveur a accepté la demande (`sendLead`, après une réponse 2xx). GTM lit l'événement ; ce
 * sont ses balises, soumises au consentement (Consent Mode v2), qui décident de ce qui part chez
 * Google. Sans GTM (prévisualisation, tests), la file reste sur la page.
 *
 * Noms de `form_type` : ceux du cahier des charges d'Arcel (03/11/2026). Le formulaire enfant n'y
 * figurait pas : il reçoit `enfant-handicap`. Les formulaires professionnel et candidature
 * n'envoient rien — ce ne sont pas des clients particuliers.
 */

const formTypes: Partial<Record<LeadForm, string>> = {
  "personne-agee": "personne-agee",
  neuro: "maladie-neurodegenerative",
  "adulte-handicap": "adulte-handicap",
  "enfant-handicap": "enfant-handicap",
  aidant: "relais-aidant",
  "nuit-24h": "nuit-et-24h",
  "sortie-hospitalisation": "sortie-d-hospitalisation",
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
