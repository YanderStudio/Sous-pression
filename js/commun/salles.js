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

// Salle où arrive le joueur en quittant l'accueil
export const PREMIERE_SALLE = "commande";
