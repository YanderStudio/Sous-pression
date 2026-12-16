// Salle : La salle des commandes
import { lireEtat, sauvegarderEtat, enigmeReussie, estArrive, noterEvenement } from "../commun/etat.js";
import { ouvrirEnigme } from "../commun/enigmes.js";
import { afficherMessage } from "../commun/message.js";
import { porteFermee, portesFermees, enregistrerPortesFermees } from "../commun/portes-etanches.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances } from "../commun/son.js";
import { direVoix } from "../commun/voix.js";

// ===== SCÈNE 3D =====
// Réglages communs à toutes les salles (lumières, alarme, pixelisation…) :
// js/commun/eclairage-secours.js. Pour changer un réglage dans cette salle seulement,
// l'ajouter ici, ex. intensiteLampes: 0.006

const SCENE = {
  ...ECLAIRAGE_SECOURS,
  modele: "../../models/salles/commande.glb", // chemin depuis js/commun/
  camera: "CAM_2_Commandes", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    // Bloquée par l'eau du couloir tant que l'énigme 1 n'est pas réussie
    { objet: "Porte_commandes", vers: "couloir-1.html", sur: "porte", verrou: porteCouloir },
  ],
  // Objets cliquables (voir js/commun/objets-cliquables.js) : disponibles seulement
  // après avoir essayé la porte (le joueur sait alors qu'il faut purger le couloir)
  objets: [
    {
      // Mur des vannes : schéma peint, 5 robinets V1 à V5, collecteur
      objet: ["S1_robinet*", "S1_schema*", "S1_sym_*", "S1_txt_*", "S1_jonction*", "S1_collecteur", "S1_plaque"],
      nom: "Vannes de purge du couloir",
      zone: "boite", // schéma peint en traits fins : tout le mur est cliquable
      action: vannes,
      disponible: alerteDonnee,
    },
    {
      objet: "S1_console_portes",
      nom: "Panneau de commande des portes",
      action: panneauPortes,
      disponible: alerteDonnee,
    },
  ],
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// Première arrivée (après l'intro) : Geoffrey se réveille seul, puis regarde le profondimètre
const REVEIL = { debut: 1.5, entreDeux: 4.5 }; // secondes
if (!estArrive("reveil")) {
  noterEvenement("reveil");
  setTimeout(() => direVoix("GEO-01", "… Camarades ? Il y a quelqu'un ? … Personne.", { duree: 1.5 }), REVEIL.debut * 1000);
  setTimeout(() => direVoix("GEO-02", "Quatre-vingts mètres. Et on descend. La capsule ne tient pas au-delà de deux cents."),
    (REVEIL.debut + REVEIL.entreDeux) * 1000);
}

// ===== ÉNIGME 1 : PURGER LE COULOIR =====
// Au début, seule la porte réagit : elle est bloquée par l'eau du couloir. Ensuite, deux parties :
//   1. Panneau de commande des portes (S1_console_portes) : fermer à distance la porte de la salle
//      inondée (compartiment 6). Toute porte fermée là est vraiment verrouillée dans le jeu
//      (js/commun/portes-etanches.js) jusqu'à ce qu'on la rouvre.
//   2. Vannes de purge (mur des vannes) : V1 + V2 puis PURGER. Si la salle inondée est encore
//      ouverte, l'air chasse l'eau… qui revient aussitôt : l'énigme n'est pas réussie.
// Rouvrir la salle inondée après coup noie de nouveau le couloir : la porte se rebloque.
// Interfaces : enigmes/interface-panneau-portes.html et enigmes/interface-porte-etanche.html
const ALERTE = "Le couloir principal est inondé : la pression de l'eau bloque complètement la porte. "
  + "Trouve un moyen de purger l'eau pour débloquer la porte.";
const DUREE_ALERTE = 8; // secondes à l'écran
const SALLE_INONDEE = "comp6"; // clé de sa porte sur le panneau

function alerteDonnee() {
  return estArrive("alerte-inondation");
}

function porteCouloir() {
  if (enigmeReussie("porte-etanche")) return false; // couloir vidé : la porte s'ouvre
  afficherMessage(ALERTE, DUREE_ALERTE);
  if (!alerteDonnee()) {
    noterEvenement("alerte-inondation");
    document.dispatchEvent(new Event("objets-change")); // vannes et panneau deviennent cliquables
  }
  return true;
}

function vannes() {
  // Déjà réussie : on peut la rouvrir (résolue) pour revoir l'horloge, utile pour le cadenas du casier
  if (enigmeReussie("porte-etanche")) {
    ouvrirEnigme("porte-etanche", { options: { resolue: 1 } });
    return;
  }
  ouvrirEnigme("porte-etanche", {
    // L'interface sait si la salle inondée est fermée : sinon l'eau revient après la purge
    options: { etanche: porteFermee(SALLE_INONDEE) ? 1 : 0 },
    quandReussie: () => afficherMessage("L'air a chassé l'eau du couloir : la porte est débloquée."),
  });
}

function panneauPortes() {
  let renoye = false;
  ouvrirEnigme("panneau-portes", {
    options: { fermees: portesFermees().join(","), purge: enigmeReussie("porte-etanche") ? 1 : 0 },
    quandMessage: (message) => {
      if (message.type !== "doorState") return;
      enregistrerPortesFermees(message.closed);
      // Salle inondée rouverte alors que le couloir était vidé : il se remplit de nouveau
      if (!message.closed.includes(SALLE_INONDEE) && enigmeReussie("porte-etanche")) {
        const etat = lireEtat();
        delete etat.enigmes["porte-etanche"];
        sauvegarderEtat(etat);
        renoye = true;
      }
    },
    quandFermee: () => {
      if (renoye) afficherMessage("L'eau des dortoirs inondés a de nouveau envahi le couloir : la porte est bloquée.");
    },
  });
}
