# Living Dex à deux — validation sur test

## Fonctionnement
- Rivalités est accessible directement depuis les cinq onglets mobiles. Les labels sont sur une seule ligne et les cibles tactiles font au moins 44 px.
- La comparaison historique reste indépendante. Le Living Dex utilise uniquement l'union des deux listes de scores confirmées par le serveur pour la rivalité sélectionnée, jamais la collection locale non publiée ni les favoris.
- Générations cumulables, recherche par nom ou numéro, affichage des non-possédés, raccourci manquants seuls, progression cumulée et par génération. Les filtres et le mode sont mémorisés localement par compte et rival.
- Un Pokémon partagé par les deux compte une fois dans la progression ; les exemplaires restent visibles dans les badges et fiches.
- Si les formes sont dissociées, seules les formes explicitement identifiables dans les scores sont créditées. Les formes non précisées restent visibles à part, hors progression des formes.
- Un non-possédé signifie ici absent des deux publications, pas nécessairement absent des collections privées.
- L'accès aux courses est maintenu avec un bandeau compact dans le Living Dex. Les réglages de partage ne sont pas modifiés par ces filtres.
- Aucune migration supplémentaire de la base ni modification des données réelles.

## Tests reproductibles
Avec Node, Playwright, Chromium et @electric-sql/pglite installés :
```sh
CHROMIUM=/chemin/chromium node tests/rivals-browser.cjs
python -m http.server 8080 --bind 127.0.0.1
BASE_URL=http://127.0.0.1:8080 CHROMIUM=/chemin/chromium node --test tests/*.spec.cjs
```

Le parcours Rivalités utilise les RPC SQL dans une base PGlite isolée avec comptes fictifs. Il couvre l'union des scores, les doublons, les filtres cumulés, la recherche, l'absence de fuite de données locales, la dissociation Kanto/Hisui, le traitement des formes inconnues, la mémorisation, le retrait du partage, ainsi que les parcours Rivalités et Race Battle existants. La barre mobile est contrôlée aux largeurs 320, 360, 375, 390 et 430 px.
La suite générale couvre aussi les formes, sauvegardes, PWA hors ligne, réimport, visuels et favoris.

Limites : pas d'essai sur téléphone physique ni sur la base de production ; les préférences locales ne sont pas synchronisées entre appareils. Le Living Dex suit la périodicité d'actualisation de Rivalités.
