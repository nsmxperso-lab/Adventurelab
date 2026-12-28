# Aventure

Mon appli pour partir en rando et en bivouac : cartes hors ligne (IGN en France, swisstopo en Suisse), position GPS, boussole, traces GPX, fiche de sortie, liste de matos, guide de survie et écran SOS.

C'est une appli web : pas d'App Store, elle s'installe depuis Safari et marche ensuite sans réseau.

## Installer sur iPhone

1. Ouvre https://nsmxperso-lab.github.io/Adventurelab/ dans Safari.
2. Bouton Partager, puis « Sur l'écran d'accueil ».
3. Lance-la depuis son icône.

## Avant chaque sortie

- Onglet Sortie, bouton « + Nouvelle » : pars d'une sortie prête (traces, horaires, conseils et matos déjà remplis) ou d'une fiche vide.
- Fiche vide : importe le fichier GPX de l'itinéraire (onglet Carte, bouton traces).
- Onglet Sortie : coche les traces de la sortie, puis suis la liste « Prêt à partir ? » : carte hors ligne autour des traces (en Wi-Fi), météo au point le plus haut, bulletin avalanche en hiver (BERA en France, SLF en Suisse), sac, quelqu'un prévenu, batterie.
- Sortie de plusieurs jours : coche une trace par jour, dans l'ordre. Dis où tu dors et à quelle heure tu donnes des nouvelles le soir : c'est dans le message à envoyer. La météo se lit jour par jour, avec le froid de la nuit là où tu dors.
- Une heure de demi-tour mise dans la sortie s'affiche sur la carte le jour venu, avec le temps avant la nuit.
- Mets le téléphone en mode avion et vérifie que la carte s'affiche.

## Limites

- Écran verrouillé, l'iPhone coupe le GPS des applis web : l'enregistrement de trace ne marche qu'écran allumé.
- Si le téléphone manque de place, iOS peut effacer les données de l'appli : fais une sauvegarde de temps en temps (Guide, Réglages).
- La carte détaillée couvre la France et la Suisse. Ailleurs, l'appli l'affiche clairement : prendre Organic Maps.
- Elle ne remplace ni une carte papier, ni une boussole.

## Données

- Cartes en France : © IGN, Géoplateforme (Licence Ouverte Etalab 2.0)
- Cartes, pentes et photos en Suisse : © swisstopo. Le service demande de rester sous 600 requêtes par minute : l'appli espace ses téléchargements.
- Avalanches en Suisse : WSL Institut pour l'étude de la neige et des avalanches SLF, [www.slf.ch](https://www.slf.ch) (CC BY 4.0)
- Mesures en direct en Suisse : MétéoSuisse (données ouvertes)
- Sentiers de la sortie « Pic de Madrès » : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), altitudes RGE ALTI © IGN
- Cabanes et points d'eau : [refuges.info](https://www.refuges.info) (CC BY-SA)
- Météo : [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0)
- Affichage de la carte : [Leaflet](https://leafletjs.com) (BSD 2)
- Titres : Barlow Condensed (SIL Open Font License)

## Versions

- 1.6 : cases à cocher redessinées, matos rangé en « Il te manque » et « Dans le sac », onglet Sortie en quatre volets (Préparer, Le plan, Météo, Fiche) avec l'étape en cours le jour même, sens du téléphone sur la carte, noms des onglets de nouveau visibles sur iOS 26.
- 1.5 : pour une sortie prête, liste « À faire la veille » avec les numéros à appeler, vidéos à regarder, conseils sur la neige du parcours, et lien direct vers le bulletin avalanche.
- 1.4 : sorties sur plusieurs jours (plan heure par heure, où tu dors, nouvelles du soir, météo jour par jour), sortie « Pic de Madrès » prête, cases à cocher avant de partir au sommet, liste « Nuit en cabane en hiver », poêle et monoxyde de carbone dans le guide.
- 1.3 : la Suisse (cartes, pentes, photos, bulletin avalanche, mesures en direct, secours), sorties prêtes, météo au point haut avec un deuxième avis sur le vent et l'alerte glace, aller-retour, hachures quand la carte manque.
- 1.2 : check-list « Prêt à partir ? », BERA, carte autour des traces, nuit et demi-tour sur la carte.
- 1.1 : nouveau style, météo heure par heure.
- 1.0 : première version.
