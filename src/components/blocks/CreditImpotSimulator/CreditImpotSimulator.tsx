"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button/Button";
import { Heading } from "@/components/ui/Heading/Heading";
import { estimer } from "@/lib/aides/credit-impot";

/*
 * Simulateur du crédit d'impôt (demande d'Arcel, 16/11/2026) : « plafond aide à domicile impôt »
 * (98 apparitions, position 25) et « calcul crédit d'impôt aide à domicile » (91, position 26).
 *
 * Tout se calcule **dans le navigateur** : le formulaire n'a ni action ni requête réseau, rien
 * n'est enregistré, ni sur le serveur ni dans le stockage local. C'est la même règle que l'outil
 * « Où en êtes-vous ? » (docs/07 §6), et le site s'y engage sur sa page Cookies.
 *
 * Les règles de calcul sont celles publiées sur cette page même (`src/lib/aides/credit-impot.ts`),
 * et un test les compare aux montants du contenu : le simulateur ne peut pas diverger de ce que la
 * page affiche.
 *
 * Aucun tarif Youdom Care : la personne saisit son propre montant annuel. Le résultat est annoncé
 * dans une région polie (`aria-live`), les erreurs sont reliées au champ par `aria-describedby`,
 * et le tout tient à 320 px.
 */

const EUROS = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export interface CreditImpotSimulatorProps {
  /** Date de vérification de la page, telle qu'elle est publiée (ISO). */
  verifieLe: string;
  /** Lien de rappel, pour le bouton sous le résultat. */
  rappelHref: string;
}

function dateLisible(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function CreditImpotSimulator({ verifieLe, rappelHref }: CreditImpotSimulatorProps) {
  const id = useId();
  const [depenses, setDepenses] = useState("");
  const [enfants, setEnfants] = useState("0");
  const [seniors, setSeniors] = useState("0");
  const [invalidite, setInvalidite] = useState(false);

  const saisi = depenses.trim().replace(",", ".");
  const montant = saisi === "" ? null : Number(saisi);
  const erreur =
    montant === null
      ? null
      : Number.isNaN(montant)
        ? "Indiquez un montant en euros, par exemple 4800."
        : montant < 0
          ? "Le montant ne peut pas être négatif."
          : null;

  const estimation =
    montant !== null && erreur === null && montant > 0
      ? estimer({
          depenses: montant,
          enfants: Number(enfants) || 0,
          seniors: Number(seniors) || 0,
          invalidite,
        })
      : null;

  const champ = "min-h-12 w-full rounded-button border border-field-border bg-white px-3";

  return (
    <div className="glass rounded-card p-5 sm:p-6">
      <Heading level={2} visual={3} id={`${id}-titre`}>
        Estimer votre crédit d&apos;impôt
      </Heading>
      <p className="mt-2">
        Indiquez ce que vous dépensez dans l&apos;année pour l&apos;aide à domicile. Le calcul se
        fait sur votre appareil : rien n&apos;est envoyé, rien n&apos;est conservé.
      </p>

      <form
        className="mt-5 grid gap-4 sm:grid-cols-2"
        aria-labelledby={`${id}-titre`}
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="sm:col-span-2">
          <label className="block font-bold" htmlFor={`${id}-depenses`}>
            Montant dépensé dans l&apos;année, en euros
          </label>
          <input
            id={`${id}-depenses`}
            className={champ}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={depenses}
            placeholder="4800"
            aria-describedby={erreur ? `${id}-erreur` : `${id}-aide`}
            aria-invalid={erreur ? true : undefined}
            onChange={(e) => setDepenses(e.target.value)}
          />
          <p id={`${id}-aide`} className="m-0 mt-1 text-small text-text-soft">
            Le total payé pour l&apos;aide à domicile sur douze mois.
          </p>
          {erreur ? (
            <p
              id={`${id}-erreur`}
              role="alert"
              className="m-0 mt-1 text-small font-bold text-action"
            >
              {erreur}
            </p>
          ) : null}
        </div>

        <div>
          <label className="block font-bold" htmlFor={`${id}-enfants`}>
            Enfants à charge
          </label>
          <input
            id={`${id}-enfants`}
            className={champ}
            type="number"
            min={0}
            max={12}
            step={1}
            inputMode="numeric"
            value={enfants}
            onChange={(e) => setEnfants(e.target.value)}
          />
        </div>

        <div>
          <label className="block font-bold" htmlFor={`${id}-seniors`}>
            Membres du foyer de plus de 65 ans
          </label>
          <input
            id={`${id}-seniors`}
            className={champ}
            type="number"
            min={0}
            max={12}
            step={1}
            inputMode="numeric"
            value={seniors}
            onChange={(e) => setSeniors(e.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex min-h-12 items-start gap-3" htmlFor={`${id}-invalidite`}>
            <input
              id={`${id}-invalidite`}
              type="checkbox"
              className="mt-1 size-5 shrink-0"
              checked={invalidite}
              onChange={(e) => setInvalidite(e.target.checked)}
            />
            <span>
              Vous, ou une personne de votre foyer, êtes titulaire de la carte d&apos;invalidité ou
              d&apos;une pension d&apos;invalidité de 3<sup>e</sup> catégorie
            </span>
          </label>
        </div>
      </form>

      <div aria-live="polite" className="mt-5">
        {estimation ? (
          <div className="rounded-card bg-white p-4">
            <dl className="m-0 grid gap-3 sm:grid-cols-3">
              <div>
                <dt className="text-small font-bold text-teal-900">Dépenses retenues</dt>
                <dd className="tabular-figures m-0 text-h4">{EUROS.format(estimation.retenu)}</dd>
              </div>
              <div>
                <dt className="text-small font-bold text-teal-900">Crédit d&apos;impôt</dt>
                <dd className="tabular-figures m-0 text-h4 text-action">
                  {EUROS.format(estimation.credit)}
                </dd>
              </div>
              <div>
                <dt className="text-small font-bold text-teal-900">Reste réellement à charge</dt>
                <dd className="tabular-figures m-0 text-h4">{EUROS.format(estimation.reste)}</dd>
              </div>
            </dl>
            {estimation.plafonne ? (
              <p className="m-0 mt-3">
                Votre plafond de dépenses est de {EUROS.format(estimation.plafond)} : au-delà, les
                sommes versées n&apos;ouvrent plus de droit au crédit d&apos;impôt.
              </p>
            ) : null}
            <p className="m-0 mt-3">
              Avec l&apos;avance immédiate, cette moitié est déduite chaque mois, au moment du
              paiement, plutôt qu&apos;une fois l&apos;an suivant.
            </p>
            <p className="m-0 mt-4">
              <Button href={rappelHref}>Faire le point avec un conseiller</Button>
            </p>
          </div>
        ) : (
          <p className="m-0 text-text-soft">
            Le résultat s&apos;affichera ici dès que vous aurez indiqué un montant.
          </p>
        )}
      </div>

      <p className="m-0 mt-4 text-small text-text-soft">
        Estimation indicative selon les règles en vigueur au {dateLisible(verifieLe)}. Votre
        situation exacte est déterminée par l&apos;administration fiscale. Le cas particulier de la
        première année d&apos;emploi direct d&apos;un salarié, qui relève d&apos;un plafond propre,
        n&apos;est pas pris en compte : Youdom Care intervient en mode prestataire ou mandataire.
      </p>
    </div>
  );
}
