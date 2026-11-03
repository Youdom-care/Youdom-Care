import { afterEach, describe, expect, it } from "vitest";
import type { LeadPayload } from "@/lib/lead/schema";
import { conversionEvent, pushConversion } from "./conversions";

function lead(form: LeadPayload["form"], contact: Partial<LeadPayload["contact"]> = {}) {
  return {
    form,
    contact: { prenom: "Anne", nom: "Martin", telephone: "06 12 34 56 78", ...contact },
  } as LeadPayload;
}

type DataLayerWindow = Window & { dataLayer?: unknown[] };

describe("conversions Google Ads (D-102)", () => {
  afterEach(() => {
    delete (window as DataLayerWindow).dataLayer;
  });

  it("demande_envoyee avec un type neutre, l'e-mail et le téléphone en +33", () => {
    expect(conversionEvent(lead("neuro", { email: " anne@exemple.fr " }))).toEqual({
      event: "demande_envoyee",
      form_type: "demande-particulier",
      email: "anne@exemple.fr",
      phone: "+33612345678",
    });
    // Jamais la situation de santé (D-102).
    for (const form of [
      "aidant",
      "nuit-24h",
      "sortie-hospitalisation",
      "enfant-handicap",
    ] as const) {
      expect(conversionEvent(lead(form))?.form_type).toBe("demande-particulier");
    }
    expect(conversionEvent(lead("contact"))?.form_type).toBe("contact");
  });

  it("rappel_demande pour le rappel, sans e-mail quand il est vide", () => {
    expect(conversionEvent(lead("rappel", { email: "" }))).toEqual({
      event: "rappel_demande",
      phone: "+33612345678",
    });
  });

  it("rien pour les professionnels ni les candidatures", () => {
    expect(conversionEvent(lead("professionnel"))).toBeNull();
    expect(conversionEvent(lead("candidature"))).toBeNull();
  });

  it("pousse l'événement dans dataLayer", () => {
    pushConversion(lead("personne-agee"));
    expect((window as DataLayerWindow).dataLayer).toEqual([
      { event: "demande_envoyee", form_type: "demande-particulier", phone: "+33612345678" },
    ]);
  });
});
