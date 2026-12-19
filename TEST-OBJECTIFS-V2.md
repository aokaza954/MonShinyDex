# Objectifs par forme et export du Living Dex — validation

- Le format historique `ids` reste compatible avec les anciens objectifs. Les nouveaux objectifs ajoutent des cibles ordonnées (`targets`) et un mode de progression. Une cible générique accepte toutes les formes ; une cible précise requiert une forme connue et identique. Un même exemplaire ne remplit pas deux cibles d'une même espèce, et les cibles précises sont affectées avant les génériques.
- Le mode Historique est le défaut (y compris les objectifs déjà créés). Le mode Living Dex strict exclut les évolutions passées. Les évolutions existantes enregistrées dans pastSpecies sont prises en compte sans inventer leur ancienne forme. Les nouvelles évolutions enregistrent une photographie des champs espèce, forme, sexe et jeu. Les Pokémon ayant évolué restent liés à leur fiche actuelle.
- Les objectifs, Bingo, DTQ et leurs PNG utilisent la même résolution des cibles. Les shasses lancées depuis une cible précise préremplissent la forme. Le Pokédex dissocié utilise également les nouvelles formes historiques quand elles sont connues.
- Le menu Formes est retiré, pas le catalogue ni les filtres par forme du Pokédex.
- Le générateur Rivalités exporte la grille filtrée à partir des deux listes confirmées exclusivement ; le total de progression correspond aux générations choisies. Grille paginée (60 cases/page), export PNG par page, masque No spoil conservé, indicateur de sprite non disponible. Aucun nouveau partage ni migration Supabase.

## Vérification
`BASE_URL=http://127.0.0.1:8080 CHROMIUM=/chemin/chromium node --test tests/*.spec.cjs` (serveur HTTP local)
`CHROMIUM=/chemin/chromium node tests/rivals-browser.cjs` (Playwright et PGlite)
Tests : deux Sancoki Orient/Occident, doublons distincts, priorité de la forme précise, ancien Tarinor évolué, histoire et mode strict, ancienne forme inconnue, sprite d'origine Bingo et équipe, cible de shasse, sauvegarde/rechargement, menu mobile, PNG Rivalités et pagination. Contrôle visuel du dialogue à 375 px. Aucun essai sur données de production ou téléphone physique.
