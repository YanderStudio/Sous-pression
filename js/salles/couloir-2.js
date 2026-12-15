// Salle : Le couloir, au milieu
import { lireEtat, sauvegarderEtat } from "../commun/etat.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances } from "../commun/son.js";

// ===== SCÈNE 3D =====
// Réglages communs à toutes les salles (lumières, alarme, pixelisation…) :
// js/commun/eclairage-secours.js. Pour changer un réglage dans cette salle seulement,
// l'ajouter ici, ex. intensiteLampes: 0.006

const SCENE = {
  ...ECLAIRAGE_SECOURS,
  // Les 3 pages du couloir partagent le même modèle, vu depuis 3 caméras
  modele: "../../models/salles/couloir.glb", // chemin depuis js/commun/
  camera: "CAM_9_Couloir_milieu", // caméra placée dans Blender
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// À faire : objets cliquables, énigme, déblocage de la salle suivante
