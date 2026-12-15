// Réglages 3D communs à toutes les salles du sous-marin : éclairage de secours rouge
// qui clignote avec l'alarme, baladeuses qui grésillent, pixelisation, reflets…
//
// Chaque salle part de ces réglages et peut en remplacer une partie dans son fichier
// js/salles/<salle>.js, par exemple : { ...ECLAIRAGE_SECOURS, intensiteLampes: 0.006 }
// Le détail de chaque réglage est expliqué dans js/commun/scene-salle.js.
//
// Les lampes sont reconnues par un morceau de leur nom dans Blender (majuscules ignorées).
// Si un nom change dans Blender, adapter les listes ci-dessous.

export const ECLAIRAGE_SECOURS = {
  pixelisation: { active: true, taille: 3.5, contours: 0.3 },
  souris: { active: true, angle: 2, douceur: 0.06 },
  // Vignetage : force (0 = aucun, 1 = coins noirs), debut (0 = dès le centre, 1 = près des bords)
  vignettage: { active: true, force: 0.85, debut: 0.3 },

  // Luminosité globale (1 = normal). Les lumières fortes sont adoucies par le rendu :
  // il faut de gros écarts pour voir une différence (0.5 change peu, 0.1 est très sombre)
  exposition: 0.2,
  lumiereAmbiante: 0.08,  // lumière d'appoint (0 = seulement les lampes de Blender)
  // Puissance des lampes de Blender : exportées en watts, elles sont beaucoup trop fortes
  // dans le navigateur, d'où ce petit multiplicateur (1 = valeurs du fichier)
  intensiteLampes: 0.004,

  // Reflets des lampes : rugosité minimum (0 = miroir, 1 = mat), métal maximum (0 à 1)
  reflets: { rugositeMinimum: 0.8, metalMaximum: 0.5, parMateriau: {} },

  clignotements: [
    // Éclairage de secours rouge (salle, couloir, au-dessus des portes) :
    // flash toutes les 2 s, au rythme de l'alarme et de la lumière rouge de l'intro.
    // "appoint" = lampe d'appoint placée près de chaque caméra : elle reste fixe,
    // sinon la salle serait presque noire entre deux flashs.
    {
      lampes: ["secours"],
      sauf: ["appoint"],
      materiaux: ["Ampoule rouge", "Lampe porte rouge"],
      mode: "alarme",
      periode: 2,
      minimum: 0.15,
    },
    // Baladeuses (lampes de chantier accrochées) sur une alimentation fatiguée : elles grésillent
    { lampes: ["baladeuse"], materiaux: ["Ampoule chaude"], mode: "gresille", minimum: 0.2 },
  ],
};
