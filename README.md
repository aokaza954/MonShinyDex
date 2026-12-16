# MonShinyDex

Personal project to record the progression of my Shinydex with features I didn't find on existing models, runs locally.



## Essayer la branche `test`

Lancer `python -m http.server 8765` (ou `py -m http.server 8765` sous Windows) à la racine, puis ouvrir <http://localhost:8765/>. Cette adresse isole le stockage local de celui du site GitHub Pages. Pour essayer une vraie collection, importer une **copie** de son export JSON dans cette adresse, sans activer la synchronisation ni le partage.

- Les nouvelles fiches et shasses choisissent un opus exact. Les anciens groupes restent lisibles et modifiables sans migration. Les objectifs qui visaient un groupe continuent à inclure les versions de ce groupe ; un filtre par opus ne lui attribue aucune fiche ambiguë.
- Une sauvegarde de jeu peut préciser un ancien libellé à l’import : l’aperçu indique le jeu et demande de cocher la mise à jour. Pas de choix arbitraire si les données d’origine ou la correspondance ne permettent pas de trancher.
- Les cartes Visuel utilisent les sigles disponibles avec leur provenance dans `assets/game-sigles/Sources-Sigle.csv`. Les autres jeux gardent un libellé. Une version choisie uniquement pour le rendu de la carte ne change pas la capture.

- En partage manuel Rivalités, une capture précisée ne remplace pas d’office l’ancien score. Pour le remplacer, décoche l’ancien score et coche la fiche mise à jour.

### Régression locale

Dans un premier terminal, lance le serveur HTTP à la racine sur le port 8765. Avec Playwright (Node et Python), Chromium et `@electric-sql/pglite` installés :

```sh
python build-version.py
BASE_URL=http://127.0.0.1:8765 node --test tests/*.spec.cjs
python tests/versions-ui.py
node tests/rivals-browser.cjs
python tests/drive-browser.py
```

On peut indiquer un exécutable existant via `CHROMIUM` (Node) et `CHROMIUM_EXECUTABLE` (Python). Les tests portent sur des captures fictives, du stockage local, les exports Visuel, les scripts SQL de Rivalités et une simulation de Drive. Ils n’utilisent ni comptes ni données réelles : la connexion Google et les services de production restent à valider séparément.

Pour les validations avec comptes Google avant fusion : [environnement de test local](TEST-GOOGLE.md).
