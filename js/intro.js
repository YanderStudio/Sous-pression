// Écran d'intro (noir) : texte façon visual novel avant la première salle.
// - Le texte s'écrit lettre par lettre dans une boîte de dialogue en bas de l'écran.
// - Clic, Espace ou Entrée : affiche tout le texte de l'écran, puis passe au suivant.
// - Bouton « Passer » : va directement à la première salle.
import { PREMIERE_SALLE } from "./commun/salles.js";
import { ambiancesContinues } from "./commun/son.js";
import "./commun/panneau-parametres.js"; // bouton ⚙ ; classe "mouvements-reduits" sur <html> (voir intro.css)

// ===== RÉGLAGES =====

// Écrans de texte, dans l'ordre. nom : étiquette au-dessus de la boîte (vide = aucune).
// Chaque ligne commençant par ⚠ s'affiche en rouge clignotant.
const ECRANS = [
  { nom: "SYSTÈME", lignes: ["⚠ ALERTE — ALERTE ⚠"] },
  { nom: "SYSTÈME", lignes: ["Collision détectée.", "Dommages importants sur la coque."] },
  { nom: "SYSTÈME", lignes: ["Infiltration d'eau en cours dans les dortoirs.", "Procédure d'évacuation d'urgence activée."] },
  { nom: "SYSTÈME", lignes: ["Capsules de sauvetage larguées.", "Équipage évacué : 11 sur 12."] },
  { nom: "SYSTÈME", lignes: ["Corps du dernier membre de l'équipage introuvable.", "Recherches interrompues."] },
  { nom: "SYSTÈME", lignes: ["Systèmes principaux hors service.", "Passage en alimentation de secours."] },
  { nom: "SYSTÈME", lignes: ["⚠ ALERTE — ALERTE ⚠"] },
];

// Vitesse d'écriture : millisecondes par lettre, et pause en fin de phrase
const VITESSE = { lettre: 35, ponctuation: 250 };

// Sons joués en boucle dès le premier écran (volume de 0 à 1).
// Ils continuent dans la première salle (voir reprendreAmbiances dans js/salles/commande.js).
// Ils sont téléchargés à l'avance pendant la plongée (SONS.intro dans js/accueil.js).
const SONS = [
  { fichier: "sons/ambiances/alarme.mp3", volume: 0.5 },
  { fichier: "sons/ambiances/bruit-de-fond.mp3", volume: 0.6 },
];

// Lumière rouge qui clignote avec l'alarme : un clignotement toutes les `periode`
// secondes, `intensite` de 0 à 1. Elle démarre quand le son de l'alarme démarre.
const LUMIERE_ALARME = { periode: 2, intensite: 0.5 };

// Durée du fondu au noir avant la première salle, en millisecondes (voir aussi intro.css)
const DUREE_FONDU = 800;

// ====================

const ecran = document.getElementById("ecran-intro");
const dialogue = document.getElementById("dialogue");
const nom = document.getElementById("dialogue-nom");
const texte = document.getElementById("dialogue-texte");
const btnPasser = document.getElementById("btn-passer");
const fondu = document.getElementById("fondu-noir");

const pistes = ambiancesContinues(SONS);

// Lumière d'alarme : lancée en même temps que le son de l'alarme (1er son de SONS).
// Si le navigateur bloque le son jusqu'au premier clic, la lumière attend aussi.
const lumiere = document.getElementById("lumiere-alarme");
lumiere.style.setProperty("--periode", `${LUMIERE_ALARME.periode}s`);
lumiere.style.setProperty("--intensite", LUMIERE_ALARME.intensite);
const alarme = pistes[0];
const allumer = () => lumiere.classList.add("active");
alarme.quandJoue(allumer);
// Son coupé par le joueur : la lumière clignote quand même, dès le premier clic
addEventListener("pointerdown", allumer, { once: true });
addEventListener("keydown", allumer, { once: true });

let indexEcran = -1;
let ecriture = null; // { fin() } pendant que le texte s'écrit
let fini = false;

// Écrit les lignes d'un écran lettre par lettre
function ecrire(lignes) {
  texte.replaceChildren();
  dialogue.classList.remove("fini");

  // Une balise par ligne, vide au départ
  const blocs = lignes.map((ligne) => {
    const bloc = document.createElement("div");
    if (ligne.startsWith("⚠")) bloc.className = "alerte";
    texte.appendChild(bloc);
    return { bloc, ligne };
  });

  let l = 0;
  let c = 0;
  let minuteur = null;

  function terminer() {
    clearTimeout(minuteur);
    for (const { bloc, ligne } of blocs) bloc.textContent = ligne;
    ecriture = null;
    dialogue.classList.add("fini");
  }

  function suivante() {
    if (l >= blocs.length) return terminer();
    const { bloc, ligne } = blocs[l];
    c++;
    bloc.textContent = ligne.slice(0, c);
    const lettre = ligne[c - 1];
    if (c >= ligne.length) { l++; c = 0; }
    const pause = ".:!?".includes(lettre) ? VITESSE.ponctuation : VITESSE.lettre;
    minuteur = setTimeout(suivante, pause);
  }

  ecriture = { fin: terminer };
  suivante();
}

function avancer() {
  if (fini) return;
  // Texte en cours d'écriture : on l'affiche en entier d'un coup
  if (ecriture) return ecriture.fin();

  indexEcran++;
  if (indexEcran >= ECRANS.length) return allerPremiereSalle();
  nom.textContent = ECRANS[indexEcran].nom ?? "";
  ecrire(ECRANS[indexEcran].lignes);
}

function allerPremiereSalle() {
  if (fini) return;
  fini = true;
  ecriture?.fin();
  fondu.classList.add("visible");
  // Les sons ne s'arrêtent pas : ils continuent dans la première salle
  setTimeout(() => { location.href = `salles/${PREMIERE_SALLE}.html`; }, DUREE_FONDU);
}

ecran.addEventListener("click", avancer);
addEventListener("keydown", (e) => {
  if (e.key === " " || e.key === "Enter") {
    if (e.target === btnPasser) return; // le bouton gère lui-même Entrée
    // Icônes son / ⚙ et panneau Paramètres : la touche leur sert, pas au texte
    if (e.target.closest?.(".hud-jeu, #panneau-parametres")) return;
    e.preventDefault();
    avancer();
  }
});
btnPasser.addEventListener("click", (e) => {
  e.stopPropagation();
  allerPremiereSalle();
});

avancer();
