// Liste des salles du sous-marin : sert à la carte et aux portes.
// id = nom du fichier dans salles/ (salles/<id>.html), en minuscules sans accents.
// zone = zone éclairée sur la carte quand on est dans cette salle :
//   étage 1 (plan-dessus.svg) : "S1" à "S7", "Couloir", "Escalier" ; soute (plan-coupe.svg) : "Soute".
// À compléter quand les 9 salles seront définies (couloirs compris).
// Salle de départ (commande) : S1. Zone de la salle des machines provisoire.

export const SALLES = [
  { id: "soute",    nom: "La soute",              zone: "Soute" },
  { id: "commande", nom: "La salle de commande",  zone: "S1" },
  { id: "machines", nom: "La salle des machines", zone: "S5" },
];

// Noms affichés au survol des zones de la carte.
// Une zone liée à une salle de SALLES affiche le nom de cette salle ;
// les autres affichent le nom ci-dessous (à remplacer quand les salles seront définies).
export const NOMS_ZONES = {
  S1: "Salle 1",
  S2: "Salle 2",
  S3: "Salle 3",
  S4: "Salle 4",
  S5: "Salle 5",
  S6: "Salle 6",
  S7: "Salle 7",
  Couloir: "Couloir",
  Escalier: "Escalier vers la soute",
  E1: "Étage 1",
  Soute: "La soute",
};

// Nom à afficher pour une zone de la carte
export function nomZone(zone) {
  return SALLES.find((s) => s.zone === zone)?.nom ?? NOMS_ZONES[zone] ?? zone;
}

// Salle où arrive le joueur en quittant l'accueil
export const PREMIERE_SALLE = "commande";
