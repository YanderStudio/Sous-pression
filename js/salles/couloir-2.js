// Salle : Le couloir, au milieu
import { enigmeReussie } from "../commun/etat.js";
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
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    { objet: "Porte_machines", vers: "machines.html" },
    {
      objet: "Porte_comp5", vers: "salle-vide.html", sur: "sol",
      // Compartiment 5 inondé tant qu'il n'est pas vidé (énigme 5, salle des machines)
      verrou: () => !enigmeReussie("pompes-collecteur")
        && "Le compartiment 5 est inondé. Il faudrait le vider avec les pompes de la salle des machines.",
    },
    { objet: "Porte_sas", vers: "soute.html", sur: "sol" },
    { objet: "Couloir_cloison2_porte", vers: "couloir-3.html" },
    { derriere: true, vers: "couloir-1.html" }, // retour vers la poupe, dans le dos de la caméra
    // Porte_comp6 (salle inondée) : condamnée, pas de flèche
  ],
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

