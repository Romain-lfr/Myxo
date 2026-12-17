-- Ingrédient optionnel dans une recette. N'efface aucune donnée : les dosages existants restent obligatoires.
-- Rejouable sans risque.
ALTER TABLE _dosage ADD COLUMN IF NOT EXISTS facultatif BOOLEAN NOT NULL DEFAULT FALSE;

-- L'ancienne signature (5 paramètres) doit disparaître, sinon les appels à 5 arguments deviennent ambigus.
-- Ils continuent de marcher avec la nouvelle : p_facultatif vaut FALSE par défaut.
DROP FUNCTION IF EXISTS ajouter_dosage(VARCHAR, VARCHAR, NUMERIC, VARCHAR, VARCHAR);

CREATE OR REPLACE FUNCTION ajouter_dosage(
    p_idCocktail   VARCHAR(13),
    p_idIngredient VARCHAR(13),
    p_quantite     NUMERIC(6,2),
    p_unite        VARCHAR(20),
    p_idEtape      VARCHAR(13) DEFAULT NULL,
    p_facultatif   BOOLEAN     DEFAULT FALSE
)
RETURNS _dosage AS $$
DECLARE
    v_result _dosage;
BEGIN
    INSERT INTO _dosage (idCocktail, idIngredient, quantite, unite, idEtape, facultatif)
    VALUES (p_idCocktail, p_idIngredient, p_quantite, TRIM(p_unite), p_idEtape, COALESCE(p_facultatif, FALSE))
    RETURNING * INTO v_result;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql;
