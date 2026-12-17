// Quantités d'une recette selon le nombre de personnes.

export const PERSONNES_MAX = 20;

const EN_CL: Record<string, number> = { ml: 0.1, cl: 1, l: 100 };
/** Au-delà de ce volume de liquide, la recette n'est plus pour un seul verre (punch, sangria…). */
const VOLUME_A_PARTAGER_CL = 60;

/** Vrai si le volume total des liquides dépasse largement un verre. `quantite` peut arriver en texte (Decimal). */
export const estAPartager = (dosages: { quantite: number | string; unite: string }[]) =>
  dosages.reduce((total, d) => total + Number(d.quantite) * (EN_CL[d.unite] ?? 0), 0) > VOLUME_A_PARTAGER_CL;

/** « 2 tranche » → « 2 tranches » ; les mesures (cl, ml, l, g) ne s'accordent pas. */
export const accorderUnite = (unite: string, quantite: number) => {
  if (quantite < 2 || unite in EN_CL || unite === "g" || /[sx]$/.test(unite)) return unite;
  return unite.endsWith("eau") ? `${unite}x` : `${unite}s`;
};
