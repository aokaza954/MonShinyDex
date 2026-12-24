# Lieux et talents – référentiels locaux

Les données sont des suggestions, pas un validateur de légalité des shiny. Les captures
restent des champs texte compatibles avec les sauvegardes et partages existants.
Aucune migration Supabase. Aucun appel de données externe au moment de remplir une fiche.

## Sources et attribution
- [PokéAPI](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv) : noms français et identifiants, lieux attestés par les rencontres de chaque version, historique des talents et introduction des formes. CSV récupérés le 24/12/2026.
- [PKHeX](https://github.com/kwsch/PKHeX) (GPL-3.0) : faits issus des tables de lieux en français et des tables personnelles par jeu ; les formats des enregistrements servent au générateur, sans réutiliser le code C# du logiciel. Archive récupérée le 24/12/2026.
- [Poképédia](https://www.pokepedia.fr/) : titres des pages des catégories de lieux par jeu, y compris les routes du Pokéwalker. Attribution aux contributeurs de Poképédia, [CC BY-NC-SA 3.0](https://www.pokepedia.fr/Pok%C3%A9p%C3%A9dia:Copyrights). Les données dérivées de ces catégories sont distribuées sous la même licence. Les descriptions et images ne sont pas reprises.
- [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/List_of_locations_by_index_number) : documentation des plages d'indices et séparation des versions. Utilisation de référence, pas copie des articles.

Les noms et données de Pokémon restent la propriété de leurs ayants droit. Le fichier
`capture-reference-audit.json` fournit les empreintes des sources ainsi que les volumes
par jeu. Ces nombres ne sont pas des taux d'exhaustivité.

## Reconstruction
Placer dans un dossier les CSV PokéAPI (voir les appels `rows()` du générateur),
l'archive PKHeX décompressée sous `PKHeX-master/`, et `categories.json` contenant
les listes de titres par catégorie de Poképédia (requêtes MediaWiki
`action=query&list=categorymembers&cmtype=page`, pagination si nécessaire).
Puis exécuter :

    python tools/build-capture-reference.py /chemin/vers/les/sources
    python build-version.py

Les licences des sources s'appliquent aux données correspondantes ; elles ne sont pas
présumées couvrir les marques ni les autres ressources du site.

## Limites de couverture
- Toutes les versions du catalogue principal ont un référentiel ; Pokémon GO et Autre
  reposent sur la saisie manuelle et l'historique du jeu. Les lieux réels de GO
  ne constituent pas une liste finie.
- Les plages de lieux PKHeX représentent des données internes, parfois abrégées ;
  les catégories wiki ne couvrent pas systématiquement chaque étage ou bâtiment.
  Les alias connus et entrées inutilisées sont filtrés, mais la vérification exhaustive
  de chaque nom et de chaque exclusivité n'est pas achevée.
- Les talents des espèces standard utilisent les tables personnelles de chaque version
  (lorsqu'elles existent). Les formes alternatives s'appuient sur les données historiques
  de PokéAPI, avec contrôle d'introduction et quelques restrictions propres aux remakes.
  Les formes atypiques ou cas spéciaux nécessitent encore un audit par jeu.
- Pas de talent suggéré dans les jeux sans mécanique de talents (1G/2G, Let's Go,
  Légendes Arceus, Légendes Z-A, GO). La saisie manuelle reste ouverte.
- Les talents cachés ne sont pas une preuve d'obtention possible en shiny dans le jeu.
- Une ancienne valeur, même non reconnue, est conservée. L'historique personnel ne
  propose que les lieux du jeu sélectionné (ou de ses membres pour un ancien groupe).

## Phase 2 — audit des lieux
Voir [LOCATION-AUDIT.md](LOCATION-AUDIT.md) pour le bilan et les limites de la
relecture par version. Le générateur applique automatiquement les corrections
versionnées de `tools/location_audit.py`. Les alias permettent de rechercher un
lieu sous un autre nom sans créer d'entrée géographique en double.
