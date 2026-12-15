// Paramètres du joueur, choisis dans le panneau « Paramètres » de l'accueil (index.html)
// et mémorisés dans le navigateur (localStorage) : ils valent pour toutes les pages.
//
//   mouvementsReduits : pas de lumières qui clignotent, pas de caméra ni de sous-marin
//                       qui bougent tout seuls, animations raccourcies.
//                       Par défaut : le réglage « réduire les animations » du système.
//   qualite           : "elevee" ou "basse" (appareils peu puissants : moins de pixels
//                       calculés et 30 images par seconde au lieu de 60).
//
// Utilisation :
//   import { parametres, qualite } from "./parametres.js";
//   if (parametres().mouvementsReduits) …      qualite().ratioPixels …
// La page reçoit aussi les classes "mouvements-reduits" et "qualite-basse" sur <html>
// (pour le CSS), et l'évènement "parametres-change" quand le joueur change un réglage.

const CLE = "sous-pression-parametres";

// Ce que change chaque niveau de qualité (scènes 3D des salles, accueil, carte)
export const NIVEAUX_QUALITE = {
  elevee: {
    ratioPixels: 2,     // densité maximale de l'écran utilisée (2 = écrans haute définition)
    antialias: true,    // bords lissés
    imagesParSeconde: 60,
    pixelisation: 1,    // multiplie la taille des « gros pixels » des salles
    contours: true,     // contours dessinés sur les arêtes
  },
  basse: {
    ratioPixels: 1,
    antialias: false,
    imagesParSeconde: 30,
    pixelisation: 1.4,  // pixels plus gros : beaucoup moins de calcul
    contours: false,
  },
};

const PAR_DEFAUT = {
  mouvementsReduits: matchMedia("(prefers-reduced-motion: reduce)").matches,
  qualite: "elevee",
};

let actuels = { ...PAR_DEFAUT, ...JSON.parse(localStorage.getItem(CLE) || "{}") };

function appliquerClasses() {
  document.documentElement.classList.toggle("mouvements-reduits", actuels.mouvementsReduits);
  document.documentElement.classList.toggle("qualite-basse", actuels.qualite === "basse");
}
appliquerClasses();

export function parametres() {
  return actuels;
}

// Réglages de qualité actuels (voir NIVEAUX_QUALITE)
export function qualite() {
  return NIVEAUX_QUALITE[actuels.qualite] ?? NIVEAUX_QUALITE.elevee;
}

export function changerParametre(cle, valeur) {
  actuels = { ...actuels, [cle]: valeur };
  localStorage.setItem(CLE, JSON.stringify(actuels));
  appliquerClasses();
  document.dispatchEvent(new CustomEvent("parametres-change", { detail: actuels }));
}

// Limiteur d'images par seconde pour les boucles d'animation :
//   const limiteur = limiterImages();  …  if (!limiteur(performance.now())) return;
export function limiterImages() {
  let derniere = 0;
  return (maintenant) => {
    const intervalle = 1000 / qualite().imagesParSeconde;
    if (maintenant - derniere < intervalle - 2) return false; // marge : écrans à 60 Hz pas tout à fait réguliers
    derniere = maintenant;
    return true;
  };
}
