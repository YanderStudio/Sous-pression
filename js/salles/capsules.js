// Salle : La salle des capsules de sauvetage
import { enigmeReussie } from "../commun/etat.js";
import { ouvrirEnigme, fermerEnigme } from "../commun/enigmes.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances } from "../commun/son.js";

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
const ENCHAINEMENT = 1.2; // secondes entre le digicode ouvert et le pupitre de largage
const AVANT_FIN = 2.5;    // secondes entre le largage réussi et l'écran de fin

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
    quandReussie: () => setTimeout(() => { fermerEnigme(); afficherFin(); }, AVANT_FIN * 1000),
  });
}

// ===== FIN DU JEU =====
function afficherFin() {
  const fin = document.createElement("section");
  fin.className = "fin-jeu";
  fin.setAttribute("role", "dialog");
  fin.setAttribute("aria-labelledby", "titre-fin");
  fin.innerHTML = `
    <h2 id="titre-fin">Adieu, K-850.</h2>
    <p>La capsule remonte vers la surface. Derrière Geoffrey, le sous-marin disparaît dans le noir.</p>
    <button type="button" class="porte">Retour à l'accueil</button>`;
  // Retour à l'accueil : la page d'accueil (qui contient le jeu) est rechargée
  fin.querySelector("button").addEventListener("click", () => {
    window.top.location.href = new URL("../index.html", location.href).href;
  });
  document.body.append(fin);
  requestAnimationFrame(() => requestAnimationFrame(() => fin.classList.add("visible")));
  fin.querySelector("button").focus();
}
