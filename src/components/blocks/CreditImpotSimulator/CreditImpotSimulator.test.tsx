import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CreditImpotSimulator } from "./CreditImpotSimulator";

const props = { verifieLe: "2026-09-20", rappelHref: "/etre-rappele/" };

describe("CreditImpotSimulator", () => {
  it("n'affiche aucun résultat tant qu'aucun montant n'est saisi", () => {
    render(<CreditImpotSimulator {...props} />);
    expect(screen.getByText(/Le résultat s'affichera ici/)).toBeInTheDocument();
    expect(screen.queryByText("Crédit d'impôt")).toBeNull();
  });

  it("calcule la moitié des dépenses et ce qui reste à charge", async () => {
    const user = userEvent.setup();
    render(<CreditImpotSimulator {...props} />);
    await user.type(screen.getByLabelText(/Montant dépensé dans l'année/), "6000");
    expect(screen.getByText("Crédit d'impôt")).toBeInTheDocument();
    // 6 000 € de dépenses : 3 000 € de crédit, 3 000 € restants.
    expect(screen.getAllByText(/3[\s  ]000/).length).toBeGreaterThanOrEqual(2);
  });

  it("applique les majorations et signale le plafond atteint", async () => {
    const user = userEvent.setup();
    render(<CreditImpotSimulator {...props} />);
    await user.type(screen.getByLabelText(/Montant dépensé dans l'année/), "20000");
    expect(screen.getByText(/n'ouvrent plus de droit/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText(/Enfants à charge/));
    await user.type(screen.getByLabelText(/Enfants à charge/), "2");
    // 12 000 + 2 × 1 500 = 15 000 € retenus.
    expect(screen.getAllByText(/15[\s  ]000/).length).toBeGreaterThan(0);
  });

  it("passe au plafond d'invalidité quand la case est cochée", async () => {
    const user = userEvent.setup();
    render(<CreditImpotSimulator {...props} />);
    await user.type(screen.getByLabelText(/Montant dépensé dans l'année/), "25000");
    await user.click(screen.getByLabelText(/carte d'invalidité/));
    expect(screen.getAllByText(/20[\s  ]000/).length).toBeGreaterThan(0);
  });

  it("relie le message d'erreur au champ, et n'affiche pas de résultat", async () => {
    const user = userEvent.setup();
    render(<CreditImpotSimulator {...props} />);
    const champ = screen.getByLabelText(/Montant dépensé dans l'année/);
    await user.type(champ, "beaucoup");
    const erreur = screen.getByRole("alert");
    expect(erreur).toHaveTextContent(/Indiquez un montant en euros/);
    expect(champ).toHaveAttribute("aria-invalid", "true");
    expect(champ.getAttribute("aria-describedby")).toBe(erreur.id);
    expect(screen.queryByText("Crédit d'impôt")).toBeNull();
  });

  it("annonce le résultat dans une région polie et porte la mention d'estimation", async () => {
    const user = userEvent.setup();
    const { container } = render(<CreditImpotSimulator {...props} />);
    await user.type(screen.getByLabelText(/Montant dépensé dans l'année/), "4800");
    const region = container.querySelector("[aria-live='polite']");
    expect(region).not.toBeNull();
    expect(region).toHaveTextContent("Crédit d'impôt");
    expect(
      screen.getByText(/Estimation indicative selon les règles en vigueur au/),
    ).toHaveTextContent("20 septembre 2026");
    expect(screen.getByRole("link", { name: /Faire le point avec un conseiller/ })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/etre-rappele\/?$/),
    );
  });
});
