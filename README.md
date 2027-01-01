# Trajets Superchargeur (ë-C3 Aircross)

Appli web d'un seul fichier (`index.html`) : carte OpenStreetMap, position GPS en direct, calcul d'itinéraire avec arrêts uniquement sur des Superchargeurs Tesla.

## La mettre en ligne (2 minutes)
La géolocalisation du navigateur exige HTTPS. Le plus simple :
1. **Netlify Drop** : ouvrir https://app.netlify.com/drop et y glisser le dossier `appli-superchargeur`. Une URL https est donnée tout de suite.
2. Ou **GitHub Pages** : dépôt public, `index.html` à la racine, Settings > Pages > branche `main`.
3. Sur le téléphone : ouvrir l'URL puis « Ajouter à l'écran d'accueil ».

## Ce que fait l'appli
- Choix de la voiture en deux étapes : type (SUV, utilitaire, compacte, berline, break, monospace) puis modèle. Autonomie, batterie et puissance de charge se remplissent seules et restent modifiables ; « Otro modelo » pour une voiture absente de la liste.
- Départ = votre position (ou une adresse), arrivée avec autocomplétion.
- Itinéraire OSRM, puis choix des Superchargeurs : le plus loin possible sur le trajet tout en gardant la réserve choisie ; recharge à 100 % au lieu de 80 % si le tronçon suivant est long.
- Vérification étape par étape sur le vrai trajet (avec détours) : % à l'arrivée en vert / orange (sous la réserve) / rouge (impossible).
- Liens Waze / Google Maps par arrêt et pour tout le trajet (waypoints inclus).
- En route : « Prochain Superchargeur dans X km ».
- Réglages mémorisés : autonomie (180 km), batterie (44 kWh), charge au départ, réserve (15 %), cible de recharge (80 %), détour max, mode hiver (−20 %), filtre « ouverts aux non-Tesla ».

## Ouvrir un trajet par lien
`https://…/?dest=Lyon&soc=80` ouvre l'appli et calcule le trajet depuis la position GPS.

| Paramètre | Rôle |
|---|---|
| `dest` | Destination : adresse, `lat,lng` ou nom d'un favori enregistré sur l'appareil. Obligatoire. |
| `name` | Nom affiché quand `dest` est en coordonnées. |
| `from` | Départ (par défaut : position GPS). |
| `via` | Étape, répétable (8 max.). |
| `soc` | Charge actuelle en % (par défaut : dernière valeur saisie). |

« Destinos favoritos y enlaces » enregistre des destinations et copie leur lien. Le lien contient les coordonnées de la destination.

### Avec Google Home (via IFTTT)
1. Copier le lien d'un favori.
2. Dans IFTTT, créer un applet : **If** Google Assistant > *Activate scene* ; **Then** Notifications > *Send a rich notification from the IFTTT app*, avec le lien dans le champ du lien.
3. Dire « OK Google, active <nom de la scène> », puis toucher la notification reçue sur le téléphone.

## Sources de données (gratuites, sans clé)
- Superchargeurs : supercharge.info (champ « otherEVs » pour l'ouverture aux autres VE), repli automatique sur OpenStreetMap (Overpass) si indisponible. Liste mise en cache 7 jours.
- Routage : serveur de démo OSRM (usage personnel raisonnable).
- Adresses : Photon (Komoot).
- Voitures : ev-database.org (décembre 2026), autonomie réelle réduite de 7 % pour l'autoroute à 110 km/h.

Les temps de charge sont des estimations (~65 kW moyens jusqu'à 80 %, ~25 kW au-delà). Vérifiez l'état des bornes dans l'appli Tesla, qui sert aussi à lancer la charge.
