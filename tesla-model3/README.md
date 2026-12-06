# Trajets Superchargeur (Tesla Model 3)

Copie de l'appli ë-C3 Aircross (`../index.html`), adaptée au Tesla Model 3. Même fonctionnement : carte, GPS, itinéraire avec arrêts sur Superchargeurs, liens Waze / Google Maps, suivi en route. Interface en espagnol, comme l'original.

## Ce qui change par rapport à la version ë-C3 Aircross
- Sélecteur de version : Propulsion (57 kWh, 300 km réels selon l’usage de MTO, version par défaut), Grande Autonomie AWD (75 kWh, ~540 km), Grande Autonomie RWD (75 kWh, ~580 km), Performance (75 kWh, ~440 km), ou Personnalisé. Autonomies ≈ 80 % du WLTP, à ajuster.
- Tous les Superchargeurs sont utilisables (plus de filtre « ouverts aux non-Tesla »).
- Temps de charge Model 3 : puissance moyenne réglable jusqu'à 80 % (95–120 kW par défaut), ~35 kW au-delà, plafonnée selon la puissance de la borne (V2 150 kW…).
- Réserve par défaut 10 %.
- Réglages mémorisés séparément (`m3.*`) : les deux applis peuvent tourner sur le même site sans se mélanger.

## En ligne
Avec GitHub Pages activé sur le dépôt, l'appli est à l'adresse `…/trajets-superchargeur/tesla-model3/`. Sur le téléphone : « Ajouter à l'écran d'accueil ».

## Icône « Tesla MTO »
`icon.svg` (source), `icon-180/192/512.png` et `manifest.webmanifest` : « Ajouter à l'écran d'accueil » installe l'appli sous le nom « Tesla MTO » avec cette icône.
