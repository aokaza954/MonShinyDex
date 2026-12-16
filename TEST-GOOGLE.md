# MonShinyDex : tests Google et Drive isolés

Ce mode copie la branche `test` dans un site local **http://localhost:8766/**,
marqué **MONSHINYDEX TEST**. Les invitations, le stockage du navigateur et
Supabase sont séparés du site public. Le site de test ne publie rien.
La copie se connecte uniquement au Supabase local. Drive utilise un projet Google
distinct et un compte Google de test, jamais la collection ni le Drive habituels.

## Une seule configuration Google

1. Dans [Google Cloud Console](https://console.cloud.google.com/), crée un
   projet **MonShinyDex Test**, différent du projet de production. Active
   **Google Drive API** dans ce projet.
2. Dans **Google Auth Platform**, configure l’audience externe en **Test** et
   ajoute deux comptes Google dédiés aux essais. Dans **Data Access**, ajoute si
   nécessaire le périmètre `https://www.googleapis.com/auth/drive.appdata`.
3. Dans **Clients**, crée un client OAuth **Application Web**. Ajoute
   `http://localhost` et `http://localhost:8766` aux **origines JavaScript
   autorisées**, sans barre finale. Le bouton de connexion transmet un jeton
   Google à la base locale ; n’ajoute pas le site public aux origines de ce client.
4. Garde l’ID client et son secret à portée de main. **Ne les inscris pas dans
   le dépôt et ne partage pas le secret dans le chat.** La saisie du secret
   est masquée dans le terminal. Il ne fait pas partie du site généré.

## Démarrer sur Windows

Sur un PC, installe Python 3, [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/)
et la [CLI Supabase 3.6 ou ultérieure](https://supabase.com/docs/guides/local-development/cli/getting-started).
Démarre Docker Desktop, ouvre un terminal dans la racine de la branche `test`,
puis exécute :

```powershell
py tools/preprod.py
```

Saisis les identifiants **du client de test** demandés par le terminal, puis
ouvre **http://localhost:8766/** sur le même PC. N’ouvre aucun port sur le
routeur et garde le pare-feu actif : cet environnement est réservé à la machine de
test. Le premier lancement télécharge les images Docker.
Si tu changes de client OAuth, arrête d’abord la base locale comme indiqué ci-dessous.

## Parcours à valider avant fusion

- **Drive** : importe `Collection de test` (bandeau) via **Sauvegardes → Restaurer
  un JSON**. Depuis le compte de test, connecte Drive et sauvegarde. Sur ce Dex
  fictif, remplace le groupe de Pikachu par Platine. Restaure la copie Drive :
  le jeu redevient « Diamant / Perle / Platine » et la fiche SoulSilver est
  intacte. Ressaie en refusant la restauration : aucune donnée ne doit changer.
- **Rivalités** : garde la première session et ouvre une seconde avec un autre
  profil Chrome ou un autre navigateur. Connecte les deux comptes Google de
  test, crée leurs pseudos, utilise le lien d’invitation local, puis vérifie
  le partage du Pikachu groupé. Précise ensuite Platine dans la fiche :
  en ouvrant le partage, l’ancien score doit rester coché. Retire l’ancien
  et coche le nouveau ; dans l’autre session, il ne doit rester qu’un score Platine.
- **Course** : lance une course entre les deux profils, incrémente le compteur,
  vérifie l’autre écran, puis termine la course. Le gagnant et le compteur
  doivent correspondre des deux côtés.

Ferme le site avec **Ctrl+C**. Pour arrêter **uniquement** le Supabase de test :

```powershell
py tools/preprod.py --stop
```

Vérifications automatisées du lanceur (Playwright et Chromium requis) :
`python tests/preprod-browser.py`. Elles vérifient le parcours de test et
ses garde-fous sans utiliser de vrai compte Google.
