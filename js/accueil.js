// Page d'accueil
import { lireEtat, sauvegarderEtat } from "./commun/etat.js";

document.getElementById("btn-entrer").addEventListener("click", () => {
  // Premier clic du joueur : c'est ici qu'on pourra lancer le son d'ambiance
  const etat = lireEtat();
  sauvegarderEtat(etat);
  location.href = "carte.html";
});
