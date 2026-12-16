// Salle : La salle des capsules de sauvetage
import { enigmeReussie, lireEtat, sauvegarderEtat } from "../commun/etat.js";
import { ouvrirEnigme, fermerEnigme } from "../commun/enigmes.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances, arreterAmbianceContinue } from "../commun/son.js";
import { direVoix } from "../commun/voix.js";
import { tempsRestant } from "../commun/pression.js";

// ===== SCÈNE 3D =====
// Réglages communs à toutes les salles (lumières, alarme, pixelisation…) :
// js/commun/eclairage-secours.js. Pour changer un réglage dans cette salle seulement,
// l'ajouter ici, ex. intensiteLampes: 0.006

const SCENE = {
  ...ECLAIRAGE_SECOURS,
  modele: "../../models/salles/capsules.glb", // chemin depuis js/commun/
  camera: "CAM_7_Capsules", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    { objet: "Porte_capsules", vers: "couloir-3.html" },
  ],
  // Objets cliquables (voir js/commun/objets-cliquables.js)
  objets: [
    {
      objet: ["S7_panneau_largage", "S7_tableau_boutons", "S7_bouton*"],
      nom: "Pupitre de largage",
      action: pupitre,
    },
  ],
};

// ====================

afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// ===== ÉNIGME 6 : DIGICODE PUIS LARGAGE =====
// Le pupitre est verrouillé par un code (418, donné par la radio du poste central), puis il faut
// larguer dans l'ordre du manuel : FERMER, PRESSION, CROCHETS, BALISE, LARGAGE.
// Interfaces : enigmes/interface-digicode.html puis enigmes/interface-largage.html
// Les énigmes se valident dès que la réussite est acquise, puis jouent leur animation :
// ces délais laissent l'animation se finir (si le joueur ferme l'énigme avant, rien n'est perdu).
const ENCHAINEMENT = 2;   // secondes entre le digicode ouvert et le pupitre de largage
const AVANT_FIN = 4.5;    // secondes entre le largage réussi et l'écran de fin

function pupitre() {
  if (!enigmeReussie("digicode-capsule")) {
    ouvrirEnigme("digicode-capsule", {
      quandReussie: () => setTimeout(() => { fermerEnigme(); largage(); }, ENCHAINEMENT * 1000),
    });
    return;
  }
  largage();
}

function largage() {
  if (enigmeReussie("largage-capsule")) {
    afficherFin();
    return;
  }
  ouvrirEnigme("largage-capsule", {
    // L'écran de fin s'affiche d'un coup par-dessus l'énigme, puis on la ferme :
    // on ne revoit pas l'intérieur du sous-marin alors qu'on est dans la capsule
    quandReussie: () => setTimeout(() => { afficherFin({ direct: true }); fermerEnigme(); }, AVANT_FIN * 1000),
  });
}

// ===== FIN DU JEU =====
function afficherFin({ direct = false } = {}) {
  // Dans la capsule, l'alarme du sous-marin se tait
  arreterAmbianceContinue("alarme.mp3");
  // Partie gagnée : la jauge de pression s'arrête (js/commun/pression.js)
  const etat = lireEtat();
  etat.fin = "sauve";
  sauvegarderEtat(etat);
  const minutes = Math.floor(tempsRestant() / 60), secondes = Math.floor(tempsRestant() % 60);

  const fin = document.createElement("section");
  fin.className = "fin-jeu";
  fin.setAttribute("role", "dialog");
  fin.setAttribute("aria-labelledby", "titre-fin");
  fin.innerHTML = `
    <h2 id="titre-fin">Adieu, K-850.</h2>
    <p>La capsule remonte vers la surface. Derrière Geoffrey, le sous-marin disparaît dans le noir.</p>
    <p>La coque aurait cédé ${minutes} min ${String(secondes).padStart(2, "0")} plus tard.</p>
    <button type="button" class="porte">Retour à l'accueil</button>`;
  // Retour à l'accueil : la page d'accueil (qui contient le jeu) est rechargée
  fin.querySelector("button").addEventListener("click", () => {
    window.top.location.href = new URL("../index.html", location.href).href;
  });
  // Les marins déjà évacués ouvrent la capsule (voix enregistrées, boîte de dialogue par-dessus l'écran)
  document.body.classList.add("fin-affichee");
  setTimeout(() => direVoix("SEC-01", "Il y a quelqu'un dedans ! Il est vivant !", { nom: "MARIN", duree: 1.5 }), 2000);
  setTimeout(() => direVoix("SEC-02", "On t'avait porté disparu, camarade. Bienvenue à bord.", { nom: "MARIN", duree: 5 }), 6500);
  if (direct) fin.classList.add("visible", "direct"); // sans fondu
  document.body.append(fin);
  if (!direct) requestAnimationFrame(() => requestAnimationFrame(() => fin.classList.add("visible")));
  fin.querySelector("button").focus();
}
