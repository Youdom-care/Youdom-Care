import { afterEach, describe, expect, it } from "vitest";
import {
  CONSENT_DURATION_MS,
  CONSENT_STORAGE_KEY,
  consentDefaultScript,
  consentSignals,
  googleAdsConfigScript,
  gtmScript,
  readConsent,
  saveConsent,
} from "./consent";

type DataLayerWindow = Window & { dataLayer?: unknown[] };

describe("consentement Google (D-102)", () => {
  afterEach(() => {
    window.localStorage.clear();
    delete (window as DataLayerWindow).dataLayer;
  });

  it("traduit le choix dans les quatre signaux de Consent Mode v2", () => {
    expect(consentSignals({ mesure: true, publicite: false })).toEqual({
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  });

  it("enregistre le choix pour six mois et le transmet par gtag('consent', 'update')", () => {
    saveConsent({ mesure: false, publicite: true }, 1_000);
    expect(readConsent(2_000)).toEqual({ mesure: false, publicite: true });
    expect(readConsent(1_000 + CONSENT_DURATION_MS)).toBeNull();
    const layer = (window as DataLayerWindow).dataLayer ?? [];
    expect(Array.from(layer[0] as ArrayLike<unknown>)).toEqual([
      "consent",
      "update",
      consentSignals({ mesure: false, publicite: true }),
    ]);
  });

  it("ignore un choix illisible", () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, "{");
    expect(readConsent()).toBeNull();
  });

  it("pose l'état par défaut refusé avant GTM, et GTM avec l'événement de démarrage", () => {
    const defaults = consentDefaultScript();
    expect(defaults).toContain("gtag('consent','default'");
    for (const signal of [
      "ad_storage",
      "ad_user_data",
      "ad_personalization",
      "analytics_storage",
    ]) {
      expect(defaults).toContain(`"${signal}":"denied"`);
    }
    const gtm = gtmScript();
    expect(gtm).toContain("event:'gtm.js'");
    expect(gtm).toContain("'gtm.start'");
    expect(gtm).toContain('"GTM-N9KWNT5V"');
    expect(googleAdsConfigScript()).toBe(
      "gtag('js',new Date());gtag('config',\"AW-17265275892\");",
    );
  });
});
