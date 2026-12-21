import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CocktailDetail from "./pages/CocktailDetail";
import Header from "./pages/Header";
import Footer from "./pages/Footer";
import Compte from "./pages/Compte";
import MesCocktails from "./pages/MesCocktails";
import MesFavoris from "./pages/MesFavoris";
import MesAvis from "./pages/MesAvis";
import AjouterCocktail from "./pages/AjouterCocktail";
import AjouterAvis from "./pages/AjouterAvis";
import Recherche from "./pages/Recherche";
import ModifierCocktail from "./pages/ModifierCocktail";
import ModifierCompte from "./pages/ModifierCompte";
import MonFrigo from "./pages/MonFrigo";
import PageIntrouvable from "./pages/PageIntrouvable";
import APropos from "./pages/APropos";
import Confirmation from "./pages/Confirmation";
import RemonterEnHaut from "./pages/RemonterEnHaut";

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <RemonterEnHaut />
      <div className="layout">
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cocktail/:nom" element={<CocktailDetail />} />
        <Route path="/compte" element={<Compte />} />
        <Route path="/compte/cocktails" element={<MesCocktails />} />
        <Route path="/compte/favoris" element={<MesFavoris />} />
        <Route path="/compte/avis" element={<MesAvis />} />
        <Route path="/cocktail/ajouter" element={<AjouterCocktail />} />
        <Route path="/cocktail/:nom/avis" element={<AjouterAvis />} />
        <Route path="/recherche" element={<Recherche />} />
        <Route path="/cocktail/:nom/modifier" element={<ModifierCocktail />} />
        <Route path="/compte/modifier" element={<ModifierCompte />} />
        <Route path="/compte/frigo" element={<MonFrigo />} />
        <Route path="/a-propos" element={<APropos />} />
        <Route path="*" element={<PageIntrouvable />} />
      </Routes>
      <Footer />
      </div>
      <Confirmation />
    </BrowserRouter>
  );
}

export default App;