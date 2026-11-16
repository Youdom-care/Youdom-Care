/*
 * Crédit d'impôt pour l'emploi d'un salarié à domicile : le calcul, et lui seul.
 *
 * Les règles sont **celles publiées sur /tarifs-et-aides/credit-d-impot-et-avance-immediate/**,
 * dont la source est service-public.gouv.fr (vérifiée le 15/04/2026). Les constantes ci-dessous
 * sont reprises des montants affichés sur cette page ; un test
 * (`credit-impot.test.ts`) relit `content/aides/credit-d-impot-et-avance-immediate.json` et
 * échoue si l'un des deux change sans l'autre. C'est ce qui garantit qu'une mise à jour des
 * montants publiés ne laisse pas le simulateur calculer avec d'anciens chiffres.
 *
 * Aucun tarif Youdom Care n'intervient ici : le simulateur part d'un montant saisi par la
 * personne, et ne propose aucun prix.
 */

/** Taux du crédit d'impôt : 50 % des dépenses retenues. */
export const TAUX = 0.5;

/** Plafond annuel de dépenses, cas général. */
export const PLAFOND_BASE = 12_000;

/** Majoration par enfant à charge, par membre du foyer et par ascendant de plus de 65 ans. */
export const MAJORATION = 1_500;

/** Plafond maximal une fois les majorations appliquées. */
export const PLAFOND_MAJORE_MAX = 15_000;

/** Plafond applicable à une personne invalide ou dépendante : il ignore les majorations. */
export const PLAFOND_INVALIDITE = 20_000;

export interface SituationFiscale {
  /** Dépenses d'aide à domicile réglées dans l'année, en euros. */
  depenses: number;
  /** Nombre d'enfants à charge. */
  enfants: number;
  /** Nombre de membres du foyer âgés de plus de 65 ans. */
  seniors: number;
  /** Carte d'invalidité, ou pension d'invalidité de 3e catégorie. */
  invalidite: boolean;
}

export interface Estimation {
  /** Plafond de dépenses applicable à cette situation. */
  plafond: number;
  /** Dépenses effectivement retenues : le montant saisi, borné par le plafond. */
  retenu: number;
  /** Crédit d'impôt : la moitié des dépenses retenues. */
  credit: number;
  /** Ce qui reste réellement à charge, une fois le crédit déduit. */
  reste: number;
  /** Vrai quand le plafond est atteint : au-delà, dépenser plus n'ouvre plus de droit. */
  plafonne: boolean;
}

/**
 * Plafond de dépenses d'une situation. L'invalidité donne 20 000 € et **remplace** le calcul par
 * majorations : c'est un plafond distinct, pas un cumul (service-public.gouv.fr).
 */
export function plafondDe({ enfants, seniors, invalidite }: Omit<SituationFiscale, "depenses">) {
  if (invalidite) return PLAFOND_INVALIDITE;
  const majore = PLAFOND_BASE + MAJORATION * (Math.max(0, enfants) + Math.max(0, seniors));
  return Math.min(majore, PLAFOND_MAJORE_MAX);
}

/** Estimation du crédit d'impôt pour une situation donnée. Montants arrondis à l'euro. */
export function estimer(situation: SituationFiscale): Estimation {
  const plafond = plafondDe(situation);
  const depenses = Math.max(0, situation.depenses);
  const retenu = Math.min(depenses, plafond);
  const credit = Math.round(retenu * TAUX);
  return {
    plafond,
    retenu,
    credit,
    reste: Math.round(depenses - credit),
    plafonne: depenses > plafond,
  };
}
