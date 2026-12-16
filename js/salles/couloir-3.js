// Salle : Le couloir, côté proue
import { enigmeReussie, possede, estUtilise, utiliserObjet } from "../commun/etat.js";
import { afficherMessage } from "../commun/message.js";
import { allerVers } from "../commun/chargement.js";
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
  camera: "CAM_10_Couloir_fin", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    // Bloquée par une poutre effondrée : il faut le cric (énigme 4), après l'énigme 5
    { objet: "Porte_capsules", vers: "capsules.html", verrou: poutre },
    { derriere: true, vers: "couloir-2.html" }, // retour vers le milieu du couloir
  ],
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// ===== POUTRE DEVANT LA SALLE DES CAPSULES =====
// Après l'énigme 5 (pompes) et avec le cric de l'énigme 4, on soulève la poutre : la porte s'ouvre.
// Pas d'interface : géré ici, au clic sur la porte.
const LEVAGE = 2.5; // secondes entre le message et le passage de la porte

function poutre() {
  if (estUtilise("cric")) return false; // poutre déjà soulevée : la porte s'ouvre
  if (!possede("cric")) {
    return "Une poutre effondrée bloque la porte des capsules. Impossible de la soulever à mains nues.";
  }
  if (!enigmeReussie("pompes-collecteur")) {
    return "Avec le cric, la poutre bougerait… mais l'eau monte encore. Il faut d'abord pomper.";
  }
  utiliserObjet("cric");
  afficherMessage("Tu cales le cric sous la poutre et tu la soulèves : le passage est libre.", LEVAGE + 1);
  setTimeout(() => allerVers(new URL("capsules.html", location.href).href, { passage: true }), LEVAGE * 1000);
  return true; // on s'occupe du passage nous-mêmes, après le message
}
