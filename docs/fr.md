# LinkNLink

Hubs LinkNLink : température, humidité, mouvement et télécommande IR/RF, en local.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes. Cherchez **LinkNLink**, cliquez sur **Installer** et attendez le démarrage du conteneur.

## Configuration

Donnez une adresse IP fixe à chaque hub dans votre routeur. Dans l'onglet **Configuration**, saisissez les adresses IP des hubs (séparées par des virgules) et l'intervalle de rafraîchissement, enregistrez, puis appuyez sur **Tester la connexion**. Lancez une recherche d'appareils dans Gladys pour ajouter les hubs.

## Utilisation

Chaque hub devient un appareil avec température, humidité et (si le hub a un détecteur) mouvement. L'intégration fonctionne uniquement sur votre réseau local : aucun compte cloud n'est nécessaire.

## Scènes et tableaux de bord

**Déclencheurs** : _Mouvement détecté_ et _Hub hors ligne_ (émis une fois par changement, filtrables par hub).

**Actions** : _Apprendre un code IR/RF_ (pointez une télécommande vers le hub, le code est renvoyé en hexadécimal), _Envoyer un code IR/RF_ (hexadécimal ou base64) et _Rafraîchir les capteurs_.

**Widget** : _Hubs LinkNLink_ affiche température, humidité et connexion de chaque hub, avec un bouton de rafraîchissement.

## Limites

Les trames de communication sont implémentées d'après la description publique de cette famille de hubs et n'ont pas encore été validées sur tous les modèles : signalez tout problème avec les lignes de log.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-linknlink/issues).
