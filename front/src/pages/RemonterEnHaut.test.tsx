import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, useNavigate } from 'react-router-dom';
import RemonterEnHaut from './RemonterEnHaut';

function Liens() {
  const navigate = useNavigate();
  return (
    <>
      <Link to="/cocktail/Mojito">Fiche</Link>
      <Link to="/?alcool=false">Sans alcool</Link>
      <button onClick={() => navigate(-1)}>Retour</button>
    </>
  );
}

const ouvrir = () => {
  render(<MemoryRouter><RemonterEnHaut /><Liens /></MemoryRouter>);
  return userEvent.setup();
};

describe('RemonterEnHaut', () => {
  it.each(['Fiche', 'Sans alcool'])('remonte en haut en ouvrant « %s »', async (lien) => {
    const user = ouvrir();
    vi.mocked(window.scrollTo).mockClear();
    await user.click(screen.getByText(lien));
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
  });

  it('« Retour » remonte aussi en haut', async () => {
    const user = ouvrir();
    await user.click(screen.getByText('Fiche'));
    vi.mocked(window.scrollTo).mockClear();
    await user.click(screen.getByText('Retour'));
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
  });

  it('empêche le navigateur de remettre l’ancienne position', () => {
    window.history.scrollRestoration = 'auto';
    ouvrir();
    expect(window.history.scrollRestoration).toBe('manual');
  });
});
