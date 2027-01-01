# Aventure

Mon appli pour partir en montagne et en bivouac : cartes hors ligne (IGN en France, swisstopo en Suisse), position GPS, boussole, traces GPX, fiche de sortie, carnet de sommets, inventaire du matos, guide de survie et écran SOS.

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

## Les sommets

- Onglet Sommets, « Faits » : chaque sommet avec sa photo. Il s'affiche sur la carte en médaillon, sa trace passe en bleu, et la montée se revit en 3D sur le vrai relief. L'appli propose elle-même les sorties finies.
- « Prochains » : les sommets et les aventures qu'on veut faire, dans l'ordre qu'on veut. Un appui prépare la sortie, avec la liste de matos et ce qui manque d'après l'inventaire.
- « Progression » : les mètres montés, sur la voie normale de l'Everest, et 20 trophées. Rien ne récompense le danger, la vitesse ou le fait d'être seul : un demi-tour compte autant qu'un sommet.
- Onglet Matos, « Inventaire » : tout le matos, qui prend du grade avec les sorties.

Les photos, les sommets et l'inventaire restent dans le téléphone : rien n'est envoyé.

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
- Sommets (`data/sommets.txt`, près de 20 000) : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), complétés par [Wikidata](https://www.wikidata.org) (CC0). Ce fichier est sous licence [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Relief en 3D : RGE ALTI © IGN en France, [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) de Mapzen ailleurs : SRTM et GMTED2010 (USGS), EU-DEM (Copernicus, Union européenne), ETOPO1 (NOAA) ([détail](https://github.com/tilezen/joerd/blob/master/docs/attribution.md))
- Recherche de lieux : [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0), données [GeoNames](https://www.geonames.org)
- Sentiers de la sortie « Pic de Madrès » : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), altitudes RGE ALTI © IGN
- Cabanes et points d'eau : [refuges.info](https://www.refuges.info) (CC BY-SA)
- Météo : [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0)
- Affichage de la carte : [Leaflet](https://leafletjs.com) (BSD 2)
- Titres : Barlow Condensed (SIL Open Font License)
- Icônes : [Phosphor](https://phosphoricons.com) (MIT, licence dans `js/LICENSE-phosphor-icons.txt`) et dessins maison

## Versions

- 2.0.3 : la restauration dit ce que contient la sauvegarde, et pourquoi quand ça ne marche pas ; choix de fichier plus sûr sur iPhone.
- 2.0.2 : nouvelle icône.
- 2.0.1 : un sommet ne propose plus que les traces qui passent près de lui, et les champs de date restent dans leur colonne sur iPhone.
- 2.0 : onglet Sommets (faits, prochains, progression), sommets sur la carte avec photo, montée en 3D, image à partager, inventaire du matos, type de sortie « Piolet et crampons », et le bleu à la place de l'orange.
- 1.6 : cases à cocher redessinées, matos rangé en « Il te manque » et « Dans le sac », onglet Sortie en quatre volets (Préparer, Le plan, Météo, Fiche) avec l'étape en cours le jour même, sens du téléphone sur la carte, noms des onglets de nouveau visibles sur iOS 26.
- 1.5 : pour une sortie prête, liste « À faire la veille » avec les numéros à appeler, vidéos à regarder, conseils sur la neige du parcours, et lien direct vers le bulletin avalanche.
- 1.4 : sorties sur plusieurs jours (plan heure par heure, où tu dors, nouvelles du soir, météo jour par jour), sortie « Pic de Madrès » prête, cases à cocher avant de partir au sommet, liste « Nuit en cabane en hiver », poêle et monoxyde de carbone dans le guide.
- 1.3 : la Suisse (cartes, pentes, photos, bulletin avalanche, mesures en direct, secours), sorties prêtes, météo au point haut avec un deuxième avis sur le vent et l'alerte glace, aller-retour, hachures quand la carte manque.
- 1.2 : check-list « Prêt à partir ? », BERA, carte autour des traces, nuit et demi-tour sur la carte.
- 1.1 : nouveau style, météo heure par heure.
- 1.0 : première version.
