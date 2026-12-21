// Outils partagés par les tests du front
import type { ReactElement } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import axios from 'axios';
import { vi } from 'vitest';
import Confirmation from '../pages/Confirmation';

export const api = vi.mocked(axios);

// Affiche l'URL courante : permet de vérifier les redirections (navigate)
function Emplacement() {
  const l = useLocation();
  return <div data-testid="emplacement">{l.pathname + l.search}</div>;
}

/**
 * Affiche un composant dans un routeur en mémoire.
 * `route` = URL de départ, `path` = motif de la route (ex. "/cocktail/:nom"),
 * `depuis` = page précédente dans l'historique (pour tester navigate(-1)).
 */
export function rendre(ui: ReactElement, { route = '/', path = '*', depuis }: { route?: string; path?: string; depuis?: string } = {}) {
  const user = userEvent.setup();
  const resultat = render(
    <MemoryRouter initialEntries={depuis ? [depuis, route] : [route]} initialIndex={depuis ? 1 : 0}>
      <Routes>
        <Route path={path} element={ui} />
        <Route path="*" element={null} />
      </Routes>
      <Emplacement />
      <Confirmation />
    </MemoryRouter>,
  );
  return { user, ...resultat };
}

/** Répond à la fenêtre de confirmation ouverte : valide l'action, ou annule. */
export async function repondreConfirmation(user: ReturnType<typeof userEvent.setup>, ok: boolean) {
  const [annuler, valider] = within(await screen.findByRole('alertdialog')).getAllByRole('button');
  await user.click(ok ? valider : annuler);
}

/** URL courante affichée par <Emplacement /> */
export const emplacement = () => document.querySelector('[data-testid="emplacement"]')!.textContent;

/** Faux JWT (seul le contenu compte pour le front, la signature n'est pas vérifiée) */
export function fauxToken(contenu: Record<string, unknown> = { sub: 'CPT-00001' }) {
  const base64url = btoa(JSON.stringify(contenu)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `entete.${base64url}.signature`;
}

/** Simule un utilisateur connecté */
export function connecter({ sub = 'CPT-00001', estMineur = false } = {}) {
  localStorage.setItem('token', fauxToken({ sub, estMineur }));
  localStorage.setItem('estMineur', String(estMineur));
}

/** Erreur axios telle que la renvoie l'API */
export function erreurApi(status: number, message?: string) {
  return { isAxiosError: true, response: { status, data: message ? { message } : {} } };
}

/** Simule une image introuvable (404) : le navigateur déclenche « error » sur l'<img>. */
export function imageIntrouvable(img: HTMLElement) {
  act(() => { img.dispatchEvent(new Event('error')); });
}
