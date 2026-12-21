import { useEffect, useRef, useState } from "react";
import { brancherConfirmation } from "../utils/confirmation";
import type { Demande } from "../utils/confirmation";
import "./myxo.css";

/** Fenêtre de confirmation unique de l'application, ouverte par `demanderConfirmation()`. */
export default function Confirmation() {
  const fenetre = useRef<HTMLDialogElement>(null);
  const [demande, setDemande] = useState<(Demande & { repondre: (ok: boolean) => void }) | null>(null);

  useEffect(() => brancherConfirmation((d, repondre) => setDemande({ ...d, repondre })), []);

  useEffect(() => {
    if (!demande) return;
    // showModal : focus gardé dans la fenêtre, page derrière inactive, Échap pour fermer
    fenetre.current?.showModal();
    // Page précédente du navigateur : la question n'a plus lieu d'être
    const annuler = () => fenetre.current?.close();
    window.addEventListener("popstate", annuler);
    return () => window.removeEventListener("popstate", annuler);
  }, [demande]);

  const repondre = (ok: boolean) => {
    demande?.repondre(ok);
    setDemande(null);
    fenetre.current?.close();
  };

  return (
    <dialog ref={fenetre} className="confirmation" role="alertdialog" aria-labelledby="confirmation-titre"
      aria-describedby={demande?.texte ? "confirmation-texte" : undefined}
      onClose={() => repondre(false)}
      onClick={(e) => { if (e.target === e.currentTarget) repondre(false); /* clic sur le fond */ }}>
      {demande && (
        <div className="confirmation__carte">
          <h2 id="confirmation-titre">{demande.titre}</h2>
          {demande.texte && <p id="confirmation-texte">{demande.texte}</p>}
          <div className="confirmation__actions">
            {/* En premier : c'est lui qui reçoit le focus, Entrée ne supprime donc rien par erreur */}
            <button type="button" className="pill" onClick={() => repondre(false)}>Annuler</button>
            <button type="button" className="pill confirmation__valider" onClick={() => repondre(true)}>{demande.action ?? "Supprimer"}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
