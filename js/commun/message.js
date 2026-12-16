// Boîte de dialogue en bas de l'écran, façon visual novel (même boîte que l'intro) :
// le texte s'écrit lettre par lettre, puis la boîte s'efface toute seule.
// Utilisation : afficherMessage("La porte ne bouge pas.");
//               afficherMessage("…", { nom: "GEOFFREY", duree: 6 });   nom : étiquette au-dessus
//               afficherMessage("…", { aLaSuite: true });  attend que la boîte actuelle se ferme
//               afficherMessage("…", { auDebut: () => … });  appelée quand la boîte s'ouvre (voix)
// Pendant qu'une énigme fait parler Geoffrey, les messages attendent la fin de sa réplique
// (retenirMessages, appelée par js/commun/enigmes.js) : une seule boîte à la fois.
// (style : .message-jeu dans css/salle.css)
//
// Tant que la boîte est affichée, le décor de la salle (<main class="salle"> : scène 3D, lampe torche,
// flèches des portes, objets cliquables, liens clavier) est inactif. Comme dans l'intro, un clic,
// Espace ou Entrée affiche tout le texte d'un coup, puis ferme la boîte.
// La carte, les objectifs et les boutons son / paramètres restent utilisables.
import { ecrireTexte } from "./machine-a-ecrire.js";

const DUREE_PAR_DEFAUT = 3.5; // secondes à l'écran une fois le texte entièrement écrit
// Éléments qui gardent leurs clics pendant le dialogue
const HORS_DECOR = "#carte, #carte-fond, .hud-jeu, #panneau-parametres, .quetes, .enigme-cadre, .fin-jeu";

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
let ecriture = null; // { fin() } pendant que le texte s'écrit
let ouverte = false;
let ouverteDepuis = 0; // instant d'ouverture : le clic qui a ouvert la boîte ne doit pas la faire avancer
const enAttente = []; // messages qui attendent leur tour : [texte, options]
let retenus = false;  // vrai pendant une réplique dans une énigme

// Affiche le message suivant de la file, s'il y en a un et que la place est libre
function suivant() {
  if (retenus || ouverte || !enAttente.length) return;
  montrer(...enAttente.shift());
}

// Une énigme fait parler Geoffrey : les messages du jeu attendent qu'il ait fini
export function retenirMessages(retenir) {
  retenus = retenir;
  suivant();
}

// Le décor ne réagit plus (ni souris ni clavier) tant que la boîte est ouverte
function bloquerDecor(bloque) {
  ouverte = bloque;
  if (bloque) ouverteDepuis = performance.now();
  const decor = document.querySelector(".salle");
  if (decor) decor.inert = bloque;
  document.body.classList.toggle("dialogue-ouvert", bloque);
}

function fermer() {
  clearTimeout(minuteur);
  ecriture?.arreter();
  ecriture = null;
  boite.classList.remove("visible");
  bloquerDecor(false);
  suivant();
}

// Clic, Espace ou Entrée : texte entier d'un coup, puis fermeture
function avancer() {
  if (!ouverte) return;
  if (ecriture) ecriture.fin();
  else fermer();
}

// Ancienne forme acceptée : afficherMessage(texte, duree)
export function afficherMessage(message, options = {}) {
  if (typeof options === "number") options = { duree: options };
  if (retenus || (options.aLaSuite && ouverte)) enAttente.push([message, options]);
  else montrer(message, options);
}

function montrer(message, { nom: etiquette = "", duree = DUREE_PAR_DEFAUT, auDebut } = {}) {
  auDebut?.();
  clearTimeout(minuteur);
  ecriture?.arreter();
  nom.textContent = etiquette;
  lu.textContent = message;
  boite.classList.remove("fini");
  boite.classList.add("visible");
  bloquerDecor(true);
  ecriture = ecrireTexte(texte, message, {
    quandFini: () => {
      ecriture = null;
      boite.classList.add("fini");
      minuteur = setTimeout(fermer, duree * 1000);
    },
  });
}

// Le décor étant inactif, un clic dessus arrive sur la page : il fait avancer le dialogue
addEventListener("click", (e) => {
  if (!ouverte || e.timeStamp < ouverteDepuis || e.target.closest?.(HORS_DECOR)) return;
  avancer();
});
addEventListener("keydown", (e) => {
  if (!ouverte || e.timeStamp < ouverteDepuis || (e.key !== " " && e.key !== "Enter")) return;
  if (e.target.closest?.(HORS_DECOR)) return; // la touche sert au bouton qui a le focus
  e.preventDefault();
  avancer();
});
