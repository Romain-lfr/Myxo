import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateCompteDto } from './dto/update-compte.dto';
import { codePrisma } from '../commun/erreurs';

// Photo de profil d'un compte (au plus une, typeimage « profil »)
const PHOTO = {
  where: { typeimage: 'profil' as const },
  select: { urlimage: true },
  take: 1,
};

// { …, image: [{ urlimage }] } → { …, photo: urlimage | null }
function avecPhoto<T extends { image: { urlimage: string }[] }>({
  image,
  ...compte
}: T) {
  return { ...compte, photo: image[0]?.urlimage ?? null };
}

/** Part minimale des ingrédients obligatoires à avoir pour qu'un cocktail soit « presque réalisable » */
const PART_MIN = 0.5;
/** … et nombre maximum d'ingrédients obligatoires manquants */
const MAX_INGREDIENTS_MANQUANTS = 2;

@Injectable()
export class CompteService {
  constructor(private prisma: PrismaService) {}

  async getMonCompte(idcompte: string) {
    const compte = await this.prisma.compte.findUnique({
      where: { idcompte },
      select: {
        idcompte: true,
        pseudo: true,
        mailcompte: true,
        numtel: true,
        dateinscription: true,
        datenaissance: true,
        role: true,
        image: PHOTO,
      },
    });
    return compte && avecPhoto(compte);
  }

  async getMesCocktails(idcompte: string) {
    return this.prisma.cocktail.findMany({
      where: { idcompte },
      include: {
        image: true,
      },
    });
  }

  async getMesFavoris(idcompte: string) {
    return this.prisma.favori.findMany({
      where: { idcompte },
      include: {
        cocktail: {
          include: {
            image: true,
          },
        },
      },
    });
  }

  async getMesAvis(idcompte: string) {
    return this.prisma.avis.findMany({
      where: { idcompte },
      include: {
        cocktail: { select: { nomcocktail: true } },
      },
      orderBy: { dateavis: 'desc' },
    });
  }

  async ajouterFavori(idcompte: string, idcocktail: string) {
    const result = await this.prisma.$queryRaw<Record<string, unknown>[]>`
      SELECT * FROM ajouter_favori(${idcompte}::varchar, ${idcocktail}::varchar)
    `;
    return result[0];
  }

  async supprimerFavori(idcompte: string, idcocktail: string) {
    return this.prisma.favori.delete({
      where: {
        idcompte_idcocktail: { idcompte, idcocktail },
      },
    });
  }

  async isFavori(idcompte: string, idcocktail: string) {
    const favori = await this.prisma.favori.findUnique({
      where: {
        idcompte_idcocktail: { idcompte, idcocktail },
      },
    });
    return { isFavori: !!favori };
  }

  async rechercherComptes(recherche: string) {
    const comptes = await this.prisma.compte.findMany({
      where: {
        pseudo: { contains: recherche, mode: 'insensitive' },
      },
      select: {
        idcompte: true,
        pseudo: true,
        dateinscription: true,
        image: PHOTO,
      },
    });
    return comptes.map(avecPhoto);
  }

  async modifierCompte(idcompte: string, data: UpdateCompteDto) {
    try {
      return await this.prisma.compte.update({
        where: { idcompte },
        data: {
          ...(data.pseudo ? { pseudo: data.pseudo } : {}),
          ...(data.mailcompte
            ? { mailcompte: data.mailcompte.toLowerCase() }
            : {}),
          ...(data.numtel !== undefined ? { numtel: data.numtel } : {}),
        },
        select: {
          idcompte: true,
          pseudo: true,
          mailcompte: true,
          numtel: true,
          dateinscription: true,
          datenaissance: true,
          role: true,
        },
      });
    } catch (e: unknown) {
      if (codePrisma(e) === 'P2002') {
        throw new ConflictException('Ce pseudo ou cet email est déjà utilisé');
      }
      throw e;
    }
  }

  async getMonFrigo(idcompte: string) {
    return this.prisma.frigo.findUnique({
      where: { idcompte },
      include: {
        frigo_composition: {
          include: { ingredient: true },
          orderBy: { ingredient: { nomingredient: 'asc' } },
        },
      },
    });
  }

  async ajouterIngredientFrigo(
    idcompte: string,
    idingredient: string,
    quantite: number,
    unite: string,
  ) {
    const frigo = await this.prisma.frigo.findUnique({ where: { idcompte } });
    return this.prisma.frigo_composition.upsert({
      where: {
        idfrigo_idingredient: { idfrigo: frigo!.idfrigo, idingredient },
      },
      update: { quantite, unite },
      create: { idfrigo: frigo!.idfrigo, idingredient, quantite, unite },
    });
  }

  async supprimerIngredientFrigo(idcompte: string, idingredient: string) {
    const frigo = await this.prisma.frigo.findUnique({ where: { idcompte } });
    return this.prisma.frigo_composition.delete({
      where: {
        idfrigo_idingredient: { idfrigo: frigo!.idfrigo, idingredient },
      },
    });
  }

  async getCocktailsRealisables(idcompte: string, estMineur: boolean) {
    const frigo = await this.prisma.frigo.findUnique({
      where: { idcompte },
      include: { frigo_composition: true },
    });

    if (!frigo || frigo.frigo_composition.length === 0) return [];

    const ingredientsFrigo = frigo.frigo_composition.map((f) => f.idingredient);

    const cocktails = await this.prisma.cocktail.findMany({
      where: {
        statut: 'publi_',
        dosage: { some: {} }, // un cocktail sans ingrédient n'est pas « réalisable »
        ...(estMineur ? { alcool: false } : {}),
      },
      include: {
        image: true,
        avis: { select: { noteavis: true } },
        dosage: true,
      },
    });

    // Filtrer côté Node : tous les ingrédients obligatoires sont dans le frigo,
    // et au moins un ingrédient (sinon une recette 100 % optionnelle sortirait toujours)
    const dansFrigo = (d: { idingredient: string }) =>
      ingredientsFrigo.includes(d.idingredient);
    return cocktails.filter(
      (c) =>
        c.dosage.every((d) => d.facultatif || dansFrigo(d)) &&
        c.dosage.some(dansFrigo),
    );
  }

  /**
   * Cocktails dont on a au moins la moitié des ingrédients obligatoires et à qui il en manque
   * 1 ou 2 (`manquants`). Les optionnels (glaçons, déco…) ne comptent pas.
   * Ceux à qui il manque le moins viennent en premier.
   */
  async getCocktailsPresqueRealisables(idcompte: string, estMineur: boolean) {
    const frigo = await this.prisma.frigo.findUnique({
      where: { idcompte },
      include: { frigo_composition: true },
    });

    if (!frigo || frigo.frigo_composition.length === 0) return [];

    const ingredientsFrigo = frigo.frigo_composition.map((f) => f.idingredient);

    const cocktails = await this.prisma.cocktail.findMany({
      where: {
        statut: 'publi_',
        dosage: {
          some: { idingredient: { in: ingredientsFrigo }, facultatif: false },
        },
        ...(estMineur ? { alcool: false } : {}),
      },
      include: {
        image: true,
        avis: { select: { noteavis: true } },
        dosage: { include: { ingredient: true } },
      },
      orderBy: { nomcocktail: 'asc' },
    });

    return cocktails
      .flatMap(({ dosage, ...cocktail }) => {
        const obligatoires = dosage.filter((d) => !d.facultatif);
        const manquants = obligatoires
          .filter((d) => !ingredientsFrigo.includes(d.idingredient))
          .map((d) => d.ingredient);
        const presents = obligatoires.length - manquants.length;
        const presque =
          manquants.length > 0 &&
          manquants.length <= MAX_INGREDIENTS_MANQUANTS &&
          presents >= obligatoires.length * PART_MIN;
        return presque ? [{ ...cocktail, manquants }] : [];
      })
      .sort((a, b) => a.manquants.length - b.manquants.length);
  }
}
