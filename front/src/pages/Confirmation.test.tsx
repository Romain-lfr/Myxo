import { describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor } from '@testing-library/react';
import { demanderConfirmation } from '../utils/confirmation';
import type { Demande } from '../utils/confirmation';
import { rendre } from '../test/utils';

// `rendre` affiche déjà <Confirmation /> à côté de la page
async function demander(demande: Demande = { titre: 'Supprimer cet avis ?' }) {
  const { user } = rendre(<p>Page</p>);
  const reponse = vi.fn();
  act(() => { demanderConfirmation(demande).then(reponse); });
  return { user, reponse, fenetre: await screen.findByRole('alertdialog') };
}

describe('Confirmation', () => {
  it('affiche la question, la conséquence et le verbe de l’action', async () => {
    const { fenetre } = await demander({ titre: 'Retirer la photo ?', texte: 'Tes initiales la remplaceront.', action: 'Retirer' });
    expect(fenetre).toHaveAccessibleName('Retirer la photo ?');
    expect(fenetre).toHaveAccessibleDescription('Tes initiales la remplaceront.');
    expect(screen.getByRole('button', { name: 'Retirer' })).toBeInTheDocument();
  });

  it.each([['Supprimer', true], ['Annuler', false]])('« %s » répond %s et ferme la fenêtre', async (bouton, attendu) => {
    const { user, reponse } = await demander();
    await user.click(screen.getByRole('button', { name: bouton }));
    expect(reponse).toHaveBeenCalledExactlyOnceWith(attendu);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('un clic sur le fond annule, un clic dans la fenêtre ne fait rien', async () => {
    const { user, reponse, fenetre } = await demander();
    await user.click(screen.getByText('Supprimer cet avis ?'));
    expect(reponse).not.toHaveBeenCalled();
    await user.click(fenetre);
    expect(reponse).toHaveBeenCalledExactlyOnceWith(false);
  });

  it.each([
    ['Échap', (f: HTMLElement) => (f as HTMLDialogElement).close()], // le navigateur ferme la fenêtre lui-même
    ['page précédente', () => window.dispatchEvent(new PopStateEvent('popstate'))],
  ])('%s annule', async (_nom, fermer) => {
    const { reponse, fenetre } = await demander();
    act(() => { fermer(fenetre); });
    await waitFor(() => expect(reponse).toHaveBeenCalledExactlyOnceWith(false));
  });

  it('sans fenêtre à l’écran, la réponse est non', async () => {
    await expect(demanderConfirmation({ titre: 'Supprimer ?' })).resolves.toBe(false);
  });
});
