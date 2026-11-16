import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findLogo } from "./logo";

describe("jsonld/findLogo", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "yc-logo-"));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("renvoie null quand le dossier ne contient aucun logo (Q-CONTENU-6)", () => {
    expect(findLogo(dir)).toBeNull();
  });

  it("trouve le logo réel du dépôt, sous son nom de fichier", () => {
    // 16/11/2026 : « logo-youdom-care.png » existait sans être reconnu, et Organization.logo
    // était omis de tout le site. Ce test interdit que ça recommence.
    expect(findLogo()).toBe("/images/marque/logo-youdom-care.png");
  });

  it("renvoie le chemin web du premier logo trouvé, le SVG d'abord", async () => {
    await writeFile(path.join(dir, "logo.png"), "png");
    expect(findLogo(dir)).toBe("/images/marque/logo.png");
    await writeFile(path.join(dir, "logo.svg"), "<svg/>");
    expect(findLogo(dir)).toBe("/images/marque/logo.svg");
  });
});
