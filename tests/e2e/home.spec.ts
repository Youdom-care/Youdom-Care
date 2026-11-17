import { expect, test } from "@playwright/test";
import siteConfig from "../../content/site.config.json";
import communes from "../../data/idf-communes.json";
import { expectNoSeriousAxeViolations } from "./axe";

test.describe("Accueil (P2.1)", () => {
  test("blocs 1 à 4 : textes de docs/01, sept situations, engagements, neuro, axe", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Vivre chez soi, bien entouré. Même quand la maladie ou le handicap s'installent.",
    );
    // Le surtitre est `max-lg:hidden` par conception (Hero.tsx, et son test unitaire) : sous
    // 64 rem, la hauteur visible va au titre et à l'action. Ce parcours l'exigeait visible sur
    // mobile aussi, donc à tort (docs/AUDIT_GLOBAL.md §10).
    const surtitre = page.getByText("Aide et accompagnement à domicile · Paris et Île-de-France");
    if (isMobile) {
      await expect(surtitre).toBeHidden();
    } else {
      await expect(surtitre).toBeVisible();
    }

    const situations = page.getByRole("region", { name: "Que vivez-vous en ce moment ?" });
    await expect(situations.locator(".situation-card")).toHaveCount(7);
    await expect(situations.getByRole("link")).toHaveCount(7);

    const engagements = page.getByRole("region", { name: "Ce qui change avec Youdom Care" });
    await expect(engagements.locator("li[data-engagement]")).toHaveCount(4);

    await expect(page.locator(".stage-cards li")).toHaveCount(3);
    await expectNoSeriousAxeViolations(page);
  });

  test("les fonds alternent sans deux fonds teintés à la suite", async ({ page }) => {
    await page.goto("/");
    const tones = await page
      .locator("main > section")
      .evaluateAll((sections) => sections.map((s) => getComputedStyle(s).backgroundColor));
    const paper = "rgb(251, 248, 243)";
    const white = "rgb(255, 255, 255)";
    for (let i = 1; i < tones.length; i += 1) {
      const tinted = (c: string) => c !== paper && c !== white;
      expect(tinted(tones[i] as string) && tinted(tones[i - 1] as string)).toBe(false);
    }
  });
});

test.describe("Accueil (P2.2)", () => {
  test("blocs 5 à 8 : sélecteur d'exemples au clavier, étapes, prix masqué, proches, axe", async ({
    page,
  }) => {
    await page.goto("/#semaine");
    const selector = page.getByRole("group", { name: "Choisir un exemple" });
    const buttons = selector.getByRole("button");
    await expect(buttons).toHaveCount(3);
    await expect(buttons.first()).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-example=madeleine]")).toBeVisible();
    await buttons.first().focus();
    await page.keyboard.press("Tab");
    await expect(buttons.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(buttons.first()).toHaveAttribute("aria-pressed", "false");
    const panel = page.locator("[data-example=noe]");
    await expect(panel).toBeVisible();
    await expect(panel.getByText("Exemple illustratif").filter({ visible: true })).toHaveCount(1);
    await expect(
      panel.getByAltText(
        "Les mains d'un enfant, vu de haut, alignent des cubes de bois colorés sur un plancher",
      ),
    ).toBeVisible();

    await expect(page.locator(".steps-timeline li")).toHaveCount(4);
    await expect(page.locator('.steps-timeline [data-icon="telephone"]')).toHaveCount(1);
    await expect(page.locator("[data-block=tarifs]")).toHaveCount(0);
    await expect(page.getByRole("article", { name: "Les aides possibles" })).toBeVisible();
    await expect(page.getByRole("link", { name: "J'ai besoin de relais" })).toBeVisible();
    await expectNoSeriousAxeViolations(page);
  });
});

test.describe("Accueil (P2.3)", () => {
  test("blocs 9 à 12 : recherche de commune au clavier, appel final, recrutement, axe", async ({
    page,
  }) => {
    await page.goto("/#territoire");
    const input = page.getByRole("combobox", { name: "Votre commune ou votre code postal" });
    await input.fill("Vitry");
    const options = page.getByRole("option");
    await expect(options.first()).toContainText("Vitry-sur-Seine");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    // L'agence la plus proche vient des données (data/idf-communes.json, recalculé le 05/10/2026
    // après le passage à deux agences) : la nommer en dur avait figé « Youdom Care Val-de-Marne »,
    // une agence retirée depuis (docs/AUDIT_GLOBAL.md §9).
    const vitry = communes.communes.find((c) => c.nom === "Vitry-sur-Seine");
    const agenceVitry = siteConfig.agences.find((a) => a.id === vitry?.agence);
    await expect(page.locator("[data-result=oui]")).toHaveText(
      `Oui, nous intervenons à Vitry-sur-Seine. Votre agence la plus proche : ${agenceVitry?.nom}.`,
    );

    await input.fill("Marseille");
    await page.getByRole("button", { name: "Vérifier" }).click();
    await expect(page.locator("[data-result=hors]")).toContainText(
      "Nous intervenons à Paris et en Île-de-France.",
    );

    await expect(page.getByRole("region", { name: "Parlons de votre situation." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Voir les offres" })).toBeVisible();
    await expectNoSeriousAxeViolations(page);
  });
});

test.describe("Accueil (P4b.3 parcours « Pour qui cherchez-vous de l'aide ? »)", () => {
  test("au clavier : chaque choix mène à sa page dédiée, axe", async ({ page }) => {
    await page.goto("/");
    const picker = page.getByRole("group", { name: "Pour qui cherchez-vous de l'aide ?" });
    // 02/11/2026 : les cinq publics mènent à leur page, plus au panneau du bloc 2.
    await expect(picker.getByRole("button")).toHaveCount(0);
    await expect(picker.getByRole("link")).toHaveCount(6);
    const undecided = picker.getByRole("link", { name: "Je ne sais pas encore" });
    await expect(undecided).toHaveAttribute("href", /^\/etre-rappele\/\?motif=inconnu$/);
    await expect(picker.getByRole("link", { name: "Pour moi : j'aide un proche" })).toHaveAttribute(
      "href",
      /^\/aidants\/?$/,
    );
    await expectNoSeriousAxeViolations(page);

    const parent = picker.getByRole("link", { name: "Pour un parent âgé" });
    await parent.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/personnes-agees\/?$/);
  });

  test("en mouvement réduit, la page reste entièrement lisible et immobile", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    // Aucune révélation n'est armée : rien n'est caché, même sous le pli.
    await expect(page.locator(".m-reveal[data-reveal]")).toHaveCount(0);
    const cards = page.locator(".situation-card");
    await expect(cards).toHaveCount(7);
    for (const card of await cards.all()) {
      await expect(card).toHaveCSS("opacity", "1");
    }
    await expect(page.getByRole("region", { name: "Comment ça commence" })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Et vous, qui prend soin de vous ?" }),
    ).toBeVisible();
    await expect(page.getByRole("region", { name: "Parlons de votre situation." })).toBeVisible();
  });
});

test.describe("Accueil (P4b.3 sans JavaScript)", () => {
  test.use({ javaScriptEnabled: false });

  test("le parcours est six liens et toutes les situations restent visibles", async ({ page }) => {
    await page.goto("/");
    const picker = page.getByRole("group", { name: "Pour qui cherchez-vous de l'aide ?" });
    await expect(picker.getByRole("button")).toHaveCount(0);
    const links = picker.getByRole("link");
    await expect(links).toHaveCount(6);
    await expect(links.first()).toHaveAttribute("href", /^\/personnes-agees\/?$/);
    await expect(links.last()).toHaveAttribute("href", /^\/etre-rappele\/\?motif=inconnu$/);
    const situations = page.getByRole("region", { name: "Que vivez-vous en ce moment ?" });
    await expect(situations.locator(".situation-card")).toHaveCount(7);
    await expect(situations.locator(".situation-card").first()).toBeVisible();
    await expect(situations.locator("[data-panel]")).toHaveCount(5);
    await expect(situations.locator("[data-panel]").first()).toBeHidden();
  });
});
