// Salle : La salle des batteries
import { enigmeReussie } from "../commun/etat.js";
import { ouvrirEnigme } from "../commun/enigmes.js";
import { afficherMessage } from "../commun/message.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances } from "../commun/son.js";

// ===== SCÈNE 3D =====
// Réglages communs à toutes les salles (lumières, alarme, pixelisation…) :
// js/commun/eclairage-secours.js. Pour changer un réglage dans cette salle seulement,
// l'ajouter ici, ex. intensiteLampes: 0.006

const SCENE = {
  ...ECLAIRAGE_SECOURS,
  modele: "../../models/salles/batteries.glb", // chemin depuis js/commun/
  camera: "CAM_1_Batteries", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    { objet: "Porte_batteries", vers: "couloir-1.html", sur: "porte" },
  ],
  // Objets cliquables (voir js/commun/objets-cliquables.js)
  objets: [
    { objet: "S3_tableau_couplage", nom: "Tableau de couplage des batteries", action: tableau },
  ],
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// ===== ÉNIGME 3 : BATTERIES =====
// Coupler des groupes pour obtenir 220 V pile, sans les bacs qui dégagent du chlore (1 + 2 + 6).
// Réussie : les pompes de la salle des machines ont du courant (énigme 5).
// Interface : enigmes/interface-batteries.html (voir enigmes/LISEZ-MOI.md)
function tableau() {
  if (enigmeReussie("batteries")) {
    afficherMessage("Les batteries tournent : les pompes ont enfin du courant.");
    return;
  }
  ouvrirEnigme("batteries", {
    quandReussie: () => afficherMessage("Le courant revient : les pompes de la salle des machines peuvent démarrer !"),
  });
}
