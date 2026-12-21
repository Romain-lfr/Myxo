import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import MonFrigo from './MonFrigo';
import { api, connecter, emplacement, rendre, repondreConfirmation } from '../test/utils';

const ingredients = [
  { idingredient: 'ING-00001', nomingredient: 'Menthe', categorie: 'autre' },
  { idingredient: 'ING-00002', nomingredient: 'Mangue', categorie: 'fruit' },
  { idingredient: 'ING-00003', nomingredient: 'Rhum', categorie: 'alcool' },
  { idingredient: 'ING-00004', nomingredient: 'Mystère', categorie: 'inconnue' },
];
const composition = [
  { idingredient: 'ING-00002', quantite: 2, unite: 'pièce', ingredient: { nomingredient: 'Mangue', categorie: 'fruit' } },
];
const cocktails = [
  { idcocktail: 'COK-00001', nomcocktail: 'Smoothie mangue', image: [{ urlimage: '/public/images/1.webp' }], avis: [{ noteavis: 4 }, { noteavis: 5 }] },
  { idcocktail: 'COK-00002', nomcocktail: 'Lassi', image: [], avis: [] },
];

const presqueDe = (id: number, ...manquants: typeof ingredients) => ({
  idcocktail: `COK-0001${id}`, nomcocktail: `Presque ${id}`, image: [], avis: [], manquants,
});

function repondre({ frigo = composition, realisables = cocktails, presque = [] as ReturnType<typeof presqueDe>[] | Error } = {}) {
  api.get.mockImplementation((url: string) => {
    if (url === '/api/compte/frigo') return Promise.resolve({ data: { frigo_composition: frigo } });
    if (url === '/api/compte/frigo/cocktails') return Promise.resolve({ data: realisables });
    if (url === '/api/compte/frigo/cocktails/presque') return presque instanceof Error ? Promise.reject(presque) : Promise.resolve({ data: presque });
    return Promise.resolve({ data: ingredients });
  });
}

const appels = (url: string) => api.get.mock.calls.filter((c) => c[0] === url).length;

async function ouvrir(options?: Parameters<typeof repondre>[0]) {
  connecter();
  repondre(options);
  const rendu = rendre(<MonFrigo />);
  await waitFor(() => expect(api.get).toHaveBeenCalledTimes(4));
  return rendu;
}

describe('MonFrigo', () => {
  it('renvoie vers /login sans token', () => {
    rendre(<MonFrigo />);
    expect(emplacement()).toBe('/login');
    expect(api.get).not.toHaveBeenCalled();
  });

  it('affiche mes ingrédients et les cocktails réalisables', async () => {
    await ouvrir();
    const frigo = within(await screen.findByRole('region', { name: 'Dans mon frigo' }));
    expect(await frigo.findByText('Mangue')).toBeInTheDocument();
    expect(frigo.getByText('2')).toBeInTheDocument();
    expect(frigo.getByText('pièce')).toBeInTheDocument();
    expect(screen.getByText('1 ingrédient · 2 cocktails réalisables')).toBeInTheDocument();
    expect(screen.getByText('Smoothie mangue')).toBeInTheDocument();
    expect(screen.getByText('4,5/5 (2 avis)')).toBeInTheDocument();
    expect(screen.getByText('Aucun avis')).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', '/api/public/images/1.webp');
  });

  it('affiche les messages quand le frigo est vide', async () => {
    await ouvrir({ frigo: [], realisables: [] });
    expect(await screen.findByText(/^Frigo vide !/)).toBeInTheDocument();
    expect(screen.getByText('Aucun cocktail réalisable avec vos ingrédients.')).toBeInTheDocument();
    expect(screen.getByText('0 ingrédient · 0 cocktail réalisable')).toBeInTheDocument();
  });

  it('cliquer sur un cocktail réalisable ouvre sa fiche', async () => {
    const { user } = await ouvrir();
    await user.click(await screen.findByText('Smoothie mangue'));
    expect(emplacement()).toBe('/cocktail/Smoothie%20mangue');
  });

  it('la recherche exclut les ingrédients déjà dans le frigo', async () => {
    const { user } = await ouvrir();
    await screen.findByRole('button', { name: 'Retirer Mangue' });
    await user.type(screen.getByLabelText('Ajouter un ingrédient au frigo'), 'm');
    expect(screen.getByRole('button', { name: 'Menthe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mystère' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mangue' })).not.toBeInTheDocument();
  });

  it('affiche « Aucun résultat » si rien ne correspond', async () => {
    const { user } = await ouvrir();
    await user.type(screen.getByLabelText('Ajouter un ingrédient au frigo'), 'zzz');
    expect(screen.getByText('Aucun résultat')).toBeInTheDocument();
  });

  it.each([
    ['Menthe', 'ING-00001', 'morceau'],
    ['Rhum', 'ING-00003', 'cl'],
    ['Mystère', 'ING-00004', 'cl'],
  ])('ajoute %s avec l’unité par défaut de sa catégorie', async (nom, id, unite) => {
    const { user } = await ouvrir({ frigo: [] });
    await user.type(screen.getByLabelText('Ajouter un ingrédient au frigo'), nom.slice(0, 3));
    await user.click(screen.getByText(nom));
    expect(api.post).toHaveBeenCalledWith(`/api/compte/frigo/${id}`, { quantite: 1, unite }, expect.any(Object));
    // Frigo et cocktails réalisables relus (1 fois au chargement + 1 fois après l'ajout)
    await waitFor(() => expect(appels('/api/compte/frigo')).toBe(2));
    expect(appels('/api/compte/frigo/cocktails')).toBe(2);
    expect(window.location.reload).not.toHaveBeenCalled();
  });

  it('modifie la quantité et l’unité d’un ingrédient', async () => {
    const { user } = await ouvrir();
    await user.click(await screen.findByRole('button', { name: 'Modifier Mangue' }));
    const quantite = screen.getByLabelText('Quantité de Mangue');
    await user.clear(quantite);
    await user.type(quantite, '3');
    await user.selectOptions(screen.getByLabelText('Unité de Mangue'), 'tranche');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['pièce', 'tranche', 'g']);
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(api.post).toHaveBeenCalledWith('/api/compte/frigo/ING-00002', { quantite: 3, unite: 'tranche' }, expect.any(Object));
    await waitFor(() => expect(appels('/api/compte/frigo')).toBe(2));
    expect(screen.queryByLabelText('Quantité de Mangue')).not.toBeInTheDocument();
    expect(window.location.reload).not.toHaveBeenCalled();
  });

  it('renvoie la quantité en nombre même si l’API la fournit en texte (Decimal)', async () => {
    const { user } = await ouvrir({ frigo: [{ ...composition[0], quantite: '2' as unknown as number }] });
    await user.click(await screen.findByRole('button', { name: 'Modifier Mangue' }));
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(api.post).toHaveBeenCalledWith('/api/compte/frigo/ING-00002', { quantite: 2, unite: 'pièce' }, expect.any(Object));
  });

  it('annuler la modification revient à l’affichage', async () => {
    const { user } = await ouvrir();
    await user.click(await screen.findByRole('button', { name: 'Modifier Mangue' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByRole('button', { name: 'Modifier Mangue' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Quantité de Mangue')).not.toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('supprime un ingrédient après confirmation', async () => {
    const { user } = await ouvrir();
    await user.click(await screen.findByRole('button', { name: 'Retirer Mangue' }));
    await repondreConfirmation(user, true);
    expect(api.delete).toHaveBeenCalledWith('/api/compte/frigo/ING-00002', expect.any(Object));
    expect(await screen.findByText(/^Frigo vide !/)).toBeInTheDocument();
    // les cocktails réalisables sont relus : sans cet ingrédient, il peut y en avoir moins
    await waitFor(() => expect(appels('/api/compte/frigo/cocktails')).toBe(2));
    expect(appels('/api/compte/frigo/cocktails/presque')).toBe(2);
  });

  it('ne supprime rien si on annule la confirmation', async () => {
    const { user } = await ouvrir();
    await user.click(await screen.findByRole('button', { name: 'Retirer Mangue' }));
    await repondreConfirmation(user, false);
    expect(api.delete).not.toHaveBeenCalled();
  });

  describe('cocktails presque réalisables', () => {
    it('affiche les ingrédients manquants et les ajoute au frigo en un clic', async () => {
      const { user } = await ouvrir({ presque: [presqueDe(1, ingredients[0], ingredients[2])] });
      const section = within(await screen.findByRole('region', { name: 'Presque prêts' }));
      expect(section.getByText('Presque 1')).toBeInTheDocument();
      expect(section.getByRole('button', { name: 'Ajouter Menthe au frigo' })).toBeInTheDocument();

      await user.click(section.getByRole('button', { name: 'Ajouter Rhum au frigo' }));
      expect(api.post).toHaveBeenCalledWith('/api/compte/frigo/ING-00003', { quantite: 1, unite: 'cl' }, expect.any(Object));
      expect(emplacement()).toBe('/'); // le bouton n'ouvre pas la fiche
      await waitFor(() => expect(appels('/api/compte/frigo/cocktails/presque')).toBe(2));
    });

    it('n’en montre que 6, puis tous avec « Voir les autres »', async () => {
      const { user } = await ouvrir({ presque: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => presqueDe(i, ingredients[0])) });
      const bouton = await screen.findByRole('button', { name: 'Voir les autres (2)' });
      expect(screen.queryByText('Presque 7')).not.toBeInTheDocument();
      await user.click(bouton);
      expect(screen.getByText('Presque 8')).toBeInTheDocument();
      expect(bouton).not.toBeInTheDocument();
    });

    it.each([
      ['liste vide', []],
      ['erreur de l’API', new Error('panne')],
    ])('%s : section cachée, le reste de la page marche', async (_nom, presque) => {
      await ouvrir({ presque });
      expect(await screen.findByText('Smoothie mangue')).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Presque prêts' })).not.toBeInTheDocument();
    });
  });

  it('Retour mène à /compte', async () => {
    const { user } = await ouvrir();
    await user.click(screen.getByRole('button', { name: '← Retour' }));
    expect(emplacement()).toBe('/compte');
  });
});
