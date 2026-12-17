import { describe, expect, it } from 'vitest';
import { accorderUnite, estAPartager } from './portions';

describe('portions', () => {
  it.each([
    ['tranche', 1, 'tranche'],
    ['tranche', 1.5, 'tranche'],
    ['tranche', 2, 'tranches'],
    ['morceau', 3, 'morceaux'],
    ['feuilles', 12, 'feuilles'],
    ['cl', 10, 'cl'],
    ['g', 200, 'g'],
  ])('accorderUnite(%s, %d) → %s', (unite, quantite, attendu) => {
    expect(accorderUnite(unite, quantite)).toBe(attendu);
  });

  it('un verre classique n’est pas à partager, même avec beaucoup de glaçons ou de grammes', () => {
    expect(estAPartager([{ quantite: 20, unite: 'cl' }, { quantite: 200, unite: 'g' }, { quantite: 90, unite: 'glaçons' }])).toBe(false);
    expect(estAPartager([])).toBe(false);
  });

  it('une grande recette est à partager, quelle que soit l’unité de volume', () => {
    expect(estAPartager([{ quantite: '50', unite: 'cl' }, { quantite: '50', unite: 'cl' }])).toBe(true);
    expect(estAPartager([{ quantite: 1, unite: 'l' }])).toBe(true);
    expect(estAPartager([{ quantite: 750, unite: 'ml' }])).toBe(true);
  });
});
