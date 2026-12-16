// Salle : Le poste central
import { lireEtat, enigmeReussie } from "../commun/etat.js";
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
  modele: "../../models/salles/poste-central.glb", // chemin depuis js/commun/
  camera: "CAM_3_PosteCentral", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    { objet: "Porte_central", vers: "couloir-1.html", sur: "porte" },
  ],
  // Objets cliquables (voir js/commun/objets-cliquables.js)
  objets: [
    { objet: "S2_poste_radio", nom: "Poste radio", action: radio },
  ],
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// ===== ÉNIGME 2 : RADIO =====
// Suivre la fréquence de détresse (500 kc/s) et décoder le Morse : le code de la capsule (418).
// Interface : enigmes/interface-radio-morse.html (voir enigmes/LISEZ-MOI.md)
function radio() {
  if (enigmeReussie("radio-poste-central")) {
    const { code } = lireEtat().enigmes["radio-poste-central"];
    afficherMessage(`La flotte répète toujours le même message : ${code}.`);
    return;
  }
  ouvrirEnigme("radio-poste-central");
}
