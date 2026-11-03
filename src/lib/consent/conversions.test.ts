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

  it("demande_envoyee avec le type de formulaire attendu, l'e-mail et le téléphone en +33", () => {
    expect(conversionEvent(lead("neuro", { email: " anne@exemple.fr " }))).toEqual({
      event: "demande_envoyee",
      form_type: "maladie-neurodegenerative",
      email: "anne@exemple.fr",
      phone: "+33612345678",
    });
    expect(conversionEvent(lead("aidant"))?.form_type).toBe("relais-aidant");
    expect(conversionEvent(lead("nuit-24h"))?.form_type).toBe("nuit-et-24h");
    expect(conversionEvent(lead("sortie-hospitalisation"))?.form_type).toBe(
      "sortie-d-hospitalisation",
    );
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
      { event: "demande_envoyee", form_type: "personne-agee", phone: "+33612345678" },
    ]);
  });
});
