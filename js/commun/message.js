// Boîte de dialogue en bas de l'écran, façon visual novel (même boîte que l'intro) :
// le texte s'écrit lettre par lettre, puis la boîte s'efface toute seule.
// Utilisation : afficherMessage("La porte ne bouge pas.");
//               afficherMessage("…", { nom: "GEOFFREY", duree: 6 });   nom : étiquette au-dessus
// (style : .message-jeu dans css/salle.css)
import { ecrireTexte } from "./machine-a-ecrire.js";

const DUREE_PAR_DEFAUT = 3.5; // secondes à l'écran une fois le texte entièrement écrit

// Créée dès le chargement : les lecteurs d'écran annoncent alors bien chaque nouveau texte
const boite = document.createElement("section");
boite.className = "message-jeu";
boite.innerHTML = `
  <p class="message-nom"></p>
  <p class="message-texte" aria-hidden="true"></p>
  <p class="message-lu" role="status"></p>
  <span class="message-suite" aria-hidden="true">▼</span>`;
document.body.append(boite);
const nom = boite.querySelector(".message-nom");
const texte = boite.querySelector(".message-texte");
const lu = boite.querySelector(".message-lu"); // texte entier d'un coup, pour les lecteurs d'écran

let minuteur;
let ecriture;
// Ancienne forme acceptée : afficherMessage(texte, duree)
export function afficherMessage(message, options = {}) {
  const { nom: etiquette = "", duree = DUREE_PAR_DEFAUT } = typeof options === "number" ? { duree: options } : options;
  clearTimeout(minuteur);
  ecriture?.arreter();
  nom.textContent = etiquette;
  lu.textContent = message;
  boite.classList.remove("fini");
  boite.classList.add("visible");
  ecriture = ecrireTexte(texte, message, {
    quandFini: () => {
      boite.classList.add("fini");
      minuteur = setTimeout(() => boite.classList.remove("visible"), duree * 1000);
    },
  });
}
