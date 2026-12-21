import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

/** Remonte en haut à chaque changement de page, « Précédent » et « ← Retour » compris. */
export default function RemonterEnHaut() {
  const { key } = useLocation();

  // Sinon le navigateur remet lui-même l'ancienne position sur « Précédent »
  useLayoutEffect(() => { window.history.scrollRestoration = "manual"; }, []);

  useLayoutEffect(() => { window.scrollTo(0, 0); }, [key]);

  return null;
}
