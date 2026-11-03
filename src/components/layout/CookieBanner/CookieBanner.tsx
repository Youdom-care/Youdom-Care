"use client";

import Link from "next/link";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button/Button";
import {
  CONSENT_OPEN_EVENT,
  CONSENT_STORAGE_KEY,
  readConsent,
  saveConsent,
  type ConsentChoice,
} from "@/lib/consent/consent";

/*
 * Bandeau de consentement (D-102, Consent Mode v2). Affiché tant qu'aucun choix valable n'est
 * enregistré, et rouvert par « Gérer mes cookies » (`CONSENT_OPEN_EVENT`). Règles CNIL tenues :
 * « Tout refuser » aussi visible et aussi simple que « Tout accepter », au même niveau ; rien
 * n'est déposé avant un choix (l'état par défaut, tout refusé, est posé avant GTM) ; le choix se
 * retire aussi facilement qu'il se donne. Le bandeau ne bloque pas la page : on peut la lire et
 * s'en servir sans répondre (aucun choix vaut refus).
 */

export interface CookieBannerTexts {
  titre: string;
  texte: string;
  lien: { libelle: string; href: string };
  refuser: string;
  accepter: string;
  personnaliser: string;
  enregistrer: string;
  mesure: { libelle: string; texte: string };
  publicite: { libelle: string; texte: string };
}

const subscribe = (onChange: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
};

/** `"aucun"` sans choix valable, `"choisi"` sinon ; `"serveur"` au rendu serveur et à l'hydratation. */
function useStoredState(version: number): "serveur" | "aucun" | "choisi" {
  return useSyncExternalStore(
    subscribe,
    // `version` relit le stockage après un enregistrement fait par ce bandeau.
    () => (version >= 0 && readConsent() ? "choisi" : "aucun"),
    () => "serveur",
  );
}

export function CookieBanner({ texts }: { texts: CookieBannerTexts }) {
  const titleId = useId();
  const [version, setVersion] = useState(0);
  const [reopened, setReopened] = useState(false);
  const [details, setDetails] = useState(false);
  const [choice, setChoice] = useState<ConsentChoice>({ mesure: false, publicite: false });
  const stored = useStoredState(version);

  useEffect(() => {
    const onOpen = () => {
      setChoice(readConsent() ?? { mesure: false, publicite: false });
      setDetails(true);
      setReopened(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  }, []);

  if (stored === "serveur" || (stored === "choisi" && !reopened)) return null;

  function decide(next: ConsentChoice) {
    saveConsent(next);
    setReopened(false);
    setDetails(false);
    setVersion((v) => v + 1);
  }

  return (
    <section
      aria-labelledby={titleId}
      className="cookie-banner fixed inset-x-0 bottom-0 z-[60] p-3 sm:p-4"
      data-consentement=""
    >
      <div className="glass-strong glass-edge mx-auto max-w-3xl rounded-card p-4 text-ink sm:p-5">
        <h2 id={titleId} className="m-0 text-lead font-bold">
          {texts.titre}
        </h2>
        <p className="m-0 mt-2 text-small">
          {texts.texte}{" "}
          <Link href={texts.lien.href} className="font-bold">
            {texts.lien.libelle}
          </Link>
        </p>

        {details ? (
          <fieldset className="m-0 mt-4 grid gap-3 border-0 p-0">
            {(
              [
                ["mesure", texts.mesure],
                ["publicite", texts.publicite],
              ] as const
            ).map(([key, item]) => (
              <label key={key} className="flex items-start gap-3 text-small">
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-teal-700"
                  checked={choice[key]}
                  onChange={(event) => setChoice({ ...choice, [key]: event.target.checked })}
                />
                <span>
                  <strong>{item.libelle}</strong> — {item.texte}
                </span>
              </label>
            ))}
          </fieldset>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {/* Refuser et accepter : même forme, même taille, côte à côte (CNIL). */}
          <Button
            variant="outline"
            onClick={() => decide({ mesure: false, publicite: false })}
            data-consentement-refuser=""
          >
            {texts.refuser}
          </Button>
          <Button
            variant="outline"
            onClick={() => decide({ mesure: true, publicite: true })}
            data-consentement-accepter=""
          >
            {texts.accepter}
          </Button>
          {details ? (
            <Button variant="outline" onClick={() => decide(choice)}>
              {texts.enregistrer}
            </Button>
          ) : (
            <button
              type="button"
              className="min-h-11 font-bold text-link underline"
              onClick={() => setDetails(true)}
            >
              {texts.personnaliser}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Bouton « Gérer mes cookies » : rouvre le bandeau, où que l'on soit. */
export function CookiePreferencesButton({ label }: { label: string }) {
  return (
    <Button variant="outline" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>
      {label}
    </Button>
  );
}
