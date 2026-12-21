// Demande de confirmation avant une action définitive, affichée par <Confirmation /> (voir App.tsx).

export interface Demande {
  /** Question posée : « Supprimer cet avis ? » */
  titre: string;
  /** Conséquence de l'action, si elle mérite d'être précisée */
  texte?: string;
  /** Libellé du bouton qui valide : le verbe de l'action */
  action?: string;
}

type Afficher = (demande: Demande, repondre: (ok: boolean) => void) => void;
let afficher: Afficher | null = null;

/** Branche la fenêtre qui affiche les demandes ; renvoie de quoi la débrancher. */
export const brancherConfirmation = (f: Afficher) => {
  afficher = f;
  return () => { if (afficher === f) afficher = null; };
};

/** `if (!(await demanderConfirmation({ titre }))) return;` — sans fenêtre branchée, la réponse est non. */
export const demanderConfirmation = (demande: Demande) =>
  new Promise<boolean>((repondre) => (afficher ? afficher(demande, repondre) : repondre(false)));
