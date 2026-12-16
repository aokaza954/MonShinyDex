# MonShinyDex

Personal project to record the progression of my Shinydex with features I didn't find on existing models, runs locally.



## Essayer la branche `test`

Lancer `python -m http.server 8765` (ou `py -m http.server 8765` sous Windows) à la racine, puis ouvrir <http://localhost:8765/>. Cette adresse isole le stockage local de celui du site GitHub Pages. Pour essayer une vraie collection, importer une **copie** de son export JSON dans cette adresse, sans activer la synchronisation ni le partage.

- Les nouvelles fiches et shasses choisissent un opus exact. Les anciens groupes restent lisibles et modifiables sans migration. Les objectifs qui visaient un groupe continuent à inclure les versions de ce groupe ; un filtre par opus ne lui attribue aucune fiche ambiguë.
- Une sauvegarde de jeu peut préciser un ancien libellé à l’import : l’aperçu indique le jeu et demande de cocher la mise à jour. Pas de choix arbitraire si les données d’origine ou la correspondance ne permettent pas de trancher.
- Les cartes Visuel utilisent les sigles disponibles avec leur provenance dans `assets/game-sigles/Sources-Sigle.csv`. Les autres jeux gardent un libellé. Une version choisie uniquement pour le rendu de la carte ne change pas la capture.

### Régression locale

```sh
python build-version.py
node --test tests/import-game-versions.spec.cjs
python tests/versions-ui.py
```

Le test d’interface demande Playwright pour Python et Chromium (variable `CHROMIUM_EXECUTABLE` pour indiquer un exécutable existant). Il n’emploie que des Pokémon et sauvegardes de test, sans connecter de compte.
