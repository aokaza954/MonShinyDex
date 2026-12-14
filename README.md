# MonShinyDex

Personal project to record the progression of my Shinydex with features I didn't find on existing models, runs locally.

## Race Battle

Exécuter [supabase/race-battle.sql](supabase/race-battle.sql) dans l’éditeur SQL du même projet que Rivalités. Le script ajoute une fonction RPC et deux tables privées. Il utilise les profils existants et ne change pas le partage de collection.

Dans Rivalités, ouvrir **Race Battle**, créer une course et transmettre son code aux participants. Chacun choisit son jeu et reçoit une shasse liée. Le compteur, les réglages, le chrono et les actions de phase restent dans **Shasses**, y compris dans sa fenêtre compacte. Le classement remonte au plus vingt phases récentes par joueur.

Le client envoie les changements de compteur par RPC avec une courte temporisation et actualise l’état toutes les trois secondes quand la page est active. Une version par participant évite les écritures concurrentes silencieuses. La première validation de capture reçue par Supabase fixe le vainqueur et clôture la course. Une capture enregistrée hors connexion reste dans le Dex local et sa validation sera retentée au retour du réseau. Le résultat suit l’ordre de réception par Supabase. Les compteurs et captures restent déclaratifs.
