// Salle : La soute
import { enigmeReussie, noterEvenement } from "../commun/etat.js";
import { ouvrirEnigme } from "../commun/enigmes.js";
import { afficherMessage } from "../commun/message.js";
import { ajouterTemps } from "../commun/pression.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances } from "../commun/son.js";

// ===== RÉGLAGES =====
const BONUS_FUITE = 5 * 60; // secondes gagnées quand la fuite est réparée (15 min de base → 20 min)
// Morceaux de la fuite dans le modèle (cachés une fois réparée)
const JET = ["S8_jet"];

// ===== SCÈNE 3D =====
// Réglages communs à toutes les salles (lumières, alarme, pixelisation…) :
// js/commun/eclairage-secours.js. Pour changer un réglage dans cette salle seulement,
// l'ajouter ici, ex. intensiteLampes: 0.006

const SCENE = {
  ...ECLAIRAGE_SECOURS,
  modele: "../../models/salles/soute.glb", // chemin depuis js/commun/
  camera: "CAM_11_Soute", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    // L'échelle remonte par la trappe jusqu'au sas du couloir
    { objet: "S8_echelle_montant1", vers: "couloir-2.html" },
    // Porte_capsules : simple repère vide dans le modèle (pas de porte dans la soute)
  ],
  // Objets cliquables (voir js/commun/objets-cliquables.js)
  objets: [
    {
      objet: ["S8_jet", "S8_vanne*", "S8_conduite_amont", "S8_mano_piquage"],
      nom: "Conduite d'air qui fuit",
      action: fuite,
      disponible: () => !enigmeReussie("fuite-soute"),
    },
  ],
  // La brume de la fuite est un effet de volume dans Blender : il ne passe pas dans le .glb
  // (elle arrive en boule blanche opaque), on la cache. Le jet reste tant que la fuite n'est pas réparée.
  caches: ["S8_brume", ...(enigmeReussie("fuite-soute") ? JET : [])],
};

// ====================

const vue = afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// La quête « Colmater la fuite d'air » apparaît dès la première visite (js/commun/quetes.js)
noterEvenement("soute-visitee");

// ===== FUITE DE LA CONDUITE D'AIR (facultative) =====
// Fermer la vanne d'arrêt, poser le collier, rouvrir la vanne.
// Réussie : la jauge de pression redescend (BONUS_FUITE secondes de plus avant l'implosion).
// Interface : enigmes/interface-fuite.html (voir enigmes/LISEZ-MOI.md)
function fuite() {
  ouvrirEnigme("fuite-soute", {
    quandReussie: () => {
      ajouterTemps(BONUS_FUITE);
      afficherMessage("La fuite est colmatée : le sous-marin coule moins vite.");
      vue.then(({ masquer }) => masquer(JET));
      document.dispatchEvent(new Event("objets-change"));
    },
  });
}
