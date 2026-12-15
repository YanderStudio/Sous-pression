// Salle : La salle des commandes
import { lireEtat, sauvegarderEtat } from "../commun/etat.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";

// ===== RÉGLAGES DE LA SCÈNE 3D =====

const SCENE = {
  modele: "../../models/salle-commandes.glb", // chemin depuis js/commun/
  camera: "CAM_2_Commandes",                  // caméra placée dans Blender

  // Pixelisation : taille d'un "pixel" (pixels CSS), contours sur les arêtes (0 = aucun)
  pixelisation: { active: true, taille: 3, contours: 0.3 },

  // La souris fait légèrement tourner la caméra
  // angle : rotation max en degrés ; douceur : 0 à 1 (petit = suit plus lentement)
  souris: { active: true, angle: 2, douceur: 0.06 },

  exposition: 1,          // luminosité globale (1 = normal)
  lumiereAmbiante: 0.2,   // lumière d'appoint (0 = seulement les lampes de Blender)
  // Puissance des lampes de Blender : exportées en watts, elles sont beaucoup trop fortes
  // dans le navigateur, d'où ce petit multiplicateur (1 = valeurs du fichier)
  intensiteLampes: 0.004,
};

// ===================================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// À faire : objets cliquables, énigme, déblocage de la salle suivante
