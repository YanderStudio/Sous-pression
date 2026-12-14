// Liste des salles du sous-marin : sert à la carte et aux portes.
// id = nom du fichier dans salles/ (salles/<id>.html), en minuscules sans accents.
// À compléter quand les 9 salles seront définies (couloirs compris).

export const SALLES = [
  { id: "soute",    nom: "La soute" },
  { id: "commande", nom: "La salle de commande" },
  { id: "machines", nom: "La salle des machines" },
];

// Salle où arrive le joueur en quittant l'accueil
export const PREMIERE_SALLE = "commande";
