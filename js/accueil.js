// Page d'accueil (sans carte)
import { lireEtat, sauvegarderEtat } from "./commun/etat.js";
import { PREMIERE_SALLE } from "./commun/salles.js";

document.getElementById("btn-entrer").addEventListener("click", () => {
  // Premier clic du joueur : c'est ici qu'on pourra lancer le son d'ambiance
  sauvegarderEtat(lireEtat());
  location.href = `salles/${PREMIERE_SALLE}.html`;
});
