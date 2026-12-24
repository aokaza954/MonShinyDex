# Audit des lieux par version — phase 2 (24 décembre 2026)

Le référentiel local est destiné à la saisie des captures, des shasses et des
imports SAV. Il n'est pas un moteur de légalité : un lieu visitable n'implique pas
que chaque espèce puisse y être capturée. Aucun changement de schéma ni de
données de compte.

## Méthode et couverture
- Relecture croisée des tables PKHeX et des rencontres PokéAPI (voir
  [CAPTURE-REFERENCE.md](CAPTURE-REFERENCE.md)).
- Recherche de 1 477 libellés distincts du référentiel initial dans l'index
  MediaWiki de Poképédia : 1 188 avaient une page ou une redirection (dont 154
  redirections), 289 n'avaient pas de page exacte. Une redirection ne prouve
  pas l'identité géographique : les sous-zones de Hisui, par exemple, sont
  souvent documentées dans la page de leur zone parente.
- Comparaison des [changements de noms par génération](https://www.pokepedia.fr/Liste_des_noms_chang%C3%A9s_au_fil_des_g%C3%A9n%C3%A9rations),
  [arènes](https://www.pokepedia.fr/Ar%C3%A8ne),
  [Tour de Combat](https://www.pokepedia.fr/Tour_de_Combat),
  [Tour Carillon](https://www.pokepedia.fr/Tour_Carillon),
  [Manoir de l'Étrange](https://www.pokepedia.fr/Manoir_de_l%27%C3%89trange),
  [Ville Noire](https://www.pokepedia.fr/Ville_Noire), [Forêt Blanche](https://www.pokepedia.fr/For%C3%AAt_Blanche)
  et catégories de lieux régionales (Couronneige, Institut Myrtille, Septentria,
  Galar, Paldea, Hisui, Rhode).
- Correction par jeu dans `tools/location_audit.py` : les alias de recherche
  sont distincts des noms affichés, ne modifient pas les captures existantes et
  ne fusionnent pas arbitrairement les sous-zones avec leur région.
- Le détail intégral des ajouts/retraits par version figure dans
  `capture-reference-audit.json`. 5 286 associations jeu–lieu avant, 5 502
  après, 566 alias (comptés par version). Les sept entrées Console Virtuelle
  reprennent leur jeu d'origine. GO et Autre restent en saisie libre.

## Exemples corrigés
- Tour Ferraille (Or/Argent/Cristal) et Tour Carillon (HG/SS).
- Tour de Combat : Cristal mais pas Or/Argent ; disponible dans Émeraude.
- Grotte Revêche (D/P/Pt) / Grotte des Égarés (DE/PS).
- Manoir de l'Étrange limité à Noir 2 / Blanc 2.
- Les deux autels et lacs d'Alola (accès au monde parallèle).
- Arènes et bâtiments secondaires identifiés ; DLC et sous-zones conservés.

## Limites
Les 48 versions à référentiel fixe sont couvertes, pas une certification
exhaustive de chaque étage, zone événementielle, nom affiché selon langue ou
condition de déblocage. Les 289 libellés sans page exacte ne sont pas
automatiquement supprimés : leur existence peut découler de la table interne
ou d'une sous-page. Certaines entrées de bâtiments utilisent un libellé
descriptif lorsqu'il n'existe pas d'identifiant distinct de lieu de rencontre.
Les titres de Poképédia ne sont pas une preuve suffisante de l'accessibilité
dans chaque version. Les jeux à clés/événements et les versions récentes
peuvent encore demander des corrections ciblées. Les talents ne sont pas
modifiés dans cette phase.

Les sources et licences restent celles de CAPTURE-REFERENCE.md. Le script de
génération appelle les corrections de phase 2 après la compilation brute.
