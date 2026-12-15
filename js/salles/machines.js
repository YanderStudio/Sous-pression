// Salle : La salle des machines
import { lireEtat, sauvegarderEtat } from "../commun/etat.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances, ambianceBoucle, arreterAmbiance, fondu } from "../commun/son.js";

// ===== SCÈNE 3D =====
// Réglages communs à toutes les salles (lumières, alarme, pixelisation…) :
// js/commun/eclairage-secours.js. Pour changer un réglage dans cette salle seulement,
// l'ajouter ici, ex. intensiteLampes: 0.006

const SCENE = {
  ...ECLAIRAGE_SECOURS,
  modele: "../../models/salles/machines.glb", // chemin depuis js/commun/
  camera: "CAM_5_Machines", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    { objet: "Porte_machines", vers: "couloir-2.html", sur: "porte" },
  ],
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// ===== MOTEURS =====
// Bruit des moteurs en boucle, seulement dans cette salle
const MOTEURS = {
  fichier: "../sons/ambiances/moteurs.mp3", // chemin depuis salles/
  volume: 0.6,
  fonduEntree: 1.5, // montée du son en arrivant, en secondes
  jonction: 0.15,   // fondu enchaîné entre la fin et le début de la boucle, en secondes
};

// Boucle sans coupure (le son est très court : une boucle <audio> classique « saute »)
const moteurs = ambianceBoucle(MOTEURS.fichier, { volume: 0, fondu: MOTEURS.jonction });
fondu(moteurs, { volume: MOTEURS.volume, duree: MOTEURS.fonduEntree });
// En partant (flèche ou bouton) : les moteurs s'éteignent pendant le passage dans le noir
document.addEventListener("depart-salle", (e) => fondu(moteurs, { volume: 0, duree: e.detail.duree }));
// Filet de sécurité (retour arrière du navigateur…) : on coupe en quittant la page
addEventListener("pagehide", () => arreterAmbiance(moteurs));

// À faire : objets cliquables, énigme, déblocage de la salle suivante
