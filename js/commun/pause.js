// Bouton pause, dans les icônes en haut à droite des salles (à gauche du volume général).
//
// En pause : le temps de jeu s'arrête (la jauge de pression ne monte plus, voir
// js/commun/pression.js), les sons sont suspendus, et un écran « Pause » couvre la salle.
// On reprend avec le bouton « Reprendre », le bouton pause (devenu ▶) ou la touche Échap.
//
// Utilisation : importé par js/commun/pression.js (donc présent dans toutes les salles) :
//   import { estEnPause } from "./pause.js";
// Icônes Pixelarticons (licence MIT) : pause, play.
// Styles : css/salle.css (« Pause »).
import "./panneau-parametres.js"; // crée les icônes du haut si besoin
import { suspendreSon } from "./son.js";
import { lireEtat } from "./etat.js";

const ICONE_PAUSE = `<svg class="icone-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 20H4V4h6v16Zm8-16v16h-6V4h6Zm-4 2v12h2V6h-2ZM6 18h2V6H6v12Z"/></svg>`;
const ICONE_REPRENDRE = `<svg class="icone-reprendre" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 11h-2V9h2zm0 4h-2v-2h2zm-2 2h-2v-2h2zm0-8h-2V7h2zm-2-2H9V5h2zM9 21H7V3h2zm6-8h2v-2h-2zm-6 4h2v2H9z"/></svg>`;

let enPause = false;

// Le temps de jeu doit-il s'arrêter ?
export const estEnPause = () => enPause;

// ---------- Bouton ----------

const hud = document.querySelector(".hud-jeu");
const bouton = document.createElement("button");
bouton.id = "btn-pause";
bouton.className = "icone";
bouton.innerHTML = ICONE_PAUSE + ICONE_REPRENDRE;
hud.prepend(bouton);

// ---------- Écran de pause ----------

const ecran = document.createElement("section");
ecran.className = "ecran-pause";
ecran.setAttribute("role", "dialog");
ecran.setAttribute("aria-labelledby", "titre-pause");
ecran.hidden = true;
ecran.innerHTML = `
  <h2 id="titre-pause">Pause</h2>
  <p>Le temps est arrêté : le sous-marin ne coule plus.</p>
  <button type="button" class="porte">Reprendre</button>`;
document.body.append(ecran);

function majBouton() {
  bouton.classList.toggle("en-pause", enPause);
  bouton.setAttribute("aria-pressed", String(enPause));
  bouton.setAttribute("aria-label", enPause ? "Reprendre la partie" : "Mettre en pause");
}
majBouton();

function definirPause(valeur) {
  if (valeur === enPause) return;
  if (valeur && lireEtat().fin) return; // partie terminée : plus rien à mettre en pause
  enPause = valeur;
  ecran.hidden = !valeur;
  document.body.classList.toggle("en-pause", valeur);
  majBouton();
  suspendreSon(valeur);
  (valeur ? ecran.querySelector("button") : bouton).focus();
}

bouton.addEventListener("click", () => definirPause(!enPause));
ecran.querySelector("button").addEventListener("click", () => definirPause(false));
// Un clic sur l'écran de pause ne passe pas au décor (lampe torche, boîte de dialogue…)
ecran.addEventListener("click", (e) => e.stopPropagation());
addEventListener("keydown", (e) => {
  if (enPause && e.key === "Escape") definirPause(false);
});
