// Salle : La salle des machines
import { enigmeReussie, possede } from "../commun/etat.js";
import { ouvrirEnigme } from "../commun/enigmes.js";
import { afficherMessage } from "../commun/message.js";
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
  // Objets cliquables (voir js/commun/objets-cliquables.js)
  objets: [
    { objet: "S4_casier_lenkov", nom: "Casier de Pavel Lenkov", action: casier },
    {
      objet: ["S4_collecteur", "S4_collecteur_lien", "S4_aspiration*", "S4_vanne*", "S4_pompe*"],
      nom: "Collecteur des pompes",
      action: collecteur,
    },
  ],
  // Le cric n'est plus dans le casier une fois ramassé
  caches: possede("cric") ? cric() : [],
};

// ====================

const vue = afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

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

// ===== ÉNIGME 4 : CASIER DU CHEF MÉCANICIEN =====
// Cadenas à 4 molettes : l'heure où tout s'est arrêté (l'horloge cassée des commandes, 0347).
// Réussie : le cric va dans l'inventaire (il soulève la poutre devant les capsules, js/salles/couloir-3.js).
// Interface : enigmes/interface-casier.html (voir enigmes/LISEZ-MOI.md)

// Morceaux du cric dans le modèle (cachés quand on l'a pris)
function cric() {
  return ["socle", "tete", "vis", "bras_bas1", "bras_bas-1", "bras_haut1", "bras_haut-1"].map((m) => `S4_cric_${m}`);
}

function casier() {
  if (enigmeReussie("casier-chef")) {
    afficherMessage("Le casier est vide : tu as déjà le cric.");
    return;
  }
  ouvrirEnigme("casier-chef", {
    quandReussie: () => {
      afficherMessage("Tu prends le cric du chef mécanicien.");
      vue.then(({ masquer }) => masquer(cric()));
    },
  });
}

// ===== ÉNIGME 5 : COLLECTEUR DES POMPES =====
// Ouvrir le refoulement à la mer et l'aspiration du compartiment 5 (capsules), puis MARCHE.
// Il faut du courant : énigme 3 (batteries) réussie, sinon la pompe ne démarre pas.
// Réussie : la salle des capsules est vidée, sa porte peut s'ouvrir (js/salles/couloir-3.js).
// Interface : enigmes/interface-collecteur-pompes.html (voir enigmes/LISEZ-MOI.md)
function collecteur() {
  if (enigmeReussie("pompes-collecteur")) {
    afficherMessage("La salle des capsules est vidée, il n'y a plus d'eau à l'intérieur.");
    return;
  }
  ouvrirEnigme("pompes-collecteur", {
    options: { power: enigmeReussie("batteries") ? 1 : 0 },
    quandReussie: () => afficherMessage("La salle des capsules est vidée, il n'y a plus d'eau à l'intérieur."),
  });
}
