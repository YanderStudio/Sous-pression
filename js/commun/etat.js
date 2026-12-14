// État du jeu partagé entre toutes les pages (une page par salle),
// sauvegardé dans le localStorage du navigateur.

const CLE = "sous-pression";

const ETAT_INITIAL = {
  salle: "accueil",
  inventaire: [],
  objetsUtilises: [],
  sallesDebloquees: [],
};

export function lireEtat() {
  return JSON.parse(localStorage.getItem(CLE) || "null") ?? structuredClone(ETAT_INITIAL);
}

export function sauvegarderEtat(etat) {
  localStorage.setItem(CLE, JSON.stringify(etat));
}

export function reinitialiserEtat() {
  localStorage.removeItem(CLE);
}
