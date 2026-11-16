import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  MAJORATION,
  PLAFOND_BASE,
  PLAFOND_INVALIDITE,
  PLAFOND_MAJORE_MAX,
  TAUX,
  estimer,
  plafondDe,
} from "./credit-impot";

describe("crédit d'impôt : plafonds", () => {
  it("retient 12 000 € sans enfant ni personne de plus de 65 ans", () => {
    expect(plafondDe({ enfants: 0, seniors: 0, invalidite: false })).toBe(12_000);
  });

  it("majore de 1 500 € par enfant et par membre de plus de 65 ans", () => {
    expect(plafondDe({ enfants: 1, seniors: 0, invalidite: false })).toBe(13_500);
    expect(plafondDe({ enfants: 0, seniors: 1, invalidite: false })).toBe(13_500);
    expect(plafondDe({ enfants: 1, seniors: 1, invalidite: false })).toBe(15_000);
  });

  it("ne dépasse jamais 15 000 € par les majorations", () => {
    expect(plafondDe({ enfants: 4, seniors: 2, invalidite: false })).toBe(15_000);
    expect(plafondDe({ enfants: 12, seniors: 0, invalidite: false })).toBe(15_000);
  });

  it("applique 20 000 € en cas d'invalidité, sans y ajouter les majorations", () => {
    expect(plafondDe({ enfants: 0, seniors: 0, invalidite: true })).toBe(20_000);
    expect(plafondDe({ enfants: 3, seniors: 2, invalidite: true })).toBe(20_000);
  });

  it("ignore des nombres négatifs saisis de travers", () => {
    expect(plafondDe({ enfants: -2, seniors: -1, invalidite: false })).toBe(12_000);
  });
});

describe("crédit d'impôt : estimation", () => {
  it("rend la moitié des dépenses sous le plafond", () => {
    expect(estimer({ depenses: 6_000, enfants: 0, seniors: 0, invalidite: false })).toEqual({
      plafond: 12_000,
      retenu: 6_000,
      credit: 3_000,
      reste: 3_000,
      plafonne: false,
    });
  });

  it("borne les dépenses au plafond, et le signale", () => {
    const e = estimer({ depenses: 18_000, enfants: 0, seniors: 0, invalidite: false });
    expect(e.retenu).toBe(12_000);
    expect(e.credit).toBe(6_000);
    // Ce qui reste à charge porte sur la dépense réelle, pas sur le montant retenu.
    expect(e.reste).toBe(12_000);
    expect(e.plafonne).toBe(true);
  });

  it("tient compte des majorations", () => {
    const e = estimer({ depenses: 15_000, enfants: 1, seniors: 1, invalidite: false });
    expect(e.plafond).toBe(15_000);
    expect(e.credit).toBe(7_500);
    expect(e.plafonne).toBe(false);
  });

  it("tient compte de l'invalidité", () => {
    const e = estimer({ depenses: 22_000, enfants: 0, seniors: 0, invalidite: true });
    expect(e.plafond).toBe(20_000);
    expect(e.credit).toBe(10_000);
    expect(e.reste).toBe(12_000);
  });

  it("rend zéro pour un montant nul ou négatif", () => {
    expect(estimer({ depenses: 0, enfants: 0, seniors: 0, invalidite: false }).credit).toBe(0);
    expect(estimer({ depenses: -500, enfants: 0, seniors: 0, invalidite: false })).toMatchObject({
      retenu: 0,
      credit: 0,
      reste: 0,
    });
  });

  it("arrondit à l'euro", () => {
    expect(estimer({ depenses: 1_001, enfants: 0, seniors: 0, invalidite: false }).credit).toBe(
      501,
    );
  });
});

describe("crédit d'impôt : accord avec les montants publiés", () => {
  it("calcule avec les chiffres affichés sur la page de référence", async () => {
    const fichier = path.join(
      process.cwd(),
      "content/aides/credit-d-impot-et-avance-immediate.json",
    );
    const page = JSON.parse(await readFile(fichier, "utf8")) as {
      sections: { montants?: { libelle: string; valeur: string; precision?: string }[] }[];
    };
    const montants = page.sections.flatMap((s) => s.montants ?? []);
    const nombre = (valeur: string) =>
      Number(
        valeur
          .replace(/[^\d,]/g, "")
          .replace(",", ".")
          .replace(/\s/g, ""),
      );
    const valeurDe = (debut: string) =>
      montants.find((m) => m.libelle.startsWith(debut))?.valeur ?? "";

    expect(nombre(valeurDe("Taux"))).toBe(TAUX * 100);
    expect(nombre(valeurDe("Plafond annuel"))).toBe(PLAFOND_BASE);
    expect(nombre(valeurDe("Majoration"))).toBe(MAJORATION);
    expect(nombre(valeurDe("Personne invalide"))).toBe(PLAFOND_INVALIDITE);
    // Le plafond majoré maximal n'a pas de ligne à lui : il est dans la précision de la majoration.
    expect(valeurDe("Majoration")).toBeTruthy();
    const precision = montants.find((m) => m.libelle.startsWith("Majoration"))?.precision ?? "";
    expect(precision).toContain("15 000");
    expect(PLAFOND_MAJORE_MAX).toBe(15_000);
  });
});
