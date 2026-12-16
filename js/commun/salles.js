// Liste des salles du sous-marin : sert à la carte et aux portes.
// id = nom du fichier dans salles/ (salles/<id>.html), en minuscules sans accents.
// zone = zone éclairée sur la carte quand on est dans cette salle :
//   étage 1 (plan-dessus.svg) : "S1" à "S7", "Couloir", "Escalier" ; soute (plan-coupe.svg) : "Soute".
// cam = point de vue de la scène 3D utilisé pour la capture de la salle.
// La salle inondée (zone S3) n'a pas de page : elle n'est pas accessible.

export const SALLES = [
  { id: "batteries",     nom: "La salle des batteries",             zone: "S1",      cam: "CAM_1" },
  { id: "commande",      nom: "La salle des commandes",             zone: "S2",      cam: "CAM_2" },
  { id: "poste-central", nom: "La salle des radios",                zone: "S7",      cam: "CAM_3" },
  { id: "machines",      nom: "La salle des machines",              zone: "S6",      cam: "CAM_5" },
  { id: "salle-vide",    nom: "Le débarras",                       zone: "S4",      cam: "CAM_6" },
  { id: "capsules",      nom: "La salle des capsules de sauvetage", zone: "S5",      cam: "CAM_7" },
  { id: "couloir-1",     nom: "Le couloir, côté poupe",             zone: "Couloir", cam: "CAM_8" },
  { id: "couloir-2",     nom: "Le couloir, au milieu",              zone: "Couloir", cam: "CAM_9" },
  { id: "couloir-3",     nom: "Le couloir, côté proue",             zone: "Couloir", cam: "CAM_10" },
  { id: "soute",         nom: "La soute",                           zone: "Soute",   cam: null },
];

// Noms affichés au survol des zones de la carte.
// Une zone listée ici affiche ce nom (prioritaire) ; sinon, le nom de la salle
// de SALLES qui occupe la zone. Le couloir a trois pages : on affiche juste « Le couloir ».
export const NOMS_ZONES = {
  S3: "Les dortoirs inondés",
  Couloir: "Le couloir",
  Escalier: "Sas : échelle vers la soute",
  E1: "Étage 1",
};

// Nom à afficher pour une zone de la carte
export function nomZone(zone) {
  return NOMS_ZONES[zone] ?? SALLES.find((s) => s.zone === zone)?.nom ?? zone;
}

// Salle où arrive le joueur en quittant l'accueil
export const PREMIERE_SALLE = "commande";
