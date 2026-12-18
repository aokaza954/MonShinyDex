# Rivalités — validation de la branche test

Base : 178799a5127a467babc75a5addc005f5dabef4b0. Ne pas fusionner sur main sans validation.

## Comportement et architecture

- La vue « Ce que mon rival voit » (par défaut) utilise les scores confirmés par le serveur, y compris les détails déjà publiés. Le Dex local complet est une vue distincte, sans écriture sur le serveur. Le rival et la vue sont mémorisés localement par compte, la vue par rival. Les anciennes chaînes de jeu et les doublons restent conservés.
- Le partage manuel et les réglages automatiques passent par un aperçu des changements. Un changement de détails est compté comme retrait + ajout. Le partage automatique historique reste global ; les favoris font l’objet d’un consentement séparé par rival.
- Les favoris réutilisent les six favoris ordonnés de Vitrine. Le consentement couvre uniquement le nom et le jeu, explicitement montrés dans l’aperçu. Les surnoms, formes, données techniques et identifiants locaux ne sont pas publiés par ce canal. Le serveur stocke NULL lorsque le consentement est absent ou retiré ; une mise à jour tardive ne peut pas réactiver un partage révoqué.
- Les courses sont retrouvées par la liste des participations du compte. Le dernier choix actif est mémorisé par compte. Le jeu est enregistré par participant, y compris sur une ancienne course dont le jeu n’était pas connu du serveur. Aucun nouveau salon n’est créé lors d’une reprise. Les écritures restent protégées par la version du membre (CAS). En cas de conflit, la version confirmée du serveur prévaut ; une fin concurrente est mise en pause et nécessite une vérification.
- Actualisation par polling : course toutes les 3 secondes, Rivalités toutes les 5 secondes en premier plan (hors interaction et boîte de dialogue). Une information de dernière synchronisation est affichée ; aucun canal Realtime permanent n’est nécessaire.

## Installation uniquement dans une instance Supabase de test isolée

Les scripts idempotents `supabase/rivals.sql` puis `supabase/race-battle.sql` ajoutent deux colonnes facultatives de favoris et le jeu facultatif du membre ; aucun score, lien d’invitation, membre ou compteur historique n’est réécrit. Ne pas exécuter sur le projet de production avant validation. Configurer le site de test avec l’URL et la clé publiable de l’instance de test, jamais avec un secret de service. L’application continue à afficher les anciens scores si la migration n’est pas encore installée ; les nouveaux réglages requièrent le RPC mis à jour.

## Tests reproductibles

Dans un checkout local, avec Node, Playwright, Chromium et @electric-sql/pglite installés :

```sh
CHROMIUM=/chemin/chromium node tests/rivals-browser.cjs
python -m http.server 8080 --bind 127.0.0.1
BASE_URL=http://127.0.0.1:8080 CHROMIUM=/chemin/chromium node --test tests/*.spec.cjs
```

Le test Rivalités utilise une base PostgreSQL WASM isolée avec Alice, Bob et Cam fictifs, les RPC SQL réels et une simulation d'auth.uid(). Les requêtes externes sont interceptées/bloquées. Tests : invitation par code et lien unique, autorisation et retrait de rivalité, réapplication des scripts, accès direct interdit au rôle authenticated, conservation de scores anciens, vue par rival, doublons, aperçu, publication sélective et détails, sélection de deux jeux, course reprise sur un nouvel appareil, compteur hors connexion puis synchronisation, rejet d'une version obsolète, fin de course, activation et révocation des favoris et mise à jour tardive.

Limites : pas d’authentification OAuth réelle ni de migration sur une instance Supabase hébergée ; pas de test sur téléphone physique. Deux appareils qui modifient simultanément le même compteur peuvent provoquer une résolution de conflit en faveur du serveur, sans addition automatique ambiguë. La synchronisation est périodique, pas instantanée ; une publication de favoris non confirmée en cas de fermeture du navigateur doit être vérifiée à la prochaine ouverture.
